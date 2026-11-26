"""End-to-end integration tests connecting Dev 2 (web_api + rag_grader_worker + Redis)
with Dev 3 (ai_dispatcher + llm_engine worker + Moroccan DMP RAG & ECOS evaluator).
"""

import json
import os
from unittest.mock import AsyncMock, MagicMock

import fakeredis.aioredis as fake_aioredis
import httpx
import pytest
import pytest_asyncio
from fastapi.responses import StreamingResponse
from httpx import ASGITransport, AsyncClient

os.environ.setdefault("ENABLE_HEALTH_MONITOR", "false")

from app.core.config import settings
from app.main import app as web_app
from app.state.redis_client import redis_manager
from app.state.task_queue import task_queue_manager
from services.ai_dispatcher import dispatcher as disp_mod
from services.llm_engine import worker as worker_mod
from services.rag_grader_worker.worker import process_ordonnance_message


@pytest_asyncio.fixture(autouse=True)
async def isolated_dev2_dev3_env(monkeypatch):
    """Provide isolated FakeRedis and captured RabbitMQ jobs for integration tests."""
    fake_redis = fake_aioredis.FakeRedis(decode_responses=True)
    redis_manager.redis = fake_redis
    published_jobs: list[tuple[str, dict]] = []

    async def fake_connect():
        redis_manager.redis = fake_redis

    async def fake_noop():
        pass

    async def fake_ping():
        return True

    async def fake_publish_job(queue_name: str, payload: dict):
        published_jobs.append((queue_name, payload))

    monkeypatch.setattr(redis_manager, "connect", fake_connect)
    monkeypatch.setattr(redis_manager, "disconnect", fake_noop)
    monkeypatch.setattr(redis_manager, "ping", fake_ping)
    monkeypatch.setattr(task_queue_manager, "connect", fake_noop)
    monkeypatch.setattr(task_queue_manager, "disconnect", fake_noop)
    monkeypatch.setattr(task_queue_manager, "ping", fake_ping)
    monkeypatch.setattr(task_queue_manager, "publish_job", fake_publish_job)
    monkeypatch.delenv("GEMINI_EVALUATOR_API_KEY_01", raising=False)

    yield {"redis": fake_redis, "published_jobs": published_jobs}
    await fake_redis.aclose()


def _install_inprocess_cluster(monkeypatch, empty_first_worker: bool = False):
    """Route web_api -> ai_dispatcher -> llm_worker in-process via httpx.AsyncClient."""
    disp_mod.registry.workers.clear()
    disp_mod.registry.failovers_triggered = 0
    disp_mod.registry.total_dispatched_requests = 0
    disp_mod.registry.register_worker("llm_worker_1", "http://worker1", is_backup=False)
    disp_mod.registry.register_worker("llm_worker_2", "http://worker2", is_backup=False)
    disp_mod.registry.register_worker("llm_worker_backup", "http://worker_backup", is_backup=True)

    for w in disp_mod.registry.workers.values():
        w.status = "standby" if w.is_backup else "healthy"
        w.latency_ms = 10.0

    # Ensure worker runs in deterministic mock streaming mode without external keys
    monkeypatch.setattr(worker_mod, "PROVIDER", "mock")
    monkeypatch.setattr(worker_mod, "GROQ_API_KEY", "")

    real_async_client = httpx.AsyncClient

    class RoutedAsyncClient:
        def __init__(self, *args, **kwargs):
            self._kwargs = kwargs
            self._inner = None

        async def __aenter__(self):
            return self

        async def __aexit__(self, exc_type, exc, tb):
            if self._inner is not None:
                await self._inner.__aexit__(exc_type, exc, tb)

        def stream(self, method: str, url: str, **kwargs):
            if url.startswith(settings.AI_DISPATCHER_URL):
                self._inner = real_async_client(
                    transport=ASGITransport(app=disp_mod.app),
                    base_url=settings.AI_DISPATCHER_URL,
                )
                path = url.replace(settings.AI_DISPATCHER_URL.rstrip("/"), "")
                return self._inner.stream(method, path, **kwargs)

            if url.startswith("http://worker1") and empty_first_worker:
                # Simulate a worker that sends HTTP 200 but closes with empty stream (e.g. upstream 429 mid-generator)
                from fastapi import FastAPI

                broken_app = FastAPI()

                @broken_app.post("/chat/stream")
                async def broken_stream():
                    async def empty_gen():
                        if False:
                            yield ""

                    return StreamingResponse(
                        empty_gen(),
                        media_type="text/event-stream",
                        headers={"X-Handled-By": "llm_worker_1"},
                    )

                self._inner = real_async_client(transport=ASGITransport(app=broken_app), base_url="http://worker1")
                return self._inner.stream(method, "/chat/stream", **kwargs)

            # Route worker1/worker2/worker_backup to llm_engine worker_mod.app with matching WORKER_ID header
            worker_id = "llm_worker_1"
            if "worker2" in url:
                worker_id = "llm_worker_2"
            elif "worker_backup" in url:
                worker_id = "llm_worker_backup"

            monkeypatch.setattr(worker_mod, "WORKER_ID", worker_id)
            self._inner = real_async_client(transport=ASGITransport(app=worker_mod.app), base_url="http://worker")
            return self._inner.stream(method, "/chat/stream", **kwargs)

    monkeypatch.setattr("app.api.routes.chat.httpx.AsyncClient", RoutedAsyncClient)
    monkeypatch.setattr("services.ai_dispatcher.dispatcher.httpx.AsyncClient", RoutedAsyncClient)


