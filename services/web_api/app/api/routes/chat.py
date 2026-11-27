import asyncio
from datetime import datetime, timezone
import json
import logging
from collections.abc import AsyncGenerator
from pathlib import Path
from typing import Any
import httpx
from fastapi import APIRouter, HTTPException, status
from fastapi.responses import StreamingResponse
from app.core.config import settings
from app.schemas.chat import ChatMessageRequest
from app.state.redis_client import redis_manager
from services.llm_engine.client import stream_patient_response

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/v1/chat", tags=["Consultation Chat"])

# Realistic Moroccan Darija & French clinical mock responses (smart fallback when Ollama LLM is offline)
MOCK_PATIENT_RESPONSES = {
    "darija": [
        "Salam a si l'tbib, kayderni rasi bzaf men l-lor w kan7ess b dwekh melli kanwaqaf.",
        "3ndi tansion men chi 5 snin a si tbib, walakin had lyamat melli sala lia dwa ma chritoch.",
        "Mchit l wa7ed l-3ers f had l-weekend w klit l-pastilla w tajine melle7 bzaf.",
        "La l7amdullah, galbi mezyan ma kayn diqa ma kayn t9ol f yeddya wla f rejliya.",
        "Rasi kayzde7 3lia bzaf a si tbib, khousousan f sba7 melli kanfiq.",
        "Dwa dyal tansion kent kanakhdo kola sba7, walakin guelt safi bkit mezyana w 7bsto.",
        "Kanhder m3ak w rasi ghadi iterge3, wach ghadi t3tini chi dwa ihedden had sda3?",
    ],
    "french": [
        "Bonjour Docteur, j'ai de violents maux de tête à l'arrière du crâne et des vertiges quand je me lève.",
        "Je suis hypertendue depuis 5 ans, mais j'ai manqué de comprimés il y a quelques jours et je ne les ai pas renouvelés.",
        "J'étais à un mariage de famille ce week-end et j'ai mangé des plats très salés et copieux.",
        "Non heureusement, je n'ai pas de douleur dans la poitrine ni d'essoufflement ou de faiblesse.",
        "Mes céphalées pulsent surtout le matin au réveil avec des sensations de bourdonnement.",
        "Est-ce que ma tension est trop haute Docteur ? Aidez-moi s'il vous plaît.",
    ],
}


def get_mock_tokens(message: str, dialect: str, history_len: int) -> list[str]:
    """Select intelligent dynamic response based on question keywords or dialogue turn."""
    lang = "french" if dialect.lower() == "french" else "darija"
    responses = MOCK_PATIENT_RESPONSES.get(lang, MOCK_PATIENT_RESPONSES["darija"])
    msg = message.lower()

    if lang == "darija":
        if any(w in msg for w in ["dwa", "traitement", "tasyo", "tansion", "kynat", "pharmacie"]):
            selected = responses[1]  # About medication
        elif any(w in msg for w in ["makla", "salé", "melha", "wedding", "3ers", "regime", "kool"]):
            selected = selected = responses[2]  # About salt/diet
        elif any(w in msg for w in ["galb", "diqa", "t9ol", "yed", "sder", "poitrine"]):
            selected = responses[3]  # Negative signs (chest pain, shortness of breath)
        elif any(w in msg for w in ["fin", "blasa", "chkel", "zde7", "kayderrek"]):
            selected = responses[4]  # Location of pain
        else:
            turn_idx = history_len % len(responses)
            selected = responses[turn_idx]
    else:
        if any(w in msg for w in ["medicament", "traitement", "tension", "ordonnance", "comprime"]):
            selected = responses[1]
        elif any(w in msg for w in ["sel", "mange", "repas", "mariage", "nourriture"]):
            selected = responses[2]
        elif any(w in msg for w in ["coeur", "poitrine", "bras", "souffle", "respiration"]):
            selected = responses[3]
        else:
            turn_idx = history_len % len(responses)
            selected = responses[turn_idx]

    # Split into realistic tokens with spaces
    words = selected.split(" ")
    tokens = [w + " " for w in words[:-1]]
    if words:
        tokens.append(words[-1])
    return tokens


