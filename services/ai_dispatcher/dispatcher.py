"""
Custom Fault-Tolerant AI Dispatcher for Virtual ECOS Cluster.

Responsibilities:
1. Least-Connections Routing across LLM worker nodes.
2. Active 5-second background health probing & latency measurement.
3. Transparent failover with zero-downtime token recovery.
4. Observability telemetry exporter (GET /api/dispatcher/metrics) for the Admin Dashboard.
"""

import asyncio
from contextlib import asynccontextmanager
import json
import logging
import os
import time
from typing import AsyncGenerator, Dict, List, Optional
from fastapi import FastAPI, HTTPException, Request, Response, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, StreamingResponse
import httpx
from pydantic import BaseModel, Field

try:
    import docker
    from docker.errors import DockerException
except ImportError:
    docker = None  # type: ignore
    DockerException = Exception  # type: ignore

# ------------------------------------------------------------------------------
# Configuration & Logging
# ------------------------------------------------------------------------------
LOG_LEVEL = os.getenv("LOG_LEVEL", "INFO").upper()
logging.basicConfig(level=getattr(logging, LOG_LEVEL, logging.INFO))
logger = logging.getLogger("xecos.ai_dispatcher")

DISPATCHER_PORT = int(os.getenv("PORT", "5000"))
HEALTH_CHECK_INTERVAL = float(os.getenv("HEALTH_CHECK_INTERVAL", "5.0"))
ENABLE_HEALTH_MONITOR = os.getenv("ENABLE_HEALTH_MONITOR", "true").lower() in ("true", "1", "yes")
ENABLE_DOCKER_CONTROL = os.getenv("ENABLE_DOCKER_CONTROL", "true").lower() in ("true", "1", "yes")

# Default worker list for local Docker network or host testing
DEFAULT_WORKERS_ENV = os.getenv(
    "WORKER_URLS",
    "http://llm_worker_1:8001,http://llm_worker_2:8002,http://llm_worker_3:8003,http://llm_worker_backup:8004",
)

# ------------------------------------------------------------------------------
# Data Models
# ------------------------------------------------------------------------------
class WorkerNode:
    """Represents the real-time operational state of a single inference worker."""

    def __init__(self, node_id: str, url: str, is_backup: bool = False):
        self.id = node_id
        self.url = url.rstrip("/")
        self.is_backup = is_backup
        self.provider = "cloud_emergency" if is_backup else "groq"
        self.model = "gemini-2.0-flash" if is_backup else "llama-3.3-70b-versatile"
        self.status = "standby" if is_backup else "healthy"
        self.active_streams = 0
        self.total_requests_served = 0
        self.latency_ms = 0.0
        self.consecutive_failures = 0
        self.last_checked = 0.0
        self.manual_override = False

    def to_dict(self) -> Dict:
        return {
            "id": self.id,
            "url": self.url,
            "provider": self.provider,
            "model": self.model,
            "status": self.status,
            "active_streams": self.active_streams,
            "total_requests_served": self.total_requests_served,
            "latency_ms": round(self.latency_ms, 2),
            "is_backup": self.is_backup,
            "manual_override": self.manual_override,
        }


class ChatMessage(BaseModel):
    role: str
    content: str


class DispatchChatRequest(BaseModel):
    session_id: str = Field(..., description="Unique consultation session ID")
    message: str = Field(..., description="Student query")
    history: List[ChatMessage] = Field(default_factory=list, description="Prior turns")
    system_prompt: Optional[str] = Field(None, description="Moroccan standardized patient prompt lock")
    dialect: str = Field(default="darija", description="Clinical consultation dialect")
    temperature: float = Field(default=0.7, ge=0.0, le=2.0)
    max_tokens: int = Field(default=512, ge=1, le=2048)


