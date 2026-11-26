"""
Inference Client for Virtual ECOS.

Provides synchronous and asynchronous streaming generators connecting to:
1. Groq Cloud (llama-3.3-70b-versatile) via sharded API keys in .env
2. Ollama instances (local GPU or containerized workers) as fallback
3. Mock streaming fallback for offline environments
"""

import json
import logging
import os
from pathlib import Path
from typing import AsyncGenerator, Generator, List, Dict, Optional
import httpx

logger = logging.getLogger("xecos.llm_client")

# Automatically load .env (Native standard-library parser so it works without python-dotenv in Docker)
def _load_env_fallback():
    candidates = [
        Path(".env"),
        Path("/app/.env"),
        Path(__file__).resolve().parent.parent.parent / ".env",
    ]
    for p in candidates:
        if p.is_file():
            try:
                for line in p.read_text(encoding="utf-8").splitlines():
                    line = line.strip()
                    if line and not line.startswith("#") and "=" in line:
                        k, v = line.split("=", 1)
                        k = k.strip()
                        v = v.strip().strip("'\"")
                        if k not in os.environ:
                            os.environ[k] = v
                break
            except Exception:
                pass

_load_env_fallback()

try:
    from dotenv import load_dotenv
    load_dotenv()
except ImportError:
    pass

# Environment & Model configurations
DEFAULT_OLLAMA_HOST = os.getenv("OLLAMA_HOST") or os.getenv("OLLAMA_NODE_A_URL", "http://localhost:11434")
DEFAULT_MODEL = os.getenv("LLM_MODEL", "llama-3.3-70b-versatile")
GROQ_BASE_URL = os.getenv("GROQ_BASE_URL", "https://api.groq.com/openai/v1")

try:
    DEFAULT_TIMEOUT = httpx.Timeout(connect=10.0, read=60.0, write=10.0, pool=10.0)
except TypeError:
    DEFAULT_TIMEOUT = httpx.Timeout(60.0)


def get_available_groq_key() -> Optional[str]:
    """Retrieve an active Groq API key from sharded environment variables."""
    candidate_keys = [
        os.getenv("GROQ_API_KEY_01"),
        os.getenv("GROQ_API_KEY_02"),
        os.getenv("GROQ_API_KEY_03"),
        os.getenv("GROQ_API_KEY_BACKUP"),
        os.getenv("GROQ_API_KEY"),
    ]
    for key in candidate_keys:
        if key and key.strip().startswith("gsk_"):
            return key.strip()
    return None


def build_chat_messages(
    user_message: str,
    system_prompt: Optional[str] = None,
    history: Optional[List[Dict[str, str]]] = None,
) -> List[Dict[str, str]]:
    """Construct structured message blocks for chat completions."""
    messages: List[Dict[str, str]] = []

    if system_prompt:
        messages.append({"role": "system", "content": system_prompt})

    if history:
        for turn in history:
            role = turn.get("role", "user")
            content = turn.get("content", "")
            if content:
                messages.append({"role": role, "content": content})

    if user_message:
        messages.append({"role": "user", "content": user_message.strip()})

    return messages


async def _stream_groq_chat(
    api_key: str,
    messages: List[Dict[str, str]],
    model: str,
    temperature: float = 0.7,
) -> AsyncGenerator[str, None]:
    """Stream tokens directly from Groq cloud API."""
    url = f"{GROQ_BASE_URL.rstrip('/')}/chat/completions"
    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json",
    }
    payload = {
        "model": model,
        "messages": messages,
        "temperature": temperature,
        "stream": True,
    }

    async with httpx.AsyncClient(timeout=DEFAULT_TIMEOUT) as client:
        async with client.stream("POST", url, headers=headers, json=payload) as response:
            response.raise_for_status()
            async for line in response.aiter_lines():
                if not line or not line.startswith("data: "):
                    continue
                data_str = line[6:].strip()
                if data_str == "[DONE]":
                    break
                try:
                    chunk = json.loads(data_str)
                    choices = chunk.get("choices", [])
                    if choices:
                        token = choices[0].get("delta", {}).get("content")
                        if token:
                            yield token
                except json.JSONDecodeError:
                    continue