def load_system_prompt(
    dialect: str = "darija",
    scenario_name: str = "hajja_fatima",
    profile: dict[str, Any] | None = None,
) -> str:
    """Load system prompt lock for the patient consultation, honoring scenario profile."""
    prompt_candidates: list[str] = []
    if profile and profile.get("prompt_file"):
        prompt_candidates.append(str(profile["prompt_file"]))
    prompt_candidates.append(f"{scenario_name}.txt")

    candidate_dirs = [
        Path("prompts"),
        Path("/app/prompts"),
        Path(__file__).resolve().parent.parent.parent.parent.parent / "prompts",
        Path(__file__).resolve().parent.parent.parent.parent / "prompts",
    ]

    for name in prompt_candidates:
        for base_dir in candidate_dirs:
            p = base_dir / name
            if p.is_file():
                try:
                    content = p.read_text(encoding="utf-8").strip()
                    if content:
                        logger.debug("Loaded system prompt from: %s", p)
                        return content
                except Exception as err:
                    logger.warning("Error reading prompt from %s: %s", p, err)

    # If a specific non-default scenario profile is stored in Redis without a dedicated prompt file,
    # synthesize a tailored clinical persona prompt from the scenario facts.
    if profile and profile.get("patient_name"):
        p_name = profile.get("patient_name", "Patient")
        p_age = profile.get("patient_age", 45)
        complaint = profile.get("chief_complaint", "")
        pathology = profile.get("hidden_pathology", "")
        conditions = profile.get("active_conditions") or []
        cond_str = f"Known conditions: {', '.join(str(c) for c in conditions)}.\n" if conditions else ""
        return (
            f"You are roleplaying as {p_name}, a {p_age}-year-old Moroccan patient consulting a doctor.\n"
            f"Target consultation language/dialect: {dialect}. Mirror the doctor's script (French, Arabizi Darija, or Arabic-script Darija).\n"
            f"Chief complaint: {complaint}.\n"
            f"{cond_str}"
            f"Underlying clinical reality (reveal progressively only when asked relevant questions): {pathology}.\n"
            "Keep answers authentic, natural, concise (1 to 2 sentences), and never break character."
        )

    # Default fallback to hajja_fatima.txt
    for base_dir in candidate_dirs:
        p = base_dir / "hajja_fatima.txt"
        if p.is_file():
            try:
                content = p.read_text(encoding="utf-8").strip()
                if content:
                    return content
            except Exception:
                pass

    logger.warning("No prompt file found in candidate paths, using fallback.")
    return (
        "You are roleplaying as Hajja Fatima, a 58-year-old Moroccan woman visiting a hospital clinic for a medical consultation.\n"
        "You speak in authentic Moroccan Darija (or French if addressed in French).\n"
        "Keep your answers natural, short, and polite (1 to 2 sentences max)."
    )


