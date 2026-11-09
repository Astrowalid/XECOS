# Milestone 2: The Distributed Core (Clustering, Messaging & Failover)

* **Sprint Window:** Week 2 (Nov 8 – Nov 14, 2026)
* **Target Git Tag:** `v0.2-m2`
* **Execution Strategy:** 100% Parallel Work (Zero Waiting). No developer is blocked by another.

---

## 1. Day 1 Git Onboarding & Branch Management

Every developer must branch off the updated `main` (which contains stable Milestone 1 `v0.1-m1`):

```bash
git checkout main
git pull origin main
```

### Create your Milestone 2 feature branch:

* **For Dev 1 (Interactive Ordonnance & Admin Telemetry Dashboard):**
  ```bash
  git checkout -b dev1/m2-scorecard-dashboard
  ```
* **For Dev 2 (Nginx Gateway, Dual FastAPI Replicas & RabbitMQ Messaging):**
  ```bash
  git checkout -b dev2/m2-nginx-rabbitmq-cluster
  ```
* **For Dev 3 (Multi-Worker Serving Fleet & Custom AI Dispatcher):**
  ```bash
  git checkout -b dev3/m2-ai-dispatcher
  ```

### Daily Commit & Push Rhythm:
```bash
git add .
git commit -m "feat(module): description of verified change"
git push -u origin <your-branch-name>
```

---

## 2. Milestone 2 Shared Contracts (The Agreement)

*All developers must strictly respect these schemas and protocols:*

### A. AI Dispatcher Contract (`http://ai_dispatcher:5000`)
The Dispatcher serves as the smart proxy between FastAPI and the worker pool.

1. **Inference Proxy Endpoint (`POST /api/v1/dispatch/chat`):**
   * **Payload (JSON):**
     ```json
     {
       "session_id": "test-session-123",
       "message": "Salam a Hajja Fatima, fin kayderrek?",
       "history": [
         {"role": "user", "content": "Salam a lala"},
         {"role": "assistant", "content": "Salam a waldi"}
       ],
       "system_prompt": "...",
       "dialect": "darija"
     }
     ```
   * **Response:** Continuous Server-Sent Events (SSE) token stream with `X-Handled-By: <worker_name>` header.

2. **Cluster Telemetry Endpoint (`GET /api/dispatcher/metrics`):**
   * **Response (JSON):**
     ```json
     {
       "dispatcher_status": "online",
       "algorithm": "least_connections",
       "active_connections_total": 4,
       "workers": [
         {
           "id": "llm_worker_1",
           "url": "http://llm_worker_1:8001",
           "provider": "groq",
           "model": "llama-3.3-70b-versatile",
           "status": "healthy",
           "active_streams": 2,
           "total_requests_served": 48,
           "latency_ms": 115.4
         },
         {
           "id": "llm_worker_2",
           "url": "http://llm_worker_2:8002",
           "provider": "groq",
           "model": "llama-3.3-70b-versatile",
           "status": "healthy",
           "active_streams": 2,
           "total_requests_served": 45,
           "latency_ms": 118.2
         },
         {
           "id": "llm_worker_backup",
           "url": "http://llm_worker_backup:8003",
           "provider": "cloud_emergency",
           "model": "gemini-2.0-flash",
           "status": "standby",
           "active_streams": 0,
           "total_requests_served": 0,
           "latency_ms": 0.0
         }
       ],
       "failovers_triggered": 0
     }
     ```

### B. Ordonnance Submission & RabbitMQ Job Contract
* **FastAPI Submission Endpoint:** `POST /api/v1/cases/{session_id}/ordonnance`
* **Request Payload (JSON):**
  ```json
  {
    "session_id": "test-session-123",
    "working_diagnosis": "Poussée hypertensive sur rupture thérapeutique",
    "prescriptions": [
      {
        "molecule": "Amlodipine",
        "dosage": "5 mg",
        "frequency": "1 comprimé par jour",
        "duration": "1 mois"
      }
    ],
    "lifestyle_advice": "Régime hyposodé strict, arrêt tabac, repos",
    "student_id": "student-walid-01"
  }
  ```
