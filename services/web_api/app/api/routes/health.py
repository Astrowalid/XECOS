from fastapi import APIRouter
from app.core.config import settings
from app.state.redis_client import redis_manager

router = APIRouter(tags=["Health"])


@router.get("/health")
async def health_check():
    redis_ok = await redis_manager.ping()
    return {
        "status": "healthy" if redis_ok else "degraded",
        "service": settings.SERVICE_NAME,
        "dependencies": {
            "redis_state": "connected" if redis_ok else "disconnected",
        },
    }
