import json
from typing import Any
import pytest
from httpx import ASGITransport, AsyncClient
from app.main import app
from app.state.redis_client import redis_manager
from app.state.task_queue import task_queue_manager


@pytest.fixture(autouse=True)
def mock_redis(monkeypatch):
    """In-memory mock for Redis manager to run tests without a live Redis server."""
    storage: dict[str, Any] = {}

    async def fake_connect():
        pass

    async def fake_disconnect():
        pass

    async def fake_ping():
        return True

    async def fake_save_profile(session_id: str, profile_data: dict):
        storage[f"session:{session_id}:profile"] = profile_data

    async def fake_get_profile(session_id: str):
        return storage.get(f"session:{session_id}:profile")

    async def fake_append_turn(session_id: str, role: str, content: str):
        key = f"session:{session_id}:history"
        if key not in storage:
            storage[key] = []
        storage[key].append({"role": role, "content": content})

    async def fake_get_history(session_id: str):
        return storage.get(f"session:{session_id}:history", [])

    monkeypatch.setattr(redis_manager, "connect", fake_connect)
    monkeypatch.setattr(redis_manager, "disconnect", fake_disconnect)
    monkeypatch.setattr(redis_manager, "ping", fake_ping)
    monkeypatch.setattr(redis_manager, "save_patient_profile", fake_save_profile)
    monkeypatch.setattr(redis_manager, "get_patient_profile", fake_get_profile)
    monkeypatch.setattr(redis_manager, "append_dialogue_turn", fake_append_turn)
    monkeypatch.setattr(redis_manager, "get_dialogue_history", fake_get_history)
    monkeypatch.setattr(task_queue_manager, "ping", fake_ping)


@pytest.mark.asyncio
async def test_health_endpoint():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        resp = await client.get("/health")
        assert resp.status_code == 200
        data = resp.json()
        assert data["status"] == "healthy"
        assert data["dependencies"]["redis_state"] == "connected"


@pytest.mark.asyncio
async def test_case_init_and_get():
    payload = {
        "session_id": "test-session-123",
        "patient_name": "Hajja Fatima",
        "patient_age": 58,
        "chief_complaint": "Sda3 f rasi w dwekh",
        "hidden_pathology": "Hypertension artérielle mal équilibrée",
        "dialect": "darija",
    }

    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        # Create case
        resp = await client.post("/api/v1/cases/init", json=payload)
        assert resp.status_code == 201
        assert resp.json()["session_id"] == "test-session-123"

        # Read back profile
        resp2 = await client.get("/api/v1/cases/test-session-123/profile")
        assert resp2.status_code == 200
        data = resp2.json()
        assert data["patient_name"] == "Hajja Fatima"
        assert data["patient_age"] == 58


@pytest.mark.asyncio
async def test_chat_message_sse_streaming():
    req_payload = {
        "session_id": "test-stream-456",
        "message": "Salam a Hajja, fin kayderrek?",
        "dialect": "darija",
    }

    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        async with client.stream("POST", "/api/v1/chat/message", json=req_payload) as response:
            assert response.status_code == 200
            assert "text/event-stream" in response.headers["content-type"]

            chunks = []
            async for line in response.aiter_lines():
                if line.startswith("data: "):
                    token_obj = json.loads(line.replace("data: ", ""))
                    chunks.append(token_obj)

            assert len(chunks) > 0
            assert chunks[-1]["done"] is True

        # Check that turns were persisted
        hist_resp = await client.get("/api/v1/cases/test-stream-456/history")
        assert hist_resp.status_code == 200
        history = hist_resp.json()["history"]
        assert len(history) == 2  # user + assistant
        assert history[0]["role"] == "user"
        assert history[0]["content"] == "Salam a Hajja, fin kayderrek?"
        assert history[1]["role"] == "assistant"