* **RabbitMQ Message Queue:** `ordonnance_jobs` (Durable AMQP queue on `task_queue:5672`).
* **Immediate API Response:** `{"status": "PENDING_EVALUATION", "session_id": "test-session-123"}` (202 Accepted, non-blocking).

### C. Nginx Reverse Proxy Routing Contract (`nginx_gateway:80`)
* **`/api/`** $\to$ Round-robin load-balanced across `web_api_1:8000` and `web_api_2:8000`.
* **`/`** $\to$ Static or reverse-proxied Next.js frontend on port 3000.
* Includes headers: `proxy_buffering off;` and `proxy_cache off;` to ensure zero lag on SSE token streams.

---

## 3. 3-Person Parallel Tasks Breakdown

### 👩‍💻 Dev 1: Interactive Ordonnance Pad & Admin Telemetry Dashboard
* **Working Directory:** `services/frontend/`
* **Tasks:**
  - [ ] **Task 1.1 (Ordonnance Pad):** Build the interactive clinical prescription pad allowing students to add molecules, dosages, frequencies, and working diagnoses.
  - [ ] **Task 1.2 (Submission Handler):** Wire submission button to `POST /api/v1/cases/{session_id}/ordonnance`, displaying an asynchronous "Evaluation en cours..." spinner.
  - [ ] **Task 1.3 (Scorecard Radar View):** Build structured ECOS score modal displaying simulated history-taking (/20) and pharmacological rubric (/20).
  - [ ] **Task 1.4 (Admin Telemetry Dashboard):** Create page `/admin` displaying live worker node status badges (Worker 1, 2, Backup), active stream counts, latency, and a table of active students.
* **Definition of Done (Individual Test):**
  ```bash
  cd services/frontend && npm run dev
  # Open http://localhost:3000/admin -> verify live worker cards and student telemetry render cleanly.
  ```

---

### 👨‍💻 Dev 2: Nginx Gateway, Dual FastAPI Replicas & RabbitMQ Messaging
* **Working Directory:** `services/web_api/`, `services/nginx/`, `docker-compose.yml`
* **Tasks:**
  - [ ] **Task 2.1 (Nginx Gateway):** Configure `services/nginx/nginx.conf` upstream balancing between `web_api_1:8000` and `web_api_2:8000`.
  - [ ] **Task 2.2 (RabbitMQ Broker):** Add `task_queue:5672` (image: `rabbitmq:3-management-alpine`) with management UI on port `15672`.
  - [ ] **Task 2.3 (Async Job Publisher):** Implement route `POST /api/v1/cases/{session_id}/ordonnance` pushing submission payload into `ordonnance_jobs` queue via `aio_pika`.
  - [ ] **Task 2.4 (FastAPI Replicas):** Scale FastAPI to two stateless container instances (`web_api_1`, `web_api_2`) in `docker-compose.yml`.
* **Definition of Done (Individual Test):**
  ```bash
  docker compose up -d nginx_gateway task_queue web_api_1 web_api_2
  curl -X POST http://localhost/api/v1/cases/test-1/ordonnance -H "Content-Type: application/json" -d '{"session_id":"test-1","working_diagnosis":"HTA","prescriptions":[]}'
  # Verify job in RabbitMQ queue:
  docker exec -it task_queue rabbitmqctl list_queues
  ```

---

### 👨‍💻 Dev 3: Multi-Worker Serving Cluster & Custom AI Dispatcher
* **Working Directory:** `services/ai_dispatcher/`, `services/llm_engine/`
* **Tasks:**
  - [ ] **Task 3.1 (Worker Container Proxy):** Create lightweight Python FastAPI worker container image (`services/llm_engine/worker.py`) running on port `8001/8002` wrapping Groq / Cloud endpoints with API Key Sharding.
  - [ ] **Task 3.2 (Custom AI Dispatcher):** Build `services/ai_dispatcher/dispatcher.py` (FastAPI / `asyncio`) implementing:
    - Active health checking: pings worker `/health` endpoints every 5 seconds.
    - Least-connections load balancing: routes incoming `/api/v1/dispatch/chat` requests to the worker with the fewest active streams.
    - Transparent failover: automatically bypasses unhealthy or rate-limited workers.
  - [ ] **Task 3.3 (Telemetry Endpoint):** Implement `GET /api/dispatcher/metrics` exposing real-time worker latency, active connection counts, and failover statistics.
  - [ ] **Task 3.4 (Emergency Cloud Reserve):** Configure `llm_worker_backup` (Google Gemini / OpenRouter / Local GPU) that activates only when primary workers fail.
