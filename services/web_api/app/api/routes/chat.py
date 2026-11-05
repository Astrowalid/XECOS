import asyncio
import json
import logging
from collections.abc import AsyncGenerator
from fastapi import APIRouter, HTTPException, status
from fastapi.responses import StreamingResponse
from app.schemas.chat import ChatMessageRequest
from app.state.redis_client import redis_manager

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/v1/chat", tags=["Consultation Chat"])

# Realistic Moroccan Darija mock tokens for Hajja Fatima consultation (Milestone 1 mock stream)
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


async def generate_mock_sse_stream(
    session_id: str,
    tokens: list[str] = MOCK_DARIJA_TOKENS,
    delay_sec: float = 0.08,
) -> AsyncGenerator[str, None]:
    """Generate mock SSE chunks conforming to the M1 shared contract.

    Yields data: {"token": "...", "done": bool}\n\n
    Persists the full assistant message into Redis upon completion.
    """
    accumulated_response: list[str] = []

    try:
        total = len(tokens)
        for idx, token in enumerate(tokens):
            accumulated_response.append(token)
            is_last = idx == total - 1

            chunk_payload = json.dumps({"token": token, "done": is_last})
            yield f"data: {chunk_payload}\n\n"
            await asyncio.sleep(delay_sec)

        # Persist assistant turn to Redis state
        full_text = "".join(accumulated_response)
        await redis_manager.append_dialogue_turn(
            session_id=session_id,
            role="assistant",
            content=full_text,
        )
        logger.info("Persisted assistant turn for session %s to Redis", session_id)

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

    - Records user message to session:{session_id}:history
    - Streams tokens back via SSE text/event-stream
    - Records completed assistant message to session:{session_id}:history
    """
    try:
        # Step 1: Persist incoming student message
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

    # Step 2: Stream response via Server-Sent Events
    return StreamingResponse(
        generate_mock_sse_stream(session_id=request.session_id),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",  # Essential for Nginx reverse proxy streaming
        },
    )