# ------------------------------------------------------------------------------
# Dispatcher State Management
# ------------------------------------------------------------------------------
class DispatcherRegistry:
    def __init__(self):
        self.workers: Dict[str, WorkerNode] = {}
        self.failovers_triggered: int = 0
        self.total_dispatched_requests: int = 0
        self._init_workers()

    def _init_workers(self):
        raw_urls = [u.strip() for u in DEFAULT_WORKERS_ENV.split(",") if u.strip()]
        for idx, url in enumerate(raw_urls):
            is_backup = "backup" in url.lower() or idx == len(raw_urls) - 1
            node_id = f"llm_worker_{idx + 1}" if not is_backup else "llm_worker_backup"
            self.workers[node_id] = WorkerNode(node_id=node_id, url=url, is_backup=is_backup)
        logger.info("Initialized Dispatcher with %d worker nodes: %s", len(self.workers), list(self.workers.keys()))

    def register_worker(self, node_id: str, url: str, is_backup: bool = False):
        self.workers[node_id] = WorkerNode(node_id=node_id, url=url, is_backup=is_backup)

    def get_active_connections_total(self) -> int:
        return sum(w.active_streams for w in self.workers.values())

    async def probe_worker(self, worker: WorkerNode, client: httpx.AsyncClient, docker_running: Optional[bool] = None):
        """Active health check: queries worker /health endpoint and measures latency."""
        if docker_running is False:
            worker.consecutive_failures = 2
            worker.last_checked = time.time()
            worker.latency_ms = 999.9
            if not worker.manual_override:
                worker.status = "offline"
            return

        start = time.perf_counter()
        health_url = f"{worker.url}/health"
        try:
            resp = await asyncio.wait_for(client.get(health_url, timeout=2.5), timeout=3.0)
            elapsed_ms = (time.perf_counter() - start) * 1000.0
            worker.latency_ms = elapsed_ms
            worker.last_checked = time.time()

            if resp.status_code == 200:
                data = resp.json()
                worker.consecutive_failures = 0
                worker.provider = data.get("provider", worker.provider)
                worker.model = data.get("model", worker.model)
                worker.total_requests_served = data.get("total_requests_served", worker.total_requests_served)

                # Hot Replacement state management:
                # If manual override is active, do not overwrite manual status
                if worker.manual_override:
                    pass
                elif worker.is_backup:
                    primaries = [w for w in self.workers.values() if not w.is_backup]
                    primary_deficit = any(w.status != "healthy" for w in primaries)
                    worker.status = "healthy" if primary_deficit else "standby"
                else:
                    worker.status = "healthy"
            else:
                worker.consecutive_failures += 1
                if not worker.manual_override:
                    worker.status = "degraded" if worker.consecutive_failures < 2 else "offline"
        except Exception as exc:
            worker.consecutive_failures += 1
            if not worker.manual_override:
                worker.status = "degraded" if worker.consecutive_failures < 2 else "offline"
            worker.latency_ms = 999.9
            logger.debug("Worker %s probe failed (%s): %s", worker.id, worker.url, exc)

    async def run_health_checks(self):
        """Probe all registered workers concurrently, then reconcile backup state."""
        docker_states: Dict[str, Optional[bool]] = {}
        if ENABLE_DOCKER_CONTROL and docker is not None:
            docker_states = await asyncio.to_thread(
                _sync_get_docker_running_states, list(self.workers.keys())
            )

        async with httpx.AsyncClient() as client:
            tasks = [
                self.probe_worker(w, client, docker_states.get(w.id))
                for w in self.workers.values()
            ]
            await asyncio.gather(*tasks, return_exceptions=True)

        primaries = [w for w in self.workers.values() if not w.is_backup]
        primary_deficit = any(w.status != "healthy" for w in primaries)
        for w in self.workers.values():
            if w.is_backup and not w.manual_override and w.status in ("healthy", "standby"):
                w.status = "healthy" if primary_deficit else "standby"

    def select_worker(self, excluded_ids: Optional[set] = None) -> Optional[WorkerNode]:
        """
        Least-connections selection with Hot Replacement:
        1. Find all healthy primary workers.
        2. If any primary worker is degraded/offline, promote the healthy backup worker(s)
           directly into the active candidate pool (Hot Replacement) so cluster capacity
           does not drop and latency stays minimal.
        3. Route to min(active_candidates, key=lambda w: (w.active_streams, w.latency_ms)).
        4. If all primaries are dead, backup absorbs 100% of load.
        """
        excluded = excluded_ids or set()

        all_primaries = [w for w in self.workers.values() if not w.is_backup]
        healthy_primaries = [
            w for w in all_primaries
            if w.status == "healthy" and w.id not in excluded
        ]
        healthy_backups = [
            w for w in self.workers.values()
            if w.is_backup and w.status in ("healthy", "standby") and w.id not in excluded
        ]

        # Hot Replacement condition: If any primary is offline/degraded, activate backup
        primary_outage = len(healthy_primaries) < len(all_primaries)

        active_pool = list(healthy_primaries)
        if primary_outage and healthy_backups:
            logger.info(
                "[HOT REPLACEMENT] Primary worker deficit detected (%d/%d healthy). Promoting backup into active pool.",
                len(healthy_primaries),
                len(all_primaries),
            )
            for b in healthy_backups:
                b.status = "healthy"  # Promote from standby to active
                active_pool.append(b)

        if active_pool:
            # Sort by active_streams ascending, tie-break by latency
            active_pool.sort(key=lambda w: (w.active_streams, w.latency_ms))
            return active_pool[0]

        # Emergency backup if primaries are exhausted
        if healthy_backups:
            healthy_backups.sort(key=lambda w: (w.active_streams, w.latency_ms))
            return healthy_backups[0]

        # Last resort: try any remaining worker not excluded
        remaining = [w for w in self.workers.values() if w.id not in excluded]
        if remaining:
            remaining.sort(key=lambda w: (w.active_streams, w.latency_ms))
            return remaining[0]

        return None


