"""
LLM Worker Node Service for Virtual ECOS Cluster.

Acts as a standalone inference microservice (llm_worker_1, llm_worker_2, llm_worker_backup).
Supports API Key Sharding against Groq cloud endpoints (Llama-3.3-70B), local Ollama GPU serving,
or mock streaming fallback for automated tests.
Tracks concurrency and exports health telemetry for the AI Dispatcher.
"""

import asyncio
import json
import logging
import os
from pathlib import Path
import time
from typing import AsyncGenerator, Dict, List, Optional
from fastapi import FastAPI, HTTPException, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
import httpx
from pydantic import BaseModel, Field

# Automatically load root .env if present (useful for local development & tests)
try:
    from dotenv import load_dotenv
    env_path = Path(__file__).resolve().parent.parent.parent / ".env"
    if env_path.is_file():
        load_dotenv(dotenv_path=env_path)
    else:
        load_dotenv()
except ImportError:
    pass

# ------------------------------------------------------------------------------
# Configuration via Environment Variables & Smart Key Resolution (12-Factor App)
# ------------------------------------------------------------------------------
WORKER_ID = os.getenv("WORKER_ID", "llm_worker_1")
WORKER_PORT = int(os.getenv("PORT", "8001"))
PROVIDER = os.getenv("PROVIDER", "groq").lower()  # groq, ollama, mock
GROQ_BASE_URL = os.getenv("GROQ_BASE_URL", "https://api.groq.com/openai/v1")
MODEL_NAME = os.getenv("LLM_MODEL", "llama-3.3-70b-versatile")
OLLAMA_HOST = os.getenv("OLLAMA_HOST", "http://localhost:11434").rstrip("/")

def resolve_groq_api_key(worker_id: str) -> str:
    """Intelligently map worker identity to sharded API keys in .env."""
    # 1. Direct container env var: GROQ_API_KEY
    direct_key = os.getenv("GROQ_API_KEY", "").strip()
    if direct_key:
        return direct_key

    # 2. Worker specific mapping from sharded .env
    w_lower = worker_id.lower()
    if "worker_1" in w_lower or w_lower.endswith("_1"):
        return os.getenv("GROQ_API_KEY_01") or os.getenv("GROQ_API_KEY_1") or ""
    elif "worker_2" in w_lower or w_lower.endswith("_2"):
        return os.getenv("GROQ_API_KEY_02") or os.getenv("GROQ_API_KEY_2") or ""
    elif "worker_3" in w_lower or w_lower.endswith("_3"):
        return os.getenv("GROQ_API_KEY_03") or os.getenv("GROQ_API_KEY_3") or ""
    elif "backup" in w_lower:
        return (
            os.getenv("GROQ_API_KEY_BACKUP")
            or os.getenv("GROQ_API_KEY_04")
            or os.getenv("GROQ_API_KEY_4")
            or ""
        )

    # 3. Fallback to any available primary key
    return os.getenv("GROQ_API_KEY_01") or os.getenv("GROQ_API_KEY_1") or ""

GROQ_API_KEY = resolve_groq_api_key(WORKER_ID).strip()

LOG_LEVEL = os.getenv("LOG_LEVEL", "INFO").upper()
logging.basicConfig(level=getattr(logging, LOG_LEVEL, logging.INFO))
logger = logging.getLogger(f"xecos.worker.{WORKER_ID}")

# ------------------------------------------------------------------------------
# In-memory Concurrency & Telemetry Counters
# ------------------------------------------------------------------------------
START_TIME = time.time()
active_streams_count = 0
total_requests_served = 0
total_tokens_generated = 0

# ------------------------------------------------------------------------------
# Request Schemas
# ------------------------------------------------------------------------------
class ChatMessage(BaseModel):
    role: str
    content: str

