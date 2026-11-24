from fastapi import APIRouter
from sqlalchemy import text
from app.core.config import settings
from app.db.session import AsyncSessionLocal
from app.state.redis_client import redis_manager
from app.state.task_queue import task_queue_manager

router = APIRouter(tags=["Health"])


async def _check_db() -> bool:
    try:
        async with AsyncSessionLocal() as db:
            await db.execute(text("SELECT 1"))
        return True
    except Exception:
        return False


@router.get("/health")
async def health_check():
    redis_ok = await redis_manager.ping()
    rabbitmq_ok = await task_queue_manager.ping()
    db_ok = await _check_db()
    is_healthy = redis_ok and rabbitmq_ok and db_ok

    return {
        "status": "healthy" if is_healthy else "degraded",
        "service": settings.SERVICE_NAME,
        "dependencies": {
            "db_users": "connected" if db_ok else "disconnected",
            "redis_state": "connected" if redis_ok else "disconnected",
            "task_queue": "connected" if rabbitmq_ok else "disconnected",
        },
    }