async def _stream_ollama_chat(
    base_url: str,
    messages: List[Dict[str, str]],
    model: str,
    temperature: float = 0.2,
) -> AsyncGenerator[str, None]:
    """Stream tokens from Ollama instance as fallback."""
    endpoint = f"{base_url.rstrip('/')}/api/chat"
    payload = {
        "model": model,
        "messages": messages,
        "stream": True,
        "options": {"temperature": temperature},
    }

    async with httpx.AsyncClient(timeout=DEFAULT_TIMEOUT) as client:
        async with client.stream("POST", endpoint, json=payload) as response:
            response.raise_for_status()
            async for line in response.aiter_lines():
                if not line:
                    continue
                try:
                    data = json.loads(line)
                    token = data.get("message", {}).get("content", "") or data.get("response", "")
                    if token:
                        yield token
                    if data.get("done", False):
                        break
                except json.JSONDecodeError:
                    continue


async def stream_patient_response(
    user_message: str,
    history: Optional[List[Dict[str, str]]] = None,
    system_prompt: Optional[str] = None,
    dialect: str = "darija",
    host: Optional[str] = None,
    model: Optional[str] = None,
    temperature: float = 0.7,
) -> AsyncGenerator[str, None]:
    """
    Main asynchronous generator streaming patient response tokens.
    Priority:
    1. Groq Cloud (llama-3.3-70b-versatile) via sharded keys in .env
    2. Local Ollama GPU node on host / port 11434
    """
    groq_key = get_available_groq_key()
    target_model = model or DEFAULT_MODEL
    messages = build_chat_messages(user_message=user_message, system_prompt=system_prompt, history=history)

    # 1. Attempt Groq Cloud inference if API key is present
    if groq_key:
        try:
            logger.info("Routing consultation to Groq Cloud (%s) using sharded key...", target_model)
            async for token in _stream_groq_chat(api_key=groq_key, messages=messages, model=target_model, temperature=temperature):
                yield token
            return
        except Exception as groq_err:
            logger.warning("Groq Cloud call failed (%s). Falling back to Ollama/local...", groq_err)

    # 2. Fallback to Ollama
    base_url = (host or DEFAULT_OLLAMA_HOST).rstrip("/")
    logger.info("Attempting local Ollama node at %s...", base_url)
    async for token in _stream_ollama_chat(base_url=base_url, messages=messages, model=os.getenv("OLLAMA_MODEL", "qwen2.5:3b"), temperature=temperature):
        yield token


def stream_generate_sync(
    prompt: str,
    system_prompt: Optional[str] = None,
    history: Optional[List[Dict[str, str]]] = None,
    host: Optional[str] = None,
    model: Optional[str] = None,
    temperature: float = 0.7,
) -> Generator[str, None, None]:
    """Synchronous generator streaming individual tokens (for CLI tools)."""
    groq_key = get_available_groq_key()
    target_model = model or DEFAULT_MODEL
    messages = build_chat_messages(user_message=prompt, system_prompt=system_prompt, history=history)

    if groq_key:
        url = f"{GROQ_BASE_URL.rstrip('/')}/chat/completions"
        headers = {"Authorization": f"Bearer {groq_key}", "Content-Type": "application/json"}
        payload = {"model": target_model, "messages": messages, "temperature": temperature, "stream": True}
        try:
            with httpx.Client(timeout=DEFAULT_TIMEOUT) as client:
                with client.stream("POST", url, headers=headers, json=payload) as response:
                    response.raise_for_status()
                    for line in response.iter_lines():
                        if not line or not line.startswith("data: "):
                            continue
                        data_str = line[6:].strip()
                        if data_str == "[DONE]":
                            break
                        try:
                            chunk = json.loads(data_str)
                            choices = chunk.get("choices", [])
                            if choices:
                                token = choices[0].get("delta", {}).get("content")
                                if token:
                                    yield token
                        except json.JSONDecodeError:
                            continue
            return
        except Exception as err:
            logger.warning("Sync Groq call failed (%s). Falling back to Ollama...", err)

    # Ollama fallback
    base_url = (host or DEFAULT_OLLAMA_HOST).rstrip("/")
    endpoint = f"{base_url}/api/chat"
    payload = {
        "model": os.getenv("OLLAMA_MODEL", "qwen2.5:3b"),
        "messages": messages,
        "stream": True,
        "options": {"temperature": temperature},
    }
    with httpx.Client(timeout=DEFAULT_TIMEOUT) as client:
        with client.stream("POST", endpoint, json=payload) as response:
            response.raise_for_status()
            for line in response.iter_lines():
                if not line:
                    continue
                try:
                    data = json.loads(line)
                    token = data.get("message", {}).get("content", "") or data.get("response", "")
                    if token:
                        yield token
                    if data.get("done", False):
                        break
                except json.JSONDecodeError:
                    continue