class ChatStreamRequest(BaseModel):
    session_id: str = Field(..., description="Unique clinical consultation session ID")
    message: str = Field(..., description="Current student query")
    history: List[ChatMessage] = Field(default_factory=list, description="Prior consultation turns")
    system_prompt: Optional[str] = Field(None, description="Moroccan standardized patient prompt lock")
    dialect: str = Field(default="darija", description="Target consultation dialect (darija, french)")
    temperature: float = Field(default=0.7, ge=0.0, le=2.0)
    max_tokens: int = Field(default=512, ge=1, le=2048)

# ------------------------------------------------------------------------------
# FastAPI Application
# ------------------------------------------------------------------------------
app = FastAPI(
    title=f"Virtual ECOS LLM Worker ({WORKER_ID})",
    description=f"Inference node running under provider '{PROVIDER}' for model '{MODEL_NAME}'.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ------------------------------------------------------------------------------
# Inference Helpers
# ------------------------------------------------------------------------------
def build_groq_messages(req: ChatStreamRequest) -> List[Dict[str, str]]:
    """Format messages array for OpenAI / Groq chat completions."""
    messages = []
    if req.system_prompt:
        messages.append({"role": "system", "content": req.system_prompt})
    for turn in req.history:
        messages.append({"role": turn.role, "content": turn.content})
    messages.append({"role": "user", "content": req.message})
    return messages


async def stream_groq_inference(req: ChatStreamRequest) -> AsyncGenerator[str, None]:
    """Stream tokens directly from Groq cloud API via SSE."""
    global total_tokens_generated
    if not GROQ_API_KEY:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Worker {WORKER_ID} is configured for Groq but GROQ_API_KEY is not set.",
        )

    headers = {
        "Authorization": f"Bearer {GROQ_API_KEY}",
        "Content-Type": "application/json",
    }
    payload = {
        "model": MODEL_NAME,
        "messages": build_groq_messages(req),
        "temperature": req.temperature,
        "max_tokens": req.max_tokens,
        "stream": True,
    }

    url = f"{GROQ_BASE_URL.rstrip('/')}/chat/completions"
    timeout = httpx.Timeout(connect=10.0, read=45.0, write=10.0, pool=10.0)

    async with httpx.AsyncClient(timeout=timeout) as client:
        async with client.stream("POST", url, headers=headers, json=payload) as resp:
            if resp.status_code == 429:
                logger.warning("[%s] Groq API rate limit (429) hit!", WORKER_ID)
                raise HTTPException(status_code=429, detail="Groq rate limit exceeded (API Key Shard full)")
            if resp.status_code >= 400:
                body = await resp.aread()
                logger.error("[%s] Groq upstream error %d: %s", WORKER_ID, resp.status_code, body.decode("utf-8", "ignore"))
                raise HTTPException(status_code=resp.status_code, detail=f"Groq API error: {resp.status_code}")

            prev_token: Optional[str] = None
            async for line in resp.aiter_lines():
                if not line or not line.startswith("data: "):
                    continue
                data_str = line[6:].strip()
                if data_str == "[DONE]":
                    break
                try:
                    chunk = json.loads(data_str)
                    choices = chunk.get("choices", [])
                    if choices:
                        delta = choices[0].get("delta", {})
                        token = delta.get("content")
                        if token:
                            total_tokens_generated += 1
                            if prev_token is not None:
                                yield f"data: {json.dumps({'token': prev_token, 'done': False})}\n\n"
                            prev_token = token
                except json.JSONDecodeError:
                    continue

            if prev_token is not None:
                yield f"data: {json.dumps({'token': prev_token, 'done': True})}\n\n"


