import os
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    SERVICE_NAME: str = os.getenv("SERVICE_NAME", "web_api_1")
    ENVIRONMENT: str = os.getenv("ENVIRONMENT", "development")
    LOG_LEVEL: str = os.getenv("LOG_LEVEL", "info")

    # Strict Docker service DNS defaults: never localhost for inter-service communication
    REDIS_HOST: str = os.getenv("REDIS_HOST", "redis_state")
    REDIS_PORT: int = int(os.getenv("REDIS_PORT", "6379"))
    REDIS_DB: int = int(os.getenv("REDIS_DB", "0"))
    REDIS_PASSWORD: str | None = os.getenv("REDIS_PASSWORD", None)

    # Ollama / AI Dispatcher endpoints (ready for Milestone 2 / Day 6 integration)
    AI_DISPATCHER_URL: str = os.getenv("AI_DISPATCHER_URL", "http://ai_dispatcher:5000")
    OLLAMA_NODE_A_URL: str = os.getenv("OLLAMA_NODE_A_URL", "http://llm_worker_1:11434")

    # CORS settings
    CORS_ORIGINS: list[str] = ["*"]

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore"
    )


settings = Settings()
