"""
Ollama Streaming Inference Client for Virtual ECOS.

Provides synchronous and asynchronous streaming generators connecting to Ollama
instances (local GPU or containerized workers) via the /api/chat endpoint with ChatML
dialogue turn separation.
"""

import json
import os
from typing import AsyncGenerator, Generator, List, Dict, Optional
import httpx

# Docker-friendly default: respects OLLAMA_HOST environment variable,
# falls back to local machine port 11434 if unset.
DEFAULT_OLLAMA_HOST = os.getenv("OLLAMA_HOST", "http://localhost:11434")
DEFAULT_MODEL = os.getenv("OLLAMA_MODEL", "qwen2.5:3b")
try:
    DEFAULT_TIMEOUT = httpx.Timeout(connect=10.0, read=60.0, write=10.0, pool=10.0)
except TypeError:
    DEFAULT_TIMEOUT = httpx.Timeout(60.0)


def build_chat_messages(
    user_message: str,
    system_prompt: Optional[str] = None,
    history: Optional[List[Dict[str, str]]] = None,
) -> List[Dict[str, str]]:
    """
    Construct structured message blocks for Ollama /api/chat.
    Enforces clear system, user, and assistant boundaries.
    """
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


def stream_generate_sync(
    prompt: str,
    system_prompt: Optional[str] = None,
    history: Optional[List[Dict[str, str]]] = None,
    host: Optional[str] = None,
    model: Optional[str] = None,
    temperature: float = 0.2,
) -> Generator[str, None, None]:
    """
    Synchronous generator streaming individual tokens from Ollama /api/chat.
    Useful for standalone CLI scripts and local verification tests.
    """
    base_url = (host or DEFAULT_OLLAMA_HOST).rstrip("/")
    endpoint = f"{base_url}/api/chat"
    target_model = model or DEFAULT_MODEL

    messages = build_chat_messages(user_message=prompt, system_prompt=system_prompt, history=history)

    payload = {
        "model": target_model,
        "messages": messages,
        "stream": True,
        "options": {
            "temperature": temperature,
        },
    }

    try:
        with httpx.Client(timeout=DEFAULT_TIMEOUT) as client:
            with client.stream("POST", endpoint, json=payload) as response:
                response.raise_for_status()
                for line in response.iter_lines():
                    if not line:
                        continue
                    try:
                        data = json.loads(line)
                        # In /api/chat token is in message.content; fallback to response for /api/generate
                        token = data.get("message", {}).get("content", "") or data.get("response", "")
                        if token:
                            yield token
                        if data.get("done", False):
                            break
                    except json.JSONDecodeError:
                        continue
    except httpx.ConnectError as err:
        raise ConnectionError(
            f"Failed to connect to Ollama at '{endpoint}'. Is Ollama running? (Error: {err})"
        ) from err
    except httpx.HTTPStatusError as err:
        raise RuntimeError(
            f"Ollama returned HTTP error {err.response.status_code}: {err.response.text}"
        ) from err


async def stream_patient_response(
    user_message: str,
    history: Optional[List[Dict[str, str]]] = None,
    system_prompt: Optional[str] = None,
    dialect: str = "darija",
    host: Optional[str] = None,
    model: Optional[str] = None,
    temperature: float = 0.2,
) -> AsyncGenerator[str, None]:
    """
    Asynchronous generator streaming patient response tokens.
    Contract defined in Milestone 1 for Dev 2's FastAPI route.
    """
    base_url = (host or DEFAULT_OLLAMA_HOST).rstrip("/")
    endpoint = f"{base_url}/api/chat"
    target_model = model or DEFAULT_MODEL

    messages = build_chat_messages(user_message=user_message, system_prompt=system_prompt, history=history)

    payload = {
        "model": target_model,
        "messages": messages,
        "stream": True,
        "options": {
            "temperature": temperature,
        },
    }

    try:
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
    except httpx.ConnectError as err:
        raise ConnectionError(
            f"Failed to connect to Ollama at '{endpoint}'. Is Ollama running? (Error: {err})"
        ) from err
    except httpx.HTTPStatusError as err:
        raise RuntimeError(
            f"Ollama returned HTTP error {err.response.status_code}: {err.response.text}"
        ) from err
