import asyncio
import json
import logging
from collections.abc import AsyncGenerator
from pathlib import Path
from fastapi import APIRouter, HTTPException, status
from fastapi.responses import StreamingResponse
from app.schemas.chat import ChatMessageRequest
from app.state.redis_client import redis_manager
from services.llm_engine.client import stream_patient_response

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/v1/chat", tags=["Consultation Chat"])

# Realistic Moroccan Darija mock tokens for Hajja Fatima consultation (fallback when Ollama is offline)
MOCK_DARIJA_TOKENS = [
    "Salam ",
    "a ",
    "si ",
    "l'tbib, ",
    "kayderni ",
    "rasi ",
    "bzaf ",
    "men ",
    "lbarah, ",
    "w ",
    "hessit ",
    "b ",
    "dwekh ",
    "mlli ",
    "waqaft.",
]


def load_system_prompt(dialect: str = "darija") -> str:
    """Load system prompt lock for the patient consultation."""
    prompt_name = "french_patient.txt" if dialect.lower() == "french" else "darija_patient.txt"

    candidate_paths = [
        Path("prompts") / prompt_name,
        Path("/app/prompts") / prompt_name,
        Path(__file__).resolve().parent.parent.parent.parent.parent / "prompts" / prompt_name,
        Path(__file__).resolve().parent.parent.parent.parent / "prompts" / prompt_name,
    ]
    for p in candidate_paths:
        if p.is_file():
            try:
                content = p.read_text(encoding="utf-8").strip()
                if content:
                    logger.debug("Loaded system prompt from: %s", p)
                    return content
            except Exception as err:
                logger.warning("Error reading prompt from %s: %s", p, err)

    logger.warning("Prompt file %s not found in candidate paths, using fallback.", prompt_name)
    return (
        "You are roleplaying as Hajja Fatima, a 58-year-old Moroccan woman visiting a hospital clinic for a medical consultation.\n"
        "You speak ONLY in Moroccan Darija using Latin alphabet (Arabizi).\n"
        "Keep your answers natural, short, and polite (1 to 2 sentences max)."
    )


async def stream_chat_response(
    session_id: str,
    user_message: str,
    history: list[dict[str, str]],
    system_prompt: str,
    dialect: str = "darija",
) -> AsyncGenerator[str, None]:
    """Stream patient tokens via SSE using stream_patient_response.

    Falls back gracefully to mock tokens if Ollama is offline or unreachable.
    Persists completed assistant turn to Redis state upon stream completion.
    """
    accumulated_response: list[str] = []
    used_mock_fallback = False

    try:
        prev_token: str | None = None
        try:
            logger.info("Initiating inference stream for session %s (dialect: %s)", session_id, dialect)
            generator = stream_patient_response(
                user_message=user_message,
                history=history,
                system_prompt=system_prompt,
                dialect=dialect,
            )
            async for token in generator:
                accumulated_response.append(token)
                if prev_token is not None:
                    chunk_payload = json.dumps({"token": prev_token, "done": False})
                    yield f"data: {chunk_payload}\n\n"
                prev_token = token

            if prev_token is not None:
                chunk_payload = json.dumps({"token": prev_token, "done": True})
                yield f"data: {chunk_payload}\n\n"

        except Exception as exc:
            logger.warning(
                "Ollama inference service offline or unreachable (%s). Gracefully falling back to mock tokens.",
                exc,
            )
            if not accumulated_response:
                used_mock_fallback = True
            elif prev_token is not None:
                # If some tokens were already streamed, finalize gracefully
                chunk_payload = json.dumps({"token": prev_token, "done": True})
                yield f"data: {chunk_payload}\n\n"

        # If Ollama was offline or returned 0 tokens, stream mock tokens
        if used_mock_fallback or not accumulated_response:
            accumulated_response.clear()
            total = len(MOCK_DARIJA_TOKENS)
            for idx, token in enumerate(MOCK_DARIJA_TOKENS):
                accumulated_response.append(token)
                is_last = idx == total - 1
                chunk_payload = json.dumps({"token": token, "done": is_last})
                yield f"data: {chunk_payload}\n\n"
                await asyncio.sleep(0.04)

        # Persist full assistant turn to Redis state
        full_text = "".join(accumulated_response)
        await redis_manager.append_dialogue_turn(
            session_id=session_id,
            role="assistant",
            content=full_text,
        )
        logger.info(
            "Persisted assistant turn for session %s to Redis (%d chars, fallback=%s)",
            session_id,
            len(full_text),
            used_mock_fallback,
        )

    except asyncio.CancelledError:
        logger.warning("Client disconnected prematurely from SSE stream for session %s", session_id)
        if accumulated_response:
            full_text = "".join(accumulated_response)
            await redis_manager.append_dialogue_turn(
                session_id=session_id,
                role="assistant",
                content=f"{full_text} [interrupted]",
            )
        raise


@router.post("/message")
async def send_chat_message(request: ChatMessageRequest):
    """Receive student clinical turn, record to Redis history, and stream response.

    - Fetches prior session history from Redis
    - Loads system prompt from prompts/darija_patient.txt
    - Records user message to session:{session_id}:history
    - Streams tokens back via SSE text/event-stream (real tokens via stream_patient_response,
      falling back gracefully to mock tokens if Ollama is offline)
    - Records completed assistant message to session:{session_id}:history
    """
    try:
        # Step 1: Fetch session history prior to current turn
        history = await redis_manager.get_dialogue_history(request.session_id)

        # Step 2: Persist incoming student message
        await redis_manager.append_dialogue_turn(
            session_id=request.session_id,
            role="user",
            content=request.message,
        )
    except Exception as exc:
        logger.error("Failed to persist user turn in Redis: %s", exc)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Redis state error: {str(exc)}",
        )

    # Step 3: Load system prompt lock
    system_prompt = load_system_prompt(request.dialect)

    # Step 4: Stream response via Server-Sent Events
    return StreamingResponse(
        stream_chat_response(
            session_id=request.session_id,
            user_message=request.message,
            history=history,
            system_prompt=system_prompt,
            dialect=request.dialect,
        ),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",  # Essential for Nginx reverse proxy streaming
        },
    )
