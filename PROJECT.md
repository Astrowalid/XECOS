# Virtual ECOS — Multilingual Distributed Clinical Platform

## 1. Project Overview & Context

**Virtual ECOS** is a modern distributed simulation platform designed for Moroccan medical students preparing for their **ECOS (Examen Clinique Objectif Structuré)** clinical examinations.

The platform provides a realistic, high-availability environment where medical students can:
1. **Initialize Standardized Patient Profiles:** Configure clinical vitals, chief complaints, and hidden pathologies.
2. **Conduct Live Clinical Consultations (*l'anamnèse*):** Engage in real-time dialogue with an AI patient speaking authentic Moroccan languages (**Moroccan Darija, Tashlhit / Amazigh, French, or English**) without artificial dialect collapse.
3. **Submit Clinical Prescriptions (*l'ordonnance*):** Provide working diagnoses, molecule prescriptions with dosages and durations, and lifestyle recommendations.
4. **Receive Objective ECOS Scorecards (*grille d'évaluation*):** An asynchronous evaluation engine checks history-taking completeness and verifies prescriptions against the official **Moroccan National Formulary (DMP - Direction du Médicament et de la Pharmacie)** for contraindications and dosage accuracy.

---

## 2. Multi-Axis Distributed Systems Architecture

This project deliberately combines three core axes from the Distributed Systems curriculum:

* **Track 1: Microservices & Event Architecture (Category A)**
  * Edge ingress via Nginx reverse proxy.
  * Horizontally scalable, 100% stateless FastAPI application replicas.
  * Distributed in-memory session persistence via Redis 7.
  * Asynchronous, decoupled background job processing via RabbitMQ 3.
* **Track 2: LLM Integration & Asynchronous RAG (Category B)**
  * Strict session state machine orchestrating clinical dialogue turns.
  * Headless asynchronous evaluation worker checking pharmacology rules against a local Moroccan DMP vector database (ChromaDB / FAISS + Sentence-Transformers).
* **Track 3: Distributed Inference Serving & Fault Tolerance (Category C)**
  * Multi-worker inference cluster with API Key Sharding (high-throughput cloud Groq `llama-3.3-70b-versatile` nodes + local/cloud backup reserve).
  * Custom Python load-balancing **AI Dispatcher** implementing a least-connections algorithm.
  * Active health checking with automated node failover (zero student downtime if a node fails).
  * Real-time cluster telemetry & observability dashboard (`/admin`) for exam monitors.

---

## 3. Architecture Topology & Network Contracts

```
[ Medical Student Browser ] ───────────► [ Admin Telemetry Dashboard (:3000/admin) ]
       │ (HTTP / WebSockets / SSE)                        ▲
       ▼                                                  │ Live Cluster Metrics
[ Ingress: Nginx Reverse Proxy (:80) ]                    │ (/api/dispatcher/metrics)
       │                                                  │
       ├───────────────────────────────────────┐          │
       ▼                                       ▼          │
[ web_api_1: FastAPI (:8000) ]     [ web_api_2: FastAPI (:8000) ]
       │                                       │
       ├───────────────────────┬───────────────┤
       │ (State: Read/Write)   │ (Async Queue) │ (Inference Proxy)
       ▼                       ▼               ▼
[ redis_state (:6379) ] [ task_queue (:5672) ] [ ai_dispatcher (:5000) ]
- Active patient profiles  (RabbitMQ)          - Least-connections balancer
- Dialogue turn history                        - Active 5s health checks & failover
- Real-time session locks                      - Exposes /api/dispatcher/metrics
                               │               │
                               ▼               ├───────────────┬───────────────┬───────────────┐
                      [ rag_grader_worker ]    ▼               ▼               ▼               ▼
                      - Consumes ordonnance  [ llm_worker_1 ] [ llm_worker_2 ] [ llm_worker_3 ] [ llm_backup ]
                      - Queries Moroccan DMP  (:8001 - Groq A) (:8002 - Groq B) (:8003 - Groq C) (:8004 - Backup)
                      - Generates Scorecard  - API Key Shard  - API Key Shard  - API Key Shard - Emergency
```

### Pinned Container Hostnames & Internal Ports
All developers, configs, and `agy` coding agents must strictly respect these DNS names:

| Service Name | Internal Port | Protocol | Responsibility |
| :--- | :--- | :--- | :--- |
| `nginx_gateway` | `80` (mapped to host `80`) | HTTP | Ingress reverse proxy & SSL termination |
| `web_api_1`, `web_api_2` | `8000` | HTTP / SSE | Stateless FastAPI application replicas |
| `redis_state` | `6379` | RESP | Centralized in-memory session store & cache |
| `task_queue` | `5672` (dashboard: `15672`)| AMQP | RabbitMQ message broker for async evaluation |
| `ai_dispatcher` | `5000` | HTTP | Custom least-connections LLM router & telemetry monitor |
| `llm_worker_1` | `8001` | HTTP | Inference Worker Node A (Groq API Key Shard 1 — Llama-3.3-70B) |
| `llm_worker_2` | `8002` | HTTP | Inference Worker Node B (Groq API Key Shard 2 — Llama-3.3-70B) |
| `llm_worker_3` | `8003` | HTTP | Inference Worker Node C (Groq API Key Shard 3 — Llama-3.3-70B) |
| `llm_worker_backup` | `8004` / `11434` | HTTP | Emergency Reserve (Cloud / Local Ollama GTX GPU) |
| `rag_grader_worker` | Headless | Python | Asynchronous consumer for DMP RAG grading |

---

## 4. 3-Person Team Division of Labor

To prevent merge conflicts and ensure clear academic ownership matching our AI & Distributed Systems Master program:

| Member | Focus Area | Core Responsibilities & Modules |
| :--- | :--- | :--- |
| **Dev 1** | **Full-Stack Clinical Experience & Conversational AI** | • Next.js 14 client UI (vitals monitor, streaming consultation chat, interactive ordonnance pad, scorecard radar view).<br>• Real-Time Admin Cluster Telemetry & Observability Dashboard (`/admin`).<br>• Backend FastAPI Clinical Case Router (`/patients`, `/cases`) and token streaming proxy.<br>• Cultural prompt engineering & system prompt locks (Moroccan Darija, Tashlhit, French) with progressive symptom disclosure rules. |
| **Dev 2** | **Distributed Infrastructure, State & Messaging** | • Multi-container Docker Compose networking & environment configurations.<br>• Nginx reverse proxy load-balancing across stateless FastAPI replicas.<br>• Centralized Redis session state architecture (`session:{id}:profile`, `session:{id}:history`).<br>• RabbitMQ AMQP message broker setup, queue definitions, and Celery/Pika worker plumbing.<br>• Chaos/failover validation scripts and Locust/k6 load benchmark suites. |
| **Dev 3** | **Distributed AI Serving & Moroccan DMP RAG** | • Multi-worker inference cluster with API Key Sharding (Groq Llama-3.3-70B + local/cloud backup).<br>• Custom Python AI Dispatcher implementing least-connections routing, active health probes, live failover, and metrics endpoint (`/api/dispatcher/metrics`).<br>• Moroccan DMP vector database (ChromaDB / FAISS + Sentence-Transformers) indexing pharmacology rules & contraindications.<br>• Automated clinical rubric grading engine (evaluating history-taking and pharmacological correctness out of /20). |

---

## 5. Core 4-Stage Session Lifecycle (State Machine)

Every student consultation adheres to a deterministic state machine:

1. **`CASE_INIT`:**
   * Student or preset selects patient demographics, chief complaint, hidden clinical facts, and target language.
   * FastAPI stores initial profile in `redis_state` under key `session:{session_id}:profile`.
2. **`INTERROGATION`:**
   * Student conducts live conversation with the virtual patient.
   * FastAPI pulls conversation turns and persona prompt from `redis_state`, then streams the request to `ai_dispatcher:5000`.
   * Dispatcher selects the healthiest, least-busy worker node; tokens stream back to Next.js via Server-Sent Events (SSE).
   * Turns are appended to `session:{session_id}:history` in Redis.
3. **`ORDONNANCE_SUBMISSION`:**
   * Student completes the consultation and submits: Working Diagnosis, Prescribed Molecules + Dosages + Durations, and Lifestyle Advice.
   * FastAPI pushes `{session_id, ordonnance, transcript}` into RabbitMQ queue `ordonnance_jobs`.
   * API immediately responds with `{"status": "PENDING_EVALUATION"}` (non-blocking).
4. **`ECOS_EVALUATION`:**
   * Headless `rag_grader_worker` consumes the job from `ordonnance_jobs`.
   * Queries ChromaDB Moroccan DMP store for drug contraindications (e.g., NSAID prescribed for peptic ulcer patient, Penicillin for allergic patient).
   * Generates structured ECOS Scorecard (History-taking completeness /20, Pharmacological accuracy /20, Feedback).
   * Persists scorecard to `session:{session_id}:scorecard` in Redis; UI updates reactively.

---

## 6. Technology Stack

* **Frontend:** Next.js 14 (App Router), React, Tailwind CSS, Lucide Icons
* **API Gateway & Ingress:** Nginx
* **Application Backend:** Python 3.11+, FastAPI, Uvicorn, Pydantic v2
* **Distributed In-Memory State:** Redis 7 (Alpine)
* **Message Broker:** RabbitMQ 3 (Management Alpine)
* **Inference Serving:** Multi-worker serving fleet (Groq `llama-3.3-70b-versatile` with API Key Sharding + local Ollama GPU fallback)
* **Custom AI Dispatcher:** Python asyncio, aiohttp / httpx, least-connections routing, automated failover, telemetry exporter
* **RAG & Vector Search:** ChromaDB / FAISS, Sentence-Transformers (`paraphrase-multilingual-MiniLM-L12-v2`)
* **Orchestration:** Docker & Docker Compose
* **Benchmarking & Testing:** Locust / k6, pytest, docker chaos scripts

---

## 7. Milestone Roadmap Overview

All team members execute in parallel on the same milestone using dedicated feature branches (`dev1/...`, `dev2/...`, `dev3/...`), merging to `main` and tagging a release only after passing the Global E2E Gate Test (see [WORKING_STYLE.md](WORKING_STYLE.md#7-git--branching-strategy-weekly-milestone-lifecycle)).

Detailed task checklists, contracts, and test criteria are located in `docs/milestones/`:

* **[Milestone 1: The Walking Skeleton](docs/milestones/M1_WALKING_SKELETON.md) (Week 1 / Release Tag `v0.1-m1`):**  
  Single end-to-end loop running across Docker: UI $\to$ FastAPI $\to$ Redis session $\to$ Single Ollama node $\to$ Stream back.
* **[Milestone 2: The Distributed Core](docs/milestones/M2_DISTRIBUTED_CORE.md) (Week 2 / Release Tag `v0.2-m2`):**  
  Clustering, load balancing, RabbitMQ async queue, cluster observability dashboard (`/admin`), and live zero-downtime failover demonstration (`docker stop llm_worker_1`).
* **[Milestone 3: Clinical Realism & Moroccan DMP RAG](docs/milestones/M3_CLINICAL_RAG.md) (Week 3 / Release Tag `v0.3-m3`):**  
  Moroccan Darija/Tashlhit prompt locks, progressive symptom disclosure, DMP vector store integration, and automated ECOS grading.
* **[Milestone 4: Stress Benchmarking & Final Deliverables](docs/milestones/M4_BENCHMARKS_FINAL.md) (Weeks 4–5 / Release Tag `v1.0-final`):**  
  Locust/k6 load testing curves, 20-page technical report, presentation slide deck, and live defense rehearsal.