async def stream_ollama_inference(req: ChatStreamRequest) -> AsyncGenerator[str, None]:
    """Stream tokens from local or containerized Ollama instance."""
    global total_tokens_generated
    url = f"{OLLAMA_HOST}/api/chat"
    payload = {
        "model": os.getenv("OLLAMA_MODEL", "qwen2.5:3b"),
        "messages": build_groq_messages(req),
        "stream": True,
        "options": {"temperature": req.temperature},
    }

    timeout = httpx.Timeout(connect=5.0, read=60.0, write=5.0, pool=5.0)
    async with httpx.AsyncClient(timeout=timeout) as client:
        async with client.stream("POST", url, json=payload) as resp:
            if resp.status_code >= 400:
                raise HTTPException(status_code=resp.status_code, detail="Ollama node error")
            prev_token: Optional[str] = None
            async for line in resp.aiter_lines():
                if not line:
                    continue
                try:
                    data = json.loads(line)
                    token = data.get("message", {}).get("content", "")
                    if token:
                        total_tokens_generated += 1
                        if prev_token is not None:
                            yield f"data: {json.dumps({'token': prev_token, 'done': False})}\n\n"
                        prev_token = token
                    if data.get("done", False):
                        break
                except json.JSONDecodeError:
                    continue

            if prev_token is not None:
                yield f"data: {json.dumps({'token': prev_token, 'done': True})}\n\n"


async def stream_mock_inference(req: ChatStreamRequest) -> AsyncGenerator[str, None]:
    """Simulate streaming tokens for unit tests and offline testing."""
    sample_text = (
        f"Salam a si l'tbib, ana kan7ess b rasi kayderni bzaf men l-lor w dwekh. "
        f"[Worker {WORKER_ID} processed session {req.session_id}]"
    )
    tokens = [w + " " for w in sample_text.split(" ")]
    for idx, token in enumerate(tokens):
        is_last = idx == len(tokens) - 1
        yield f"data: {json.dumps({'token': token, 'done': is_last})}\n\n"
        await asyncio.sleep(0.03)

# ------------------------------------------------------------------------------
# API Endpoints
# ------------------------------------------------------------------------------
@app.get("/health")
async def health_check():
    """
    Active health check endpoint probed every 5s by AI Dispatcher.
    Returns worker status, active stream concurrency, and request metrics.
    """
    return {
        "status": "healthy",
        "worker_id": WORKER_ID,
        "provider": PROVIDER,
        "model": MODEL_NAME,
        "has_api_key": bool(GROQ_API_KEY),
        "key_preview": f"{GROQ_API_KEY[:8]}...{GROQ_API_KEY[-4:]}" if len(GROQ_API_KEY) > 12 else "none",
        "port": WORKER_PORT,
        "active_streams": active_streams_count,
        "total_requests_served": total_requests_served,
        "total_tokens_generated": total_tokens_generated,
        "uptime_seconds": round(time.time() - START_TIME, 2),
    }


@app.post("/chat/stream")
async def chat_stream(request: ChatStreamRequest):
    """
    Primary inference endpoint invoked by the AI Dispatcher.
    Streams Server-Sent Events (SSE) while tracking active stream concurrency.
    """
    global active_streams_count, total_requests_served

    active_streams_count += 1
    total_requests_served += 1
    logger.info("[%s] Beginning stream for session '%s'. Active streams: %d", WORKER_ID, request.session_id, active_streams_count)

    async def sse_wrapper():
        global active_streams_count
        try:
            if PROVIDER == "groq" and GROQ_API_KEY:
                async for chunk in stream_groq_inference(request):
                    yield chunk
            elif PROVIDER == "ollama":
                async for chunk in stream_ollama_inference(request):
                    yield chunk
            else:
                async for chunk in stream_mock_inference(request):
                    yield chunk
        finally:
            active_streams_count = max(0, active_streams_count - 1)
            logger.info("[%s] Finished stream for session '%s'. Active streams: %d", WORKER_ID, request.session_id, active_streams_count)

    return StreamingResponse(
        sse_wrapper(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Handled-By": WORKER_ID,
            "X-Model": MODEL_NAME,
        },
    )


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("worker:app", host="0.0.0.0", port=WORKER_PORT, reload=False)
