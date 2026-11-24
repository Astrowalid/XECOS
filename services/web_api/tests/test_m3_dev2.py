import json
from unittest.mock import AsyncMock, MagicMock
import fakeredis.aioredis as fake_aioredis
import pytest
import pytest_asyncio
from httpx import ASGITransport, AsyncClient
from app.core.config import settings
from app.core.security import decode_access_token
from app.main import app
from app.state.redis_client import redis_manager
from app.state.task_queue import task_queue_manager
from services.rag_grader_worker.worker import process_ordonnance_message


@pytest_asyncio.fixture(autouse=True)
async def fake_redis_and_queue(monkeypatch):
    """Provide isolated in-memory FakeRedis and mocked RabbitMQ publisher per test."""
    fake_redis = fake_aioredis.FakeRedis(decode_responses=True)
    redis_manager.redis = fake_redis

    async def fake_connect():
        redis_manager.redis = fake_redis

    async def fake_disconnect():
        pass

    async def fake_ping():
        return True

    published_jobs: list[tuple[str, dict]] = []

    async def fake_publish_job(queue_name: str, payload: dict):
        published_jobs.append((queue_name, payload))

    monkeypatch.setattr(redis_manager, "connect", fake_connect)
    monkeypatch.setattr(redis_manager, "disconnect", fake_disconnect)
    monkeypatch.setattr(redis_manager, "ping", fake_ping)
    monkeypatch.setattr(task_queue_manager, "connect", fake_connect)
    monkeypatch.setattr(task_queue_manager, "disconnect", fake_disconnect)
    monkeypatch.setattr(task_queue_manager, "ping", fake_ping)
    monkeypatch.setattr(task_queue_manager, "publish_job", fake_publish_job)

    yield {"redis": fake_redis, "published_jobs": published_jobs}
    await fake_redis.aclose()


@pytest.mark.asyncio
async def test_health_includes_db_users():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        resp = await client.get("/health")
        assert resp.status_code == 200
        body = resp.json()
        assert body["status"] == "healthy"
        assert body["dependencies"]["db_users"] == "connected"
        assert body["dependencies"]["redis_state"] == "connected"
        assert body["dependencies"]["task_queue"] == "connected"


@pytest.mark.asyncio
async def test_student_registration_login_and_rbac():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        # 1. Student self-registration via /register
        reg = await client.post(
            "/api/v1/auth/register",
            json={
                "email": "Salma.Benali@fmp.ma",
                "password": "Password123!",
                "full_name": "Salma Benali",
                "student_id": "EXT-2026-01",
            },
        )
        assert reg.status_code == 201
        reg_data = reg.json()
        assert reg_data["token_type"] == "bearer"
        assert reg_data["user"]["role"] == "student"
        assert reg_data["user"]["email"] == "salma.benali@fmp.ma"

        claims = decode_access_token(reg_data["access_token"])
        assert claims["role"] == "student"
        assert claims["email"] == "salma.benali@fmp.ma"
        student_token = reg_data["access_token"]

        # 2. Duplicate registration rejected with 409
        dup = await client.post(
            "/api/v1/auth/signup",
            json={
                "email": "salma.benali@fmp.ma",
                "password": "Password123!",
                "full_name": "Salma Benali",
            },
        )
        assert dup.status_code == 409

        # 3. Invalid password rejected with 401
        bad_login = await client.post(
            "/api/v1/auth/login",
            json={"email": "salma.benali@fmp.ma", "password": "wrong"},
        )
        assert bad_login.status_code == 401

        # 4. /auth/me works with student token
        me = await client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {student_token}"})
        assert me.status_code == 200
        assert me.json()["student_id"] == "EXT-2026-01"

        # 5. Unauthenticated /active-sessions rejected with 401
        unauth = await client.get("/api/v1/cases/active-sessions")
        assert unauth.status_code == 401

        # 6. Student rejected with 403 Forbidden on admin endpoint
        forbidden = await client.get(
            "/api/v1/cases/active-sessions",
            headers={"Authorization": f"Bearer {student_token}"},
        )
        assert forbidden.status_code == 403

        # 7. Seeded admin login succeeds and accesses admin endpoint
        admin_login = await client.post(
            "/api/v1/auth/login",
            json={"email": settings.ADMIN_EMAIL_2, "password": settings.ADMIN_PASSWORD_2},
        )
        assert admin_login.status_code == 200
        admin_data = admin_login.json()
        assert admin_data["user"]["role"] == "admin"
        admin_token = admin_data["access_token"]

        allowed = await client.get(
            "/api/v1/cases/active-sessions",
            headers={"Authorization": f"Bearer {admin_token}"},
        )
        assert allowed.status_code == 200
        assert allowed.json() == []


