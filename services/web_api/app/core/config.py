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

    # PostgreSQL Relational Database settings (db_users:5432)
    POSTGRES_USER: str = os.getenv("POSTGRES_USER", "xecos_admin")
    POSTGRES_PASSWORD: str = os.getenv("POSTGRES_PASSWORD", "xecos_secure_pwd")
    POSTGRES_DB: str = os.getenv("POSTGRES_DB", "xecos_db")
    POSTGRES_HOST: str = os.getenv("POSTGRES_HOST", "db_users")
    POSTGRES_PORT: int = int(os.getenv("POSTGRES_PORT", "5432"))
    DATABASE_URL: str | None = os.getenv("DATABASE_URL", None)

    @property
    def effective_database_url(self) -> str:
        if self.DATABASE_URL:
            return self.DATABASE_URL
        return (
            f"postgresql+asyncpg://{self.POSTGRES_USER}:{self.POSTGRES_PASSWORD}"
            f"@{self.POSTGRES_HOST}:{self.POSTGRES_PORT}/{self.POSTGRES_DB}"
        )

    # JWT Authentication settings
    JWT_SECRET_KEY: str = os.getenv("JWT_SECRET_KEY", "xecos-dev-jwt-secret-change-in-prod")
    JWT_ALGORITHM: str = os.getenv("JWT_ALGORITHM", "HS256")
    JWT_EXPIRE_MINUTES: int = int(os.getenv("JWT_EXPIRE_MINUTES", "1440"))

    # Seeded Administrator Accounts (override via .env)
    ADMIN_EMAIL_1: str = os.getenv("ADMIN_EMAIL_1", "admin1@xecos.ma")
    ADMIN_PASSWORD_1: str = os.getenv("ADMIN_PASSWORD_1", "AdminXecos2026!")
    ADMIN_NAME_1: str = os.getenv("ADMIN_NAME_1", "Dr. Admin Dev 1")

    ADMIN_EMAIL_2: str = os.getenv("ADMIN_EMAIL_2", "admin2@xecos.ma")
    ADMIN_PASSWORD_2: str = os.getenv("ADMIN_PASSWORD_2", "AdminXecos2026!")
    ADMIN_NAME_2: str = os.getenv("ADMIN_NAME_2", "Dr. Admin Dev 2")

    ADMIN_EMAIL_3: str = os.getenv("ADMIN_EMAIL_3", "admin3@xecos.ma")
    ADMIN_PASSWORD_3: str = os.getenv("ADMIN_PASSWORD_3", "AdminXecos2026!")
    ADMIN_NAME_3: str = os.getenv("ADMIN_NAME_3", "Dr. Admin Dev 3")

    # RabbitMQ Message Broker settings
    RABBITMQ_HOST: str = os.getenv("RABBITMQ_HOST", "task_queue")
    RABBITMQ_PORT: int = int(os.getenv("RABBITMQ_PORT", "5672"))
    RABBITMQ_USER: str = os.getenv("RABBITMQ_USER", "guest")
    RABBITMQ_PASSWORD: str = os.getenv("RABBITMQ_PASSWORD", "guest")
    RABBITMQ_QUEUE: str = os.getenv("RABBITMQ_QUEUE", "ordonnance_jobs")

    @property
    def rabbitmq_url(self) -> str:
        return f"amqp://{self.RABBITMQ_USER}:{self.RABBITMQ_PASSWORD}@{self.RABBITMQ_HOST}:{self.RABBITMQ_PORT}/"

    # Ollama / AI Dispatcher endpoints
    AI_DISPATCHER_URL: str = os.getenv("AI_DISPATCHER_URL", "http://ai_dispatcher:5000")
    OLLAMA_NODE_A_URL: str = os.getenv("OLLAMA_NODE_A_URL", "http://llm_worker_1:11434")

    # CORS settings
    CORS_ORIGINS: list[str] = ["*"]

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )


settings = Settings()