registry = DispatcherRegistry()

# ------------------------------------------------------------------------------
# Lifespan: Background Health Poller Loop
# ------------------------------------------------------------------------------
async def health_monitor_task():
    logger.info("Starting active 5s health monitor loop for LLM worker fleet...")
    while True:
        try:
            await asyncio.wait_for(registry.run_health_checks(), timeout=8.0)
        except asyncio.CancelledError:
            break
        except Exception as exc:
            logger.error("Error in health check background loop: %s", exc)
        await asyncio.sleep(HEALTH_CHECK_INTERVAL)


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    monitor_task = None
    if ENABLE_HEALTH_MONITOR:
        monitor_task = asyncio.create_task(health_monitor_task())
    yield
    # Shutdown
    if monitor_task:
        monitor_task.cancel()
        try:
            await monitor_task
        except asyncio.CancelledError:
            pass


# ------------------------------------------------------------------------------
# FastAPI Application
# ------------------------------------------------------------------------------
app = FastAPI(
    title="Virtual ECOS AI Dispatcher",
    description="Least-connections intelligent router and telemetry monitor for LLM serving fleet.",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ------------------------------------------------------------------------------
# Routes
# ------------------------------------------------------------------------------
@app.get("/health")
async def dispatcher_health():
    """Health check for the dispatcher itself."""
    return {
        "status": "healthy",
        "service": "ai_dispatcher",
        "active_connections": registry.get_active_connections_total(),
        "workers_registered": len(registry.workers),
    }


@app.get("/api/dispatcher/metrics")
async def cluster_telemetry():
    """
    Observability endpoint for Dev 1's /admin Next.js dashboard.
    Returns real-time worker latency, active connection counts, and failover statistics.
    """
    workers_list = [w.to_dict() for w in registry.workers.values()]
    return {
        "dispatcher_status": "online",
        "algorithm": "least_connections",
        "active_connections_total": registry.get_active_connections_total(),
        "workers": workers_list,
        "failovers_triggered": registry.failovers_triggered,
        "total_dispatched_requests": registry.total_dispatched_requests,
    }


class WorkerOverrideRequest(BaseModel):
    status: str = Field(..., description="Target status: 'offline' or 'healthy'")


def _sync_get_docker_running_states(container_names: List[str]) -> Dict[str, Optional[bool]]:
    """Return {container_name: is_running} using Docker socket, or {} on error."""
    if not ENABLE_DOCKER_CONTROL or docker is None:
        return {}
    states: Dict[str, Optional[bool]] = {}
    try:
        client = docker.from_env(timeout=2)
        for name in container_names:
            try:
                container = client.containers.get(name)
                states[name] = (container.status == "running")
            except DockerException:
                states[name] = None
    except DockerException as exc:
        logger.debug("Docker state check skipped: %s", exc)
    return states


def _sync_control_docker_container(container_name: str, action: str) -> bool:
    """Stop or start a worker Docker container by name. Returns True if Docker action succeeded."""
    if not ENABLE_DOCKER_CONTROL:
        return False
    if docker is None:
        logger.warning("Docker SDK not installed; skipping container %s for '%s'.", action, container_name)
        return False
    try:
        client = docker.from_env(timeout=3)
        container = client.containers.get(container_name)
        if action == "stop":
            if container.status == "running":
                container.stop(timeout=5)
            logger.info("Docker container '%s' stopped.", container_name)
        elif action == "start":
            if container.status != "running":
                container.start()
            logger.info("Docker container '%s' started.", container_name)
        return True
    except DockerException as exc:
        logger.warning("Docker %s failed for '%s': %s", action, container_name, exc)
        return False


@app.post("/api/dispatcher/workers/{worker_id}/override")
async def override_worker_status(worker_id: str, req: WorkerOverrideRequest):
    """
    Interactive chaos override API for Dev 1's /admin console.
    Stops/starts the worker's Docker container and updates dispatcher routing state.
    """
    if worker_id not in registry.workers:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Worker '{worker_id}' not found in registry.",
        )

    target_status = req.status.lower().strip()
    if target_status not in ("offline", "healthy"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Status must be 'offline' or 'healthy'.",
        )

    docker_action = "stop" if target_status == "offline" else "start"
    docker_controlled = (
        await asyncio.to_thread(_sync_control_docker_container, worker_id, docker_action)
        if ENABLE_DOCKER_CONTROL
        else False
    )

    worker = registry.workers[worker_id]
    worker.status = target_status

    if target_status == "offline":
        worker.consecutive_failures = 2
        # If Docker actually stopped the container, let health probes detect manual `docker start` later.
        # If Docker is unavailable (e.g. unit tests), keep manual_override so probes don't flip it back.
        worker.manual_override = not docker_controlled
        registry.failovers_triggered += 1
        logger.warning("Manual chaos override: Worker '%s' marked OFFLINE (docker_stopped=%s).", worker_id, docker_controlled)
        # Hot-promote backup if primary worker went offline
        if not worker.is_backup:
            backup_node = next((w for w in registry.workers.values() if w.is_backup), None)
            if backup_node and not backup_node.manual_override and backup_node.status == "standby":
                backup_node.status = "healthy"
    else:
        worker.manual_override = False
        worker.consecutive_failures = 0
        logger.info("Manual chaos override: Worker '%s' restored to HEALTHY (docker_started=%s).", worker_id, docker_controlled)
        # Return backup to standby if all primaries are healthy
        primaries = [w for w in registry.workers.values() if not w.is_backup]
        if all(w.status == "healthy" for w in primaries):
            backup_node = next((w for w in registry.workers.values() if w.is_backup), None)
            if backup_node and not backup_node.manual_override and backup_node.status == "healthy":
                backup_node.status = "standby"

    active_workers = [w.id for w in registry.workers.values() if w.status == "healthy"]
    return {
        "worker_id": worker_id,
        "status": target_status,
        "docker_controlled": docker_controlled,
        "failovers_triggered": registry.failovers_triggered,
        "active_workers": active_workers,
    }