async def stream_chat_response(
    session_id: str,
    user_message: str,
    history: list[dict[str, str]],
    system_prompt: str,
    dialect: str = "darija",
) -> AsyncGenerator[str, None]:
    """Stream patient tokens via SSE from AI Dispatcher or local engine client.

    1. Tries HTTP streaming to AI Dispatcher (http://ai_dispatcher:5000/api/v1/dispatch/chat).
    2. Falls back to in-process stream_patient_response if Dispatcher is offline.
    3. Falls back to mock tokens if all LLM sources are unavailable.
    4. Persists completed assistant turn to Redis state upon stream completion.
    """
    accumulated_response: list[str] = []
    used_mock_fallback = False
    dispatcher_success = False
    handled_by = "local_fallback"

    try:
        # Step A: Attempt intelligent routing via AI Dispatcher
        dispatcher_url = f"{settings.AI_DISPATCHER_URL.rstrip('/')}/api/v1/dispatch/chat"
        try:
            logger.info("Routing consultation to AI Dispatcher at %s (session %s)", dispatcher_url, session_id)
            dispatch_req = {
                "session_id": session_id,
                "message": user_message,
                "history": history,
                "system_prompt": system_prompt,
                "dialect": dialect,
            }
            timeout = httpx.Timeout(connect=3.0, read=45.0, write=5.0, pool=5.0)
            async with httpx.AsyncClient(timeout=timeout) as client:
                async with client.stream("POST", dispatcher_url, json=dispatch_req) as resp:
                    if resp.status_code == 200:
                        handled_by = resp.headers.get("X-Handled-By", "ai_dispatcher")
                        async for line in resp.aiter_lines():
                            if not line:
                                continue
                            if line.startswith(": x-handled-by:"):
                                handled_by = line.split(":", 2)[2].strip() or handled_by
                                continue
                            yield f"{line}\n\n"
                            if line.startswith("data: "):
                                try:
                                    chunk = json.loads(line[6:].strip())
                                    tok = chunk.get("token")
                                    if tok:
                                        accumulated_response.append(tok)
                                except Exception:
                                    pass
                        dispatcher_success = len(accumulated_response) > 0
                    else:
                        logger.warning("AI Dispatcher responded with HTTP %d, falling back...", resp.status_code)
        except Exception as disp_err:
            logger.info("AI Dispatcher unavailable (%s). Falling back to local engine client.", disp_err)

        # Step B: If Dispatcher was unavailable or produced no tokens, fall back to direct stream_patient_response
        if not dispatcher_success:
            prev_token: str | None = None
            try:
                logger.info("Initiating direct engine stream for session %s (dialect: %s)", session_id, dialect)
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
                logger.warning("Local engine client offline (%s). Falling back to mock tokens.", exc)
                if not accumulated_response:
                    used_mock_fallback = True
                elif prev_token is not None:
                    chunk_payload = json.dumps({"token": prev_token, "done": True})
                    yield f"data: {chunk_payload}\n\n"

        # Step C: If all inference failed, stream mock tokens
        if (not dispatcher_success and used_mock_fallback) or not accumulated_response:
            accumulated_response.clear()
            mock_tokens = get_mock_tokens(user_message, dialect, len(history))
            total = len(mock_tokens)
            for idx, token in enumerate(mock_tokens):
                accumulated_response.append(token)
                is_last = idx == total - 1
                chunk_payload = json.dumps({"token": token, "done": is_last})
                yield f"data: {chunk_payload}\n\n"
                await asyncio.sleep(0.04)

        # Step D: Persist assistant turn and session telemetry to Redis state
        full_text = "".join(accumulated_response)
        await redis_manager.append_dialogue_turn(
            session_id=session_id,
            role="assistant",
            content=full_text,
        )
        try:
            await redis_manager.update_patient_profile(
                session_id,
                {
                    "last_active": datetime.now(timezone.utc).isoformat(),
                    "handled_by": handled_by if dispatcher_success else ("mock_fallback" if used_mock_fallback else "local_engine"),
                },
            )
        except Exception as meta_exc:
            logger.debug("Could not update session telemetry metadata for %s: %s", session_id, meta_exc)
        logger.info(
            "Persisted assistant turn for session %s to Redis (%d chars, dispatcher=%s, fallback=%s)",
            session_id,
            len(full_text),
            dispatcher_success,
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
        # Step 1: Fetch session history and optional profile prior to current turn
        history = await redis_manager.get_dialogue_history(request.session_id)
        profile = None
        try:
            profile = await redis_manager.get_patient_profile(request.session_id)
        except Exception:
            profile = None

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
    system_prompt = load_system_prompt(request.dialect, profile=profile)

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