@pytest.mark.asyncio
async def test_scenarios_and_isolated_multi_student_sessions():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        # 1. List seeded Moroccan scenarios
        scens_resp = await client.get("/api/v1/scenarios")
        assert scens_resp.status_code == 200
        scenarios = scens_resp.json()
        ids = {s["id"] for s in scenarios}
        assert {"scen-hta-fatima", "scen-diab-brahim", "scen-asthme-amina", "scen-ulcere-allal"}.issubset(ids)

        detail = await client.get("/api/v1/scenarios/scen-hta-fatima")
        assert detail.status_code == 200
        assert detail.json()["patient_name"] == "Hajja Fatima"

        # 2. Register two students
        u1 = (
            await client.post(
                "/api/v1/auth/register",
                json={"email": "s1@fmp.ma", "password": "secret123", "full_name": "Student One", "student_id": "EXT-01"},
            )
        ).json()
        u2 = (
            await client.post(
                "/api/v1/auth/register",
                json={"email": "s2@fmp.ma", "password": "secret123", "full_name": "Student Two", "student_id": "EXT-02"},
            )
        ).json()

        # 3. Both initialize the same scenario without colliding
        init1 = await client.post(
            "/api/v1/cases/init",
            json={"scenario_id": "scen-hta-fatima"},
            headers={"Authorization": f"Bearer {u1['access_token']}"},
        )
        init2 = await client.post(
            "/api/v1/cases/init",
            json={"scenario_id": "scen-hta-fatima"},
            headers={"Authorization": f"Bearer {u2['access_token']}"},
        )
        assert init1.status_code == 201
        assert init2.status_code == 201
        sess1 = init1.json()["session_id"]
        sess2 = init2.json()["session_id"]
        assert sess1 != sess2
        assert sess1.startswith(f"sess_{u1['user']['id']}_scen-hta-fatima_")
        assert sess2.startswith(f"sess_{u2['user']['id']}_scen-hta-fatima_")

        # 4. Separate chat turns stay completely isolated in Redis
        async with client.stream(
            "POST",
            "/api/v1/chat/message",
            json={"session_id": sess1, "message": "Salam Hajja, fin kayderrek?", "dialect": "darija"},
        ) as stream_resp:
            assert stream_resp.status_code == 200
            async for _ in stream_resp.aiter_lines():
                pass

        h1 = (await client.get(f"/api/v1/cases/{sess1}/history")).json()
        h2 = (await client.get(f"/api/v1/cases/{sess2}/history")).json()
        assert h1["turns_count"] == 2
        assert h2["turns_count"] == 0

        # 5. Admin active-sessions lists both sessions with accurate turn counts
        admin_token = (
            await client.post(
                "/api/v1/auth/login",
                json={"email": settings.ADMIN_EMAIL_1, "password": settings.ADMIN_PASSWORD_1},
            )
        ).json()["access_token"]
        active = (
            await client.get("/api/v1/cases/active-sessions", headers={"Authorization": f"Bearer {admin_token}"})
        ).json()
        by_id = {item["session_id"]: item for item in active}
        assert by_id[sess1]["turns_count"] == 2
        assert by_id[sess2]["turns_count"] == 0
        assert by_id[sess1]["student_name"] == "Student One (EXT-01)"


@pytest.mark.asyncio
async def test_ordonnance_submission_and_worker_grading_flow(fake_redis_and_queue):
    fake_redis = fake_redis_and_queue["redis"]
    published_jobs = fake_redis_and_queue["published_jobs"]

    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        # 1. Initialize scenario session
        init_resp = await client.post(
            "/api/v1/cases/init",
            json={"scenario_id": "scen-hta-fatima", "student_id": "EXT-2026-MED", "student_name": "Walid"},
        )
        session_id = init_resp.json()["session_id"]

        # 2. Submit ordonnance -> queued in RabbitMQ
        ord_resp = await client.post(
            f"/api/v1/cases/{session_id}/ordonnance",
            json={
                "session_id": session_id,
                "working_diagnosis": "Poussée hypertensive",
                "prescriptions": [{"molecule": "Amlodipine", "dosage": "5 mg", "frequency": "1x/jour", "duration": "1 mois"}],
                "lifestyle_advice": "Régime hyposodé",
            },
        )
        assert ord_resp.status_code == 202
        assert ord_resp.json()["status"] == "PENDING_EVALUATION"
        assert len(published_jobs) == 1
        queue_name, job_payload = published_jobs[0]
        assert queue_name == settings.RABBITMQ_QUEUE
        assert job_payload["patient_context"]["true_condition"].startswith("Poussée hypertensive")

        # 3. Scorecard polling before worker runs -> PENDING_EVALUATION
        pending = await client.get(f"/api/v1/cases/{session_id}/scorecard")
        assert pending.status_code == 200
        assert pending.json()["status"] == "PENDING_EVALUATION"

        # 4. Simulate rag_grader_worker consuming the RabbitMQ job
        mock_msg = MagicMock()
        mock_msg.body = json.dumps(job_payload).encode("utf-8")
        mock_msg.headers = {}
        mock_msg.ack = AsyncMock()
        mock_msg.nack = AsyncMock()

        mock_scorecard = {
            "session_id": session_id,
            "student_id": "EXT-2026-MED",
            "patient_name": "Hajja Fatima",
            "scenario_id": "scen-hta-fatima",
            "history_taking_score": 18.0,
            "pharmacological_score": 17.0,
            "total_score": 35.0,
            "max_score": 40,
            "percentage": 87.5,
            "status": "ECOS_EVALUATED",
            "evaluator_feedback": "Très bien.",
            "rubrics": [],
        }

        result = await process_ordonnance_message(
            message=mock_msg,
            redis_client=fake_redis,
            evaluator=lambda _data: mock_scorecard,
        )
        assert result["total_score"] == 35.0
        mock_msg.ack.assert_awaited_once()
        mock_msg.nack.assert_not_awaited()

        # 5. Scorecard polling after worker runs -> ECOS_EVALUATED
        done = await client.get(f"/api/v1/cases/{session_id}/scorecard")
        assert done.status_code == 200
        assert done.json()["status"] == "ECOS_EVALUATED"
        assert done.json()["total_score"] == 35.0
        profile = await redis_manager.get_patient_profile(session_id)
        assert profile["status"] == "ECOS_EVALUATED"