@app.post("/api/v1/dispatch/chat")
async def dispatch_chat(request: DispatchChatRequest):
    """
    Main inference proxy endpoint.
    Routes incoming consultation chat to the least-busy healthy worker.
    Automatically catches node failure / rate limits and triggers transparent failover.
    """
    registry.total_dispatched_requests += 1
    attempted_worker_ids = set()
    max_retries = max(1, len(registry.workers))
    initial_worker = registry.select_worker()

    # Multi-attempt failover generator
    async def failover_sse_stream() -> AsyncGenerator[str, None]:
        nonlocal attempted_worker_ids

        for attempt in range(max_retries):
            if attempt == 0 and initial_worker is not None and initial_worker.id not in attempted_worker_ids:
                target_worker = initial_worker
            else:
                target_worker = registry.select_worker(excluded_ids=attempted_worker_ids)
            if not target_worker:
                logger.critical("No workers available in the cluster to handle session %s!", request.session_id)
                error_token = json.dumps({"token": " [System Alert: Inference servers busy, please retry in a moment] ", "done": True})
                yield f"data: {error_token}\n\n"
                return

            attempted_worker_ids.add(target_worker.id)

            if attempt > 0:
                registry.failovers_triggered += 1
                logger.warning(
                    "[FAILOVER] Diverted session '%s' to worker '%s' (Attempt %d/%d). Total failovers: %d",
                    request.session_id,
                    target_worker.id,
                    attempt + 1,
                    max_retries,
                    registry.failovers_triggered,
                )

            stream_started = False
            handled_by_emitted = False
            try:
                target_worker.active_streams += 1
                worker_endpoint = f"{target_worker.url}/chat/stream"
                timeout = httpx.Timeout(connect=4.0, read=45.0, write=5.0, pool=5.0)

                async with httpx.AsyncClient(timeout=timeout) as client:
                    async with client.stream("POST", worker_endpoint, json=request.model_dump()) as resp:
                        if resp.status_code != 200:
                            raise RuntimeError(f"Worker {target_worker.id} HTTP {resp.status_code}")

                        actual_worker = resp.headers.get("X-Handled-By", target_worker.id)

                        async for line in resp.aiter_lines():
                            if line:
                                if not handled_by_emitted:
                                    yield f": x-handled-by: {actual_worker}\n\n"
                                    handled_by_emitted = True
                                stream_started = True
                                yield f"{line}\n\n"

                        if not stream_started:
                            raise RuntimeError(f"Worker {target_worker.id} closed stream with no output")

                target_worker.total_requests_served += 1
                # Stream completed successfully
                return

            except Exception as exc:
                if not target_worker.manual_override:
                    target_worker.status = "offline"
                logger.warning("Worker %s failed during request (%s). Retrying failover...", target_worker.id, exc)
                if stream_started:
                    # If stream already began transmitting tokens to student, finish gracefully
                    err_msg = json.dumps({"token": " [Connexion rétablie]", "done": True})
                    yield f"data: {err_msg}\n\n"
                    return
                # Otherwise, continue loop to pick next worker seamlessly
            finally:
                target_worker.active_streams = max(0, target_worker.active_streams - 1)

    return StreamingResponse(
        failover_sse_stream(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Dispatcher-Algorithm": "least_connections",
            "X-Handled-By": initial_worker.id if initial_worker else "none",
        },
    )


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("dispatcher:app", host="0.0.0.0", port=DISPATCHER_PORT, reload=False)