@pytest.mark.asyncio
async def test_chat_dispatcher_worker_handshake_and_telemetry(monkeypatch):
    """Verify web_api -> ai_dispatcher -> llm_worker streams cleanly and persists handled_by."""
    _install_inprocess_cluster(monkeypatch, empty_first_worker=False)

    async with AsyncClient(transport=ASGITransport(app=web_app), base_url="http://test") as client:
        init_resp = await client.post("/api/v1/cases/init", json={"scenario_id": "scen-diab-brahim"})
        assert init_resp.status_code == 201
        session_id = init_resp.json()["session_id"]

        events: list[dict] = []
        raw_lines: list[str] = []
        async with client.stream(
            "POST",
            "/api/v1/chat/message",
            json={"session_id": session_id, "message": "Salam Si Brahim, chno kayderrek?", "dialect": "darija"},
        ) as resp:
            assert resp.status_code == 200
            async for line in resp.aiter_lines():
                if not line:
                    continue
                raw_lines.append(line)
                if line.startswith("data: "):
                    events.append(json.loads(line[6:]))

        # Internal SSE comment must be stripped before reaching the client
        assert not any(l.startswith(": x-handled-by:") for l in raw_lines)
        assert len(events) > 0
        assert events[-1]["done"] is True

        profile = await redis_manager.get_patient_profile(session_id)
        assert profile is not None
        assert profile["handled_by"] == "llm_worker_1"
        assert profile["prompt_file"] == "si_brahim.txt"

        admin_token = (
            await client.post(
                "/api/v1/auth/login",
                json={"email": settings.ADMIN_EMAIL_1, "password": settings.ADMIN_PASSWORD_1},
            )
        ).json()["access_token"]
        active = (
            await client.get("/api/v1/cases/active-sessions", headers={"Authorization": f"Bearer {admin_token}"})
        ).json()
        by_id = {s["session_id"]: s for s in active}
        assert by_id[session_id]["handled_by"] == "llm_worker_1"
        assert by_id[session_id]["turns_count"] == 2


@pytest.mark.asyncio
async def test_dispatcher_failover_on_empty_worker_stream(monkeypatch):
    """Verify ai_dispatcher fails over transparently when primary worker yields empty stream."""
    _install_inprocess_cluster(monkeypatch, empty_first_worker=True)

    async with AsyncClient(transport=ASGITransport(app=web_app), base_url="http://test") as client:
        init_resp = await client.post("/api/v1/cases/init", json={"scenario_id": "scen-asthme-amina"})
        session_id = init_resp.json()["session_id"]

        events: list[dict] = []
        async with client.stream(
            "POST",
            "/api/v1/chat/message",
            json={"session_id": session_id, "message": "Bonjour Amina, depuis quand sifflez-vous ?", "dialect": "french"},
        ) as resp:
            assert resp.status_code == 200
            async for line in resp.aiter_lines():
                if line.startswith("data: "):
                    events.append(json.loads(line[6:]))

        assert len(events) > 0
        assert events[-1]["done"] is True
        assert disp_mod.registry.failovers_triggered >= 1
        assert disp_mod.registry.workers["llm_worker_1"].status == "offline"

        profile = await redis_manager.get_patient_profile(session_id)
        assert profile["handled_by"] in ("llm_worker_2", "llm_worker_backup")


