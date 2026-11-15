from fastapi import APIRouter
from app.core.config import settings
from app.state.redis_client import redis_manager
from app.state.task_queue import task_queue_manager

router = APIRouter(tags=["Health"])


@router.get("/health")
async def health_check():
    redis_ok = await redis_manager.ping()
    rabbitmq_ok = await task_queue_manager.ping()
    is_healthy = redis_ok and rabbitmq_ok

    return {
        "status": "healthy" if is_healthy else "degraded",
        "service": settings.SERVICE_NAME,
        "dependencies": {
            "redis_state": "connected" if redis_ok else "disconnected",
            "task_queue": "connected" if rabbitmq_ok else "disconnected",
        },
    }
