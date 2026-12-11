import json
import logging
from datetime import datetime, timezone
from typing import Any
import redis.asyncio as aioredis
from app.core.config import settings

logger = logging.getLogger(__name__)


class RedisSessionManager:
    """Centralized Redis Session State Manager.

    Follows pinned contracts:
    - session:{session_id}:profile -> Hash storing demographics and clinical facts
    - session:{session_id}:history -> List of JSON-serialized turns: {"role": "...", "content": "..."}
    """

    def __init__(self) -> None:
        self.redis: aioredis.Redis | None = None

    @property
    def client(self) -> aioredis.Redis | None:
        return self.redis

    def _serialize_hash_fields(self, fields: dict[str, Any]) -> dict[str, str]:
        return {
            k: json.dumps(v) if (v is None or isinstance(v, (dict, list, bool))) else str(v)
            for k, v in fields.items()
        }

    async def update_patient_profile(self, session_id: str, fields: dict[str, Any]) -> None:
        """Update specific fields in patient profile hash."""
        if not self.redis:
            raise RuntimeError("Redis client not initialized")
        mapping = self._serialize_hash_fields(fields)
        key = self._profile_key(session_id)
        await self.redis.hset(key, mapping=mapping)

    async def connect(self) -> None:
        """Initialize connection pool to redis_state:6379, with fallback to in-memory FakeRedis."""
        logger.info(
            "Connecting to Redis at %s:%s (DB %s)",
            settings.REDIS_HOST,
            settings.REDIS_PORT,
            settings.REDIS_DB,
        )
        try:
            self.redis = aioredis.Redis(
                host=settings.REDIS_HOST,
                port=settings.REDIS_PORT,
                db=settings.REDIS_DB,
                password=settings.REDIS_PASSWORD,
                decode_responses=True,
                socket_timeout=1.0,
                socket_connect_timeout=1.0,
            )
            await self.redis.ping()
            logger.info("Successfully connected to redis_state.")
        except Exception as exc:
            logger.warning("Could not reach real Redis (%s). Initializing in-memory FakeRedis for local development.", exc)
            try:
                import fakeredis.aioredis as fake_aioredis
                self.redis = fake_aioredis.FakeRedis(decode_responses=True)
                logger.info("FakeRedis in-memory store initialized successfully.")
            except ImportError:
                raise exc

    async def disconnect(self) -> None:
        """Close connection pool gracefully."""
        if self.redis:
            await self.redis.aclose()
            logger.info("Closed Redis connection pool.")

    async def ping(self) -> bool:
        """Check if Redis node is responsive."""
        if not self.redis:
            return False
        try:
            return await self.redis.ping()
        except Exception as exc:
            logger.error("Redis ping failed: %s", exc)
            return False

    def _profile_key(self, session_id: str) -> str:
        return f"session:{session_id}:profile"

    def _history_key(self, session_id: str) -> str:
        return f"session:{session_id}:history"

    def _scorecard_key(self, session_id: str) -> str:
        return f"session:{session_id}:scorecard"

    # --- Patient Profile Operations ---

    async def save_patient_profile(self, session_id: str, profile_data: dict[str, Any]) -> None:
        """Persist patient profile in Redis hash."""
        if not self.redis:
            raise RuntimeError("Redis client not initialized")

        # Convert non-string values to JSON strings for Redis hash storage
        mapping = self._serialize_hash_fields(profile_data)
        key = self._profile_key(session_id)
        await self.redis.hset(key, mapping=mapping)
        logger.info("Saved patient profile for session: %s", session_id)

    async def get_patient_profile(self, session_id: str) -> dict[str, Any] | None:
        """Retrieve patient profile from Redis hash."""
        if not self.redis:
            raise RuntimeError("Redis client not initialized")

        key = self._profile_key(session_id)
        data = await self.redis.hgetall(key)
        if not data:
            return None

        # Reconstruct typed fields
        result: dict[str, Any] = {}
        for k, v in data.items():
            if k == "patient_age":
                result[k] = int(v)
            else:
                try:
                    result[k] = json.loads(v)
                except (json.JSONDecodeError, TypeError):
                    result[k] = v
        return result

    # --- Dialogue History Operations ---

    async def append_dialogue_turn(self, session_id: str, role: str, content: str) -> None:
        """Append a dialogue turn to session:{session_id}:history list."""
        if not self.redis:
            raise RuntimeError("Redis client not initialized")

        key = self._history_key(session_id)
        turn_data = json.dumps({"role": role, "content": content})
        await self.redis.rpush(key, turn_data)
        logger.debug("Appended [%s] turn to session %s", role, session_id)

    async def get_dialogue_history(self, session_id: str) -> list[dict[str, str]]:
        """Retrieve all turns for session ordered chronologically."""
        if not self.redis:
            raise RuntimeError("Redis client not initialized")

        key = self._history_key(session_id)
        items = await self.redis.lrange(key, 0, -1)
        return [json.loads(item) for item in items]

    async def clear_session(self, session_id: str) -> None:
        """Remove all keys related to a session."""
        if not self.redis:
            raise RuntimeError("Redis client not initialized")

        await self.redis.delete(
            self._profile_key(session_id),
            self._history_key(session_id),
            self._scorecard_key(session_id),
        )

    # --- Scorecard & Active Sessions Operations ---

    async def save_scorecard(self, session_id: str, scorecard: dict[str, Any]) -> None:
        """Persist evaluated ECOS scorecard JSON under session:{session_id}:scorecard."""
        if not self.redis:
            raise RuntimeError("Redis client not initialized")
        await self.redis.set(self._scorecard_key(session_id), json.dumps(scorecard, ensure_ascii=False))
        logger.info("Saved ECOS scorecard for session: %s", session_id)

    async def get_scorecard(self, session_id: str) -> dict[str, Any] | None:
        """Retrieve evaluated ECOS scorecard JSON from Redis."""
        if not self.redis:
            raise RuntimeError("Redis client not initialized")
        raw = await self.redis.get(self._scorecard_key(session_id))
        if not raw:
            return None
        return json.loads(raw)

    async def list_active_sessions(self, max_age_seconds: int = 120) -> list[dict[str, Any]]:
        """Scan Redis session:*:profile keys and return only currently live consultations."""
        if not self.redis:
            raise RuntimeError("Redis client not initialized")

        now = datetime.now(timezone.utc)
        inactive_statuses = {"ENDED", "COMPLETED", "ORDONNANCE_SUBMISSION", "EVALUATED"}
        sessions: list[dict[str, Any]] = []
        async for key in self.redis.scan_iter(match="session:*:profile"):
            # Key format: session:{session_id}:profile
            parts = key.split(":", 2)
            if len(parts) != 3:
                continue
            session_id = parts[1]
            profile = await self.get_patient_profile(session_id)
            if not profile:
                continue

            session_status = str(profile.get("status", "INTERROGATION")).upper()
            if session_status in inactive_statuses:
                continue

            if await self.redis.exists(self._scorecard_key(session_id)):
                continue

            last_active_raw = profile.get("last_active")
            if not last_active_raw:
                continue
            try:
                last_active_dt = datetime.fromisoformat(str(last_active_raw).replace("Z", "+00:00"))
                if last_active_dt.tzinfo is None:
                    last_active_dt = last_active_dt.replace(tzinfo=timezone.utc)
                if (now - last_active_dt).total_seconds() > max_age_seconds:
                    continue
            except ValueError:
                continue

            turns_count = await self.redis.llen(self._history_key(session_id))
            student_name = profile.get("student_name") or profile.get("student_id") or "Étudiant anonyme"
            if profile.get("student_id") and profile.get("student_name") and profile["student_id"] not in profile["student_name"]:
                student_name = f"{profile['student_name']} ({profile['student_id']})"

            scenario_label = profile.get("scenario_title") or (
                f"{profile.get('hidden_pathology', 'Consultation')} ({profile.get('patient_name', 'Patient')})"
            )

            sessions.append(
                {
                    "session_id": session_id,
                    "student_name": student_name,
                    "scenario": scenario_label,
                    "dialect": profile.get("dialect", "darija"),
                    "turns_count": int(turns_count),
                    "status": profile.get("status", "INTERROGATION"),
                    "last_active": profile.get("last_active", ""),
                    "handled_by": profile.get("handled_by", "unassigned"),
                }
            )

        sessions.sort(key=lambda item: item.get("last_active", ""), reverse=True)
        return sessions


# Singleton instance
redis_manager = RedisSessionManager()
