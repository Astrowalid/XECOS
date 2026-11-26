"""Headless Background Grader Worker (Milestone 3 Task 2.4).

Consumes ordonnance submission payloads from RabbitMQ queue `ordonnance_jobs`,
invokes Dev 3's unified Moroccan DMP RAG + Gemini history grader (`evaluate_ecos_submission`),
persists the resulting Scorecard JSON to Redis (`session:{session_id}:scorecard`),
and updates the session state to `ECOS_EVALUATED`.
"""

import asyncio
from datetime import datetime, timezone
import json
import logging
import os
import signal
from typing import Any, Callable
import aio_pika
import redis.asyncio as aioredis
from dotenv import load_dotenv

load_dotenv()

from services.llm_engine.rag.dmp_store import dmp_store
from services.llm_engine.rag.ecos_evaluator import evaluate_ecos_submission

logging.basicConfig(
    level=os.getenv("LOG_LEVEL", "INFO").upper(),
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger("xecos.rag_grader_worker")

REDIS_HOST = os.getenv("REDIS_HOST", "redis_state")
REDIS_PORT = int(os.getenv("REDIS_PORT", "6379"))
REDIS_DB = int(os.getenv("REDIS_DB", "0"))
REDIS_PASSWORD = os.getenv("REDIS_PASSWORD", None)

RABBITMQ_HOST = os.getenv("RABBITMQ_HOST", "task_queue")
RABBITMQ_PORT = int(os.getenv("RABBITMQ_PORT", "5672"))
RABBITMQ_USER = os.getenv("RABBITMQ_USER", "guest")
RABBITMQ_PASSWORD = os.getenv("RABBITMQ_PASSWORD", "guest")
RABBITMQ_QUEUE = os.getenv("RABBITMQ_QUEUE", "ordonnance_jobs")

MAX_RETRIES = int(os.getenv("GRADER_MAX_RETRIES", "3"))


def build_rabbitmq_url() -> str:
    return f"amqp://{RABBITMQ_USER}:{RABBITMQ_PASSWORD}@{RABBITMQ_HOST}:{RABBITMQ_PORT}/"


def ensure_dmp_index_ready() -> int:
    """Ensure the Moroccan DMP ChromaDB collection is populated before grading jobs."""
    current = dmp_store.count()
    if current == 0:
        logger.info("ChromaDB collection empty; building Moroccan DMP index...")
        current = dmp_store.build_index(force_rebuild=False)
    logger.info("Moroccan DMP store ready (%d monographs indexed).", current)
    return current


async def process_ordonnance_message(
    message: aio_pika.abc.AbstractIncomingMessage,
    redis_client: aioredis.Redis,
    channel: aio_pika.abc.AbstractChannel | None = None,
    queue_name: str = RABBITMQ_QUEUE,
    evaluator: Callable[[dict[str, Any]], dict[str, Any]] = evaluate_ecos_submission,
) -> dict[str, Any] | None:
    """Process a single AMQP message with ACK/NACK and bounded retry backoff."""
    headers = dict(message.headers or {})
    retry_count = int(headers.get("x-retry-count", 0))

    try:
        job_data = json.loads(message.body.decode("utf-8"))
        session_id = job_data.get("session_id")
        if not session_id:
            raise ValueError("Missing required 'session_id' in ordonnance job payload.")

        logger.info("Grading ECOS submission for session %s (attempt %d)...", session_id, retry_count + 1)
        scorecard = await asyncio.to_thread(evaluator, job_data)

        now_iso = datetime.now(timezone.utc).isoformat()
        await redis_client.set(
            f"session:{session_id}:scorecard",
            json.dumps(scorecard, ensure_ascii=False),
        )
        await redis_client.hset(
            f"session:{session_id}:profile",
            mapping={
                "status": "ECOS_EVALUATED",
                "evaluated_at": now_iso,
                "last_active": now_iso,
            },
        )

        await message.ack()
        logger.info(
            "Graded session %s -> %s/40 (%s). ACK sent.",
            session_id,
            scorecard.get("total_score"),
            scorecard.get("decision_finale"),
        )
        return scorecard

    except Exception as exc:
        logger.error("Failed to process ordonnance job (attempt %d): %s", retry_count + 1, exc)

        if retry_count < MAX_RETRIES and channel is not None and not channel.is_closed:
            backoff_seconds = min(2 ** retry_count, 10)
            logger.warning("Retrying job in %ds (retry %d/%d)...", backoff_seconds, retry_count + 1, MAX_RETRIES)
            await asyncio.sleep(backoff_seconds)
            new_headers = {**headers, "x-retry-count": retry_count + 1}
            retry_msg = aio_pika.Message(
                body=message.body,
                delivery_mode=aio_pika.DeliveryMode.PERSISTENT,
                content_type="application/json",
                headers=new_headers,
            )
            await channel.default_exchange.publish(retry_msg, routing_key=queue_name)
            await message.ack()
        else:
            await message.nack(requeue=False)
            logger.error("Exhausted retries (%d); message dead-lettered (NACK requeue=False).", MAX_RETRIES)
        return None


async def connect_with_backoff() -> aio_pika.abc.AbstractRobustConnection:
    """Connect to RabbitMQ using exponential retry backoff."""
    delay = 2
    while True:
        try:
            logger.info("Connecting to RabbitMQ at %s:%d...", RABBITMQ_HOST, RABBITMQ_PORT)
            return await aio_pika.connect_robust(build_rabbitmq_url(), timeout=5.0)
        except Exception as exc:
            logger.warning("RabbitMQ unavailable (%s); retrying in %ds...", exc, delay)
            await asyncio.sleep(delay)
            delay = min(delay * 2, 30)


async def run_worker() -> None:
    """Main worker loop consuming `ordonnance_jobs` until shutdown."""
    await asyncio.to_thread(ensure_dmp_index_ready)

    redis_client = aioredis.Redis(
        host=REDIS_HOST,
        port=REDIS_PORT,
        db=REDIS_DB,
        password=REDIS_PASSWORD,
        decode_responses=True,
    )
    await redis_client.ping()
    logger.info("Connected to Redis at %s:%d.", REDIS_HOST, REDIS_PORT)

    connection = await connect_with_backoff()
    channel = await connection.channel()
    await channel.set_qos(prefetch_count=1)
    queue = await channel.declare_queue(RABBITMQ_QUEUE, durable=True)
    logger.info("Listening for jobs on queue '%s'...", RABBITMQ_QUEUE)

    stop_event = asyncio.Event()
    loop = asyncio.get_running_loop()
    for sig in (signal.SIGINT, signal.SIGTERM):
        try:
            loop.add_signal_handler(sig, stop_event.set)
        except NotImplementedError:
            pass

    async with queue.iterator() as queue_iter:
        consume_task = asyncio.create_task(_consume_loop(queue_iter, redis_client, channel))
        stop_task = asyncio.create_task(stop_event.wait())
        done, pending = await asyncio.wait(
            [consume_task, stop_task],
            return_when=asyncio.FIRST_COMPLETED,
        )
        for task in pending:
            task.cancel()

    await channel.close()
    await connection.close()
    await redis_client.aclose()
    logger.info("rag_grader_worker shut down cleanly.")


async def _consume_loop(
    queue_iter: aio_pika.abc.AbstractQueueIterator,
    redis_client: aioredis.Redis,
    channel: aio_pika.abc.AbstractChannel,
) -> None:
    async for message in queue_iter:
        await process_ordonnance_message(
            message=message,
            redis_client=redis_client,
            channel=channel,
            queue_name=RABBITMQ_QUEUE,
        )


if __name__ == "__main__":
    asyncio.run(run_worker())
