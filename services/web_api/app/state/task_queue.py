import json
import logging
from typing import Optional
import aio_pika
from app.core.config import settings

logger = logging.getLogger("xecos.task_queue")


class TaskQueueManager:
    """Async RabbitMQ client managing AMQP connections, durable queues, and non-blocking job publishing."""

    def __init__(self):
        self._connection: Optional[aio_pika.abc.AbstractRobustConnection] = None
        self._channel: Optional[aio_pika.abc.AbstractChannel] = None
        self._queue: Optional[aio_pika.abc.AbstractQueue] = None

    async def connect(self) -> None:
        """Establish robust connection and declare durable job queue."""
        logger.info("Connecting to RabbitMQ at %s:%d...", settings.RABBITMQ_HOST, settings.RABBITMQ_PORT)
        try:
            self._connection = await aio_pika.connect_robust(
                settings.rabbitmq_url,
                timeout=5.0,
            )
            self._channel = await self._connection.channel()
            # Declare durable queue for ordonnance jobs
            self._queue = await self._channel.declare_queue(
                settings.RABBITMQ_QUEUE,
                durable=True,
            )
            logger.info("RabbitMQ connected successfully. Queue declared: %s", settings.RABBITMQ_QUEUE)
        except Exception as exc:
            logger.warning("Could not establish immediate RabbitMQ connection: %s", exc)
            self._connection = None
            self._channel = None
            self._queue = None

    async def disconnect(self) -> None:
        """Gracefully close channel and connection."""
        if self._channel and not self._channel.is_closed:
            await self._channel.close()
        if self._connection and not self._connection.is_closed:
            await self._connection.close()
        logger.info("RabbitMQ connection closed.")

    async def ping(self) -> bool:
        """Check if broker connection is active and healthy."""
        if not self._connection or self._connection.is_closed:
            try:
                await self.connect()
            except Exception:
                return False
        return self._connection is not None and not self._connection.is_closed

    async def publish_job(self, queue_name: str, payload: dict) -> None:
        """Publish durable JSON job message into specified RabbitMQ queue."""
        if not self._connection or self._connection.is_closed or not self._channel or self._channel.is_closed:
            await self.connect()

        if not self._channel:
            raise RuntimeError("RabbitMQ channel unavailable. Cannot publish job.")

        message_body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        message = aio_pika.Message(
            body=message_body,
            delivery_mode=aio_pika.DeliveryMode.PERSISTENT,
            content_type="application/json",
        )

        await self._channel.default_exchange.publish(
            message,
            routing_key=queue_name,
        )
        logger.info("Published job to queue [%s] for session %s", queue_name, payload.get("session_id"))


task_queue_manager = TaskQueueManager()