@pytest.mark.asyncio
async def test_worker_retry_and_dead_letter_on_failure(fake_redis_and_queue):
    fake_redis = fake_redis_and_queue["redis"]

    def failing_evaluator(_data):
        raise RuntimeError("Transient ChromaDB error")

    # Attempt 0 (< MAX_RETRIES=3): republishes with x-retry-count=1 and acks original
    mock_channel = MagicMock()
    mock_channel.is_closed = False
    mock_channel.default_exchange.publish = AsyncMock()

    mock_msg = MagicMock()
    mock_msg.body = json.dumps({"session_id": "sess_fail_1"}).encode("utf-8")
    mock_msg.headers = {}
    mock_msg.ack = AsyncMock()
    mock_msg.nack = AsyncMock()

    res = await process_ordonnance_message(
        message=mock_msg,
        redis_client=fake_redis,
        channel=mock_channel,
        evaluator=failing_evaluator,
    )
    assert res is None
    mock_channel.default_exchange.publish.assert_awaited_once()
    mock_msg.ack.assert_awaited_once()

    # Attempt 3 (exhausted MAX_RETRIES=3): nacks without requeue
    mock_msg_final = MagicMock()
    mock_msg_final.body = json.dumps({"session_id": "sess_fail_1"}).encode("utf-8")
    mock_msg_final.headers = {"x-retry-count": 3}
    mock_msg_final.ack = AsyncMock()
    mock_msg_final.nack = AsyncMock()

    res_final = await process_ordonnance_message(
        message=mock_msg_final,
        redis_client=fake_redis,
        channel=mock_channel,
        evaluator=failing_evaluator,
    )
    assert res_final is None
    mock_msg_final.nack.assert_awaited_once_with(requeue=False)


@pytest.mark.asyncio
async def test_worker_integrates_with_real_ecos_evaluator(fake_redis_and_queue, monkeypatch):
    """Verify rag_grader_worker invokes Dev 3's real evaluate_ecos_submission cleanly."""
    fake_redis = fake_redis_and_queue["redis"]
    monkeypatch.delenv("GEMINI_EVALUATOR_API_KEY_01", raising=False)

    job_payload = {
        "session_id": "sess_usr_real_scen-hta-fatima_123456",
        "student_id": "EXT-2026-MED",
        "patient_name": "Hajja Fatima",
        "scenario_id": "scen-hta-fatima",
        "working_diagnosis": "Poussée hypertensive sur rupture thérapeutique",
        "prescriptions": [
            {"molecule": "Amlodipine", "dosage": "5 mg", "frequency": "1x/jour", "duration": "1 mois"}
        ],
        "transcript": [
            {"role": "user", "content": "Salam Hajja Fatima, fin kayderrek rasek? Wach katchorbi dwa dyal tansion?"},
            {"role": "assistant", "content": "Salam a wlidi, kayderni rasi bzaf w hbesst Amlor 5mg hadi 5 iyyam."},
        ],
        "patient_context": {
            "patient_name": "Hajja Fatima",
            "true_condition": "Hypertension artérielle",
            "active_conditions": ["Hypertension artérielle"],
        },
    }

    mock_msg = MagicMock()
    mock_msg.body = json.dumps(job_payload).encode("utf-8")
    mock_msg.headers = {}
    mock_msg.ack = AsyncMock()
    mock_msg.nack = AsyncMock()

    scorecard = await process_ordonnance_message(
        message=mock_msg,
        redis_client=fake_redis,
    )
    assert scorecard is not None
    assert scorecard["status"] == "ECOS_EVALUATED"
    assert scorecard["max_score"] == 40
    assert scorecard["pharmacological_score"] > 0
    assert scorecard["history_taking_score"] > 0
    mock_msg.ack.assert_awaited_once()

    stored = await redis_manager.get_scorecard("sess_usr_real_scen-hta-fatima_123456")
    assert stored is not None
    assert stored["total_score"] == scorecard["total_score"]