@pytest.mark.asyncio
@pytest.mark.parametrize(
    "scenario_id,working_diagnosis,molecule,dosage,doctor_turn,expect_valid",
    [
        (
            "scen-hta-fatima",
            "Poussée hypertensive",
            "Amlor",
            "5 mg",
            "Salam Hajja Fatima, fin kayderrek rasek? Wach 3endek flou visuel w hbessti Amlor w kliti l-melha?",
            True,
        ),
        (
            "scen-diab-brahim",
            "Diabète de type 2 décompensé",
            "Glucophage",
            "850 mg",
            "Salam Si Brahim, chhal hadi wenta katboul bzaf? Wach 3endek skhana w hbessti Metformine w katchrob atay b sokkar?",
            True,
        ),
        (
            "scen-asthme-amina",
            "Crise d'asthme aiguë",
            "Ventoline",
            "100 mcg",
            "Bonjour Amina, depuis quand sifflez-vous la nuit? Pouvez-vous parler normalement? Avez-vous utilisé Ventoline après la poussière ?",
            True,
        ),
        (
            "scen-ulcere-allal",
            "Ulcère gastro-duodénal",
            "Mopral",
            "20 mg",
            "Salam Si Allal, fin kayn l-7riq f l-ma3da? Wach kayn dem wlla katchrob Ibuprofène w l-qahwa ?",
            True,
        ),
        (
            "scen-ulcere-allal",
            "Lombalgie",
            "Ibuprofène",
            "400 mg",
            "Prenez Ibuprofène pour la douleur.",
            False,
        ),
    ],
)
async def test_all_four_scenarios_end_to_end_grading(
    isolated_dev2_dev3_env,
    scenario_id,
    working_diagnosis,
    molecule,
    dosage,
    doctor_turn,
    expect_valid,
):
    """Verify full init -> chat history -> ordonnance -> rag_grader_worker -> scorecard across all 4 scenarios."""
    fake_redis = isolated_dev2_dev3_env["redis"]
    published_jobs = isolated_dev2_dev3_env["published_jobs"]

    async with AsyncClient(transport=ASGITransport(app=web_app), base_url="http://test") as client:
        init_resp = await client.post("/api/v1/cases/init", json={"scenario_id": scenario_id})
        assert init_resp.status_code == 201
        session_id = init_resp.json()["session_id"]

        await redis_manager.append_dialogue_turn(session_id, "user", doctor_turn)
        await redis_manager.append_dialogue_turn(session_id, "assistant", "Réponse du patient simulé.")

        ord_resp = await client.post(
            f"/api/v1/cases/{session_id}/ordonnance",
            json={
                "session_id": session_id,
                "working_diagnosis": working_diagnosis,
                "prescriptions": [{"molecule": molecule, "dosage": dosage, "frequency": "1x/jour", "duration": "1 mois"}],
                "lifestyle_advice": "Mesures hygiéno-diététiques adaptées.",
            },
        )
        assert ord_resp.status_code == 202
        assert len(published_jobs) == 1
        _, job_payload = published_jobs[0]

        mock_msg = MagicMock()
        mock_msg.body = json.dumps(job_payload).encode("utf-8")
        mock_msg.headers = {}
        mock_msg.ack = AsyncMock()
        mock_msg.nack = AsyncMock()

        scorecard = await process_ordonnance_message(message=mock_msg, redis_client=fake_redis)
        assert scorecard is not None
        mock_msg.ack.assert_awaited_once()

        polled = await client.get(f"/api/v1/cases/{session_id}/scorecard")
        assert polled.status_code == 200
        body = polled.json()
        assert body["status"] == "ECOS_EVALUATED"
        assert body["scenario_id"] == scenario_id

        if expect_valid:
            assert body["pharmacological_score"] >= 18.0
            assert body["history_taking_score"] >= 14.0
            assert body["fatal_contraindication_detected"] is False
            assert body["decision_finale"] == "VALIDÉ"
        else:
            assert body["fatal_contraindication_detected"] is True
            assert body["pharmacological_score"] <= 6.0
            assert "AJOURNÉ" in body["decision_finale"]
