import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.api.routes import cases, chat, health
from app.core.config import settings
from app.state.redis_client import redis_manager
from app.state.task_queue import task_queue_manager

# Configure logging
logging.basicConfig(
    level=settings.LOG_LEVEL.upper(),
    format="%(asctime)s [%(levelname)s] %(name)s (%(process)d): %(message)s",
)
logger = logging.getLogger("xecos.web_api")


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Lifecycle hook for clean connection pool startup and teardown."""
    logger.info("Starting %s in %s mode...", settings.SERVICE_NAME, settings.ENVIRONMENT)
    try:
        await redis_manager.connect()
    except Exception as exc:
        logger.warning("Could not eagerly connect to Redis at startup: %s", exc)

    try:
        await task_queue_manager.connect()
    except Exception as exc:
        logger.warning("Could not eagerly connect to RabbitMQ at startup: %s", exc)

    yield

    logger.info("Shutting down %s...", settings.SERVICE_NAME)
    await task_queue_manager.disconnect()
    await redis_manager.disconnect()


app = FastAPI(
    title="Virtual ECOS - Stateless Clinical API",
    description="Backend microservice handling clinical sessions and token streaming.",
    version="0.1.0",
    lifespan=lifespan,
)

# CORS middleware for Next.js frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register routers
app.include_router(health.router)
app.include_router(chat.router)
app.include_router(cases.router)


@app.get("/")
async def root():
    return {
        "service": settings.SERVICE_NAME,
        "status": "online",
        "docs_url": "/docs",
        "endpoints": {
            "health": "/health",
            "chat_stream": "/api/v1/chat/message",
            "case_init": "/api/v1/cases/init",
            "case_history": "/api/v1/cases/{session_id}/history",
        },
    }