* **Definition of Done (Individual Test):**
  ```bash
  python tests/test_dispatcher_failover.py
  # Dispatches 10 concurrent streams -> verifies balanced load across workers -> simulates node failure -> confirms 100% failover with 0 dropped tokens.
  ```

---

## 4. Day 6: The Handshake & Strict Merge Sequence

Once all 3 developers pass their individual local tests, merge feature branches into `main` in this strict architectural order:

1. **Dev 2 Merges First:** Infrastructure, Nginx gateway, and RabbitMQ broker (`dev2/m2-nginx-rabbitmq-cluster` $\to$ `main`).
2. **Dev 3 Merges Second:** AI Dispatcher and multi-worker serving cluster (`dev3/m2-ai-dispatcher` $\to$ `main`).
3. **Dev 1 Merges Third:** Frontend ordonnance pad, scorecard view, and Admin Telemetry Dashboard (`dev1/m2-scorecard-dashboard` $\to$ `main`).

---

## 5. Milestone 2 Global Gate Verification Tests (At the End of Sprint)

The entire engineering team runs this 5-stage verification suite together on `main`:

### Clean Build & Launch:
```powershell
git checkout main
git pull origin main
docker compose down -v
docker compose up --build -d
```

### Verification 1: Nginx Ingress Round-Robin Balancing (Dev 2 Focus)
```powershell
for ($i=1; $i -le 6; $i++) { curl.exe -s http://localhost/health }
```
* **Criteria:** Requests alternate sequentially between `web_api_1` and `web_api_2` in container logs.

### Verification 2: Asynchronous Ordonnance Job Queueing (Dev 2 Focus)
```powershell
curl.exe -X POST http://localhost/api/v1/cases/gate-test-01/ordonnance `
  -H "Content-Type: application/json" `
  -d '{\"session_id\":\"gate-test-01\",\"working_diagnosis\":\"Poussée hypertensive\",\"prescriptions\":[{\"molecule\":\"Amlodipine\",\"dosage\":\"5mg\"}]}'
```
* **Criteria:** Returns HTTP 202 `{"status":"PENDING_EVALUATION"}` in $< 50$ms (non-blocking). Job is confirmed waiting in RabbitMQ queue `ordonnance_jobs`.

### Verification 3: AI Dispatcher Least-Connections Balancing (Dev 3 Focus)
```powershell
curl.exe http://localhost:5000/api/dispatcher/metrics
```
* **Criteria:** Returns HTTP 200 with all worker nodes reported as `healthy`, active stream count tracked, and latency $< 200$ms.

### Verification 4: The Live Chaos Failover Gate Test (Dev 3 Focus)
While an active consultation is streaming tokens:
```powershell
# Kill primary worker container
docker stop llm_worker_1
```
* **Criteria:**
  - Token stream does NOT crash or disconnect.
  - Dispatcher logs: `[FAILOVER] Worker llm_worker_1 unresponsive. Diverting traffic to llm_worker_2.`
  - Next.js chat receives 100% of tokens without student interruption.

### Verification 5: Full End-to-End Clinical Consultation & Telemetry (Dev 1 Focus)
1. Open **`http://localhost:3000`**.
2. Conduct consultation with Hajja Fatima in authentic Moroccan Darija or French.
3. Open **`http://localhost:3000/admin`** in a second window:
   - Observe worker status badges, active connection counts incrementing live during speech, and student phase set to `INTERROGATION`.
4. Click **[ Rédiger l'Ordonnance ➔ ]**, submit prescription:
   - Student phase changes to `ORDONNANCE_SUBMISSION`.
   - "Évaluation ECOS en cours..." spinner displays.

---

## 6. Milestone 2 Release Tagging

Once all 5 gate criteria pass:

```powershell
git checkout main
git pull origin main
git tag -a v0.2-m2 -m "Milestone 2: The Distributed Core Complete (Clustering, Messaging, Failover)"
git push origin --tags
```
