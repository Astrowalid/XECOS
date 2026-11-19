# XECOS — Multilingual Distributed Clinical Platform

## 1. Project Overview & Context

**XECOS** is a modern distributed simulation platform designed for Moroccan medical students preparing for their **ECOS (Examen Clinique Objectif Structuré)** clinical examinations.

The platform provides a realistic, high-availability environment where medical students can:
1. **Initialize Standardized Patient Profiles:** Configure clinical vitals, chief complaints, and hidden pathologies.
2. **Conduct Live Clinical Consultations (*l'anamnèse*):** Engage in real-time dialogue with an AI patient speaking authentic Moroccan languages (**Moroccan Darija, Tashlhit / Amazigh, French, or English**) without artificial dialect collapse.
3. **Submit Clinical Prescriptions (*l'ordonnance*):** Provide working diagnoses, molecule prescriptions with dosages and durations, and lifestyle recommendations.
4. **Receive Objective ECOS Scorecards (*grille d'évaluation*):** An asynchronous evaluation engine checks history-taking completeness and verifies prescriptions against the official **Moroccan National Formulary (DMP - Direction du Médicament et de la Pharmacie)** for contraindications and dosage accuracy.

---

## 2. Multi-Axis Distributed Systems Architecture

This project deliberately combines three core axes from the Distributed Systems curriculum:

* **Track 1: Microservices & Event Architecture (Category A)**
  * Edge ingress via Nginx reverse proxy load-balanced across stateless FastAPI replicas.
  * Relational database persistence (PostgreSQL 16) for user credentials, RBAC roles (`student` vs `admin`), and clinical scenario definitions.
  * Distributed in-memory session persistence & dialogue history via Redis 7.
  * Asynchronous, decoupled background job processing via RabbitMQ 3.
* **Track 2: LLM Integration & Asynchronous RAG (Category B)**
  * Dynamic multi-scenario patient personas (Cardiology, Endocrinology, Pneumology, Gastro-Enterology).
  * Headless asynchronous evaluation worker (`rag_grader_worker`) consuming prescriptions from RabbitMQ and scoring via a local Moroccan DMP vector database (ChromaDB + Sentence-Transformers).
* **Track 3: Distributed Inference Serving & Fault Tolerance (Category C)**
  * 4-Worker inference cluster with API Key Sharding (3 active cloud Groq `llama-3.3-70b-versatile` nodes + emergency backup reserve).
  * Custom Python load-balancing **AI Dispatcher** implementing least-connections routing, active 5s health probing, and transparent failover.
  * Live Interactive Chaos Engineering console on `/admin` allowing real-time node failure simulations with zero dropped tokens.

---

## 3. Architecture Topology & Network Contracts

```
[ Medical Student Browser ] ───────────► [ Admin Chaos Dashboard (:3000/admin) ]
       │ (HTTP / SSE / Web Speech STT/TTS)                ▲
       ▼                                                  │ Live Metrics & Chaos Overrides
[ Ingress: Nginx Reverse Proxy (:80, :8000) ] ────────────┤ (/api/dispatcher/metrics)
       │                                                  │
       ├───────────────────────────────────────┐          │
       ▼                                       ▼          │
[ web_api_1: FastAPI (:8000) ]     [ web_api_2: FastAPI (:8000) ]
       │                                       │
       ├───────────────────────┬───────────────┴───────────────┐
       ▼                       ▼                               ▼
[ db_users:5432 ]       [ redis_state (:6379) ]        [ task_queue (:5672) ]
- PostgreSQL 16         - Isolated Student Sessions    (RabbitMQ Broker)
- Users & RBAC Roles    - Dialogue Turn History        - ordonnance_jobs
- Scenario Catalog      - Status State Machine                    │
                               │                                  ▼
                               ▼                         [ rag_grader_worker ]
                      [ ai_dispatcher (:5000) ] ◄─────── (Consumes ordonnance)
                      - Least-connections balancer       - Calls Dev 3 Evaluator
                      - Active 5s health & failover      - Queries Moroccan DMP
                      - Live Chaos Node Overrides        - Generates Scorecard
                               │
               ┌───────────────┼───────────────┬───────────────┐
               ▼               ▼               ▼               ▼
      [ llm_worker_1 ] [ llm_worker_2 ] [ llm_worker_3 ] [ llm_backup ]
      (:8001 - Groq A) (:8001 - Groq B) (:8001 - Groq C) (:8001 - Backup)
      - Key Shard 01   - Key Shard 02   - Key Shard 03   - Emergency Reserve
```

### Pinned Container Hostnames & Internal Ports
All developers, configs, and `agy` coding agents must strictly respect these DNS names:

| Service Name | Internal Port | Protocol | Responsibility |
| :--- | :--- | :--- | :--- |
| `nginx_gateway` | `80` & `8000` | HTTP | Ingress reverse proxy & SSL termination |
| `web_api_1`, `web_api_2` | `8000` | HTTP / SSE | Stateless FastAPI application replicas |
| `db_users` | `5432` | TCP | PostgreSQL 16 relational database for Users, RBAC, and Scenarios |
| `redis_state` | `6379` | RESP | Centralized in-memory session store & dialogue cache |
| `task_queue` | `5672` (dashboard: `15672`)| AMQP | RabbitMQ message broker for async evaluation |
| `ai_dispatcher` | `5000` | HTTP | Custom least-connections LLM router & chaos override exporter |
| `llm_worker_1` | `8001` | HTTP | Inference Worker Node A (Groq API Key Shard 1 — Llama-3.3-70B) |
| `llm_worker_2` | `8001` | HTTP | Inference Worker Node B (Groq API Key Shard 2 — Llama-3.3-70B) |
| `llm_worker_3` | `8001` | HTTP | Inference Worker Node C (Groq API Key Shard 3 — Llama-3.3-70B) |
| `llm_worker_backup` | `8001` / `11434` | HTTP | Emergency Reserve (Cloud / Local Ollama GPU) |
| `rag_grader_worker` | Headless | Python | Asynchronous AMQP consumer executing DMP RAG grading |

---

## 4. 3-Person Team Division of Labor

To prevent merge conflicts and ensure clear academic ownership matching our AI & Distributed Systems Master program:

| Member | Focus Area | Core Responsibilities & Modules |
| :--- | :--- | :--- |
| **Dev 1** | **UI/UX, Clinical Experience & Voice Presentation** | • Next.js 14 client UI: Auth screens (`/login`, `/signup`), Clinical Scenarios Hub (`/scenarios`), Interactive Ordonnance Pad, and Scorecard Modal.<br>• **2-Column ECOS Consultation Layout:** `[ Live Dialogue (65%) ]` + `[ Doctor's Brouillon (35%) ]` (vitals sheet removed from live room, dev badges stripped).<br>• Voice Integration: Web Speech API Speech-to-Text (`ar-MA` / `fr-FR`) and Text-to-Speech audio playback.<br>• Real-Time Admin Telemetry & Chaos Console (`/admin`) with role-based route protection. |
| **Dev 2** | **Backend Infrastructure, Relational DB & Messaging** | • Multi-container Docker Compose orchestration (`nginx`, `web_api_1/2`, `db_users`, `redis_state`, `task_queue`, `rag_grader_worker`).<br>• PostgreSQL 16 relational database with SQLAlchemy/SQLModel for Users, RBAC roles (`student` vs `admin`), and Scenarios catalog.<br>• JWT Authentication (`/register`, `/login`, `/me`) and dynamic isolated session ID generator (`sess_{user}_{scen}_{uuid}`).<br>• RabbitMQ AMQP message broker setup, queue definitions, and headless background consumer worker (`rag_grader_worker`).<br>• Live active student sessions monitoring endpoint (`/cases/active-sessions`) and scorecard polling endpoint. |
| **Dev 3** | **Distributed AI Serving, Moroccan DMP RAG & Evaluator** | • 4-Worker inference cluster with API Key Sharding (3 active Groq Llama-3.3-70B nodes + emergency backup reserve).<br>• Custom Python AI Dispatcher implementing least-connections routing, active health probes, and interactive live Chaos override API (`/dispatcher/workers/{id}/override`).<br>• Moroccan DMP vector database (ChromaDB + Sentence-Transformers) indexing pharmacology rules, generic/trade brand mapping, and contraindications.<br>• Automated 2-Axis ECOS clinical grading engine (evaluating History-Taking /20 + Pharmacology validity /20). |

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

* **Frontend:** Next.js 14 (App Router), React, Tailwind CSS, Lucide Icons, Web Speech API (STT / TTS)
* **API Gateway & Ingress:** Nginx (Round-Robin load balancing across ports 80 & 8000)
* **Application Backend:** Python 3.11+, FastAPI, Uvicorn, Pydantic v2, SQLAlchemy / SQLModel, Python-Jose (JWT), Passlib (Bcrypt)
* **Relational Database:** PostgreSQL 16 (Alpine) for Users, RBAC, and Clinical Scenarios
* **Distributed In-Memory State:** Redis 7 (Alpine) for isolated session transcripts and fast cache
* **Message Broker:** RabbitMQ 3 (Management Alpine) for asynchronous ordonnance evaluation jobs
* **Inference Serving:** 4-Worker Serving Fleet (3 active Groq `llama-3.3-70b-versatile` nodes with API Key Sharding + emergency standby backup)
* **Custom AI Dispatcher:** Python asyncio, aiohttp / httpx, least-connections routing, active health probes, automated failover, and live Chaos override API
* **RAG & Vector Search:** ChromaDB, Sentence-Transformers (`paraphrase-multilingual-MiniLM-L12-v2`) indexing the Moroccan National Formulary (DMP)
* **Orchestration:** Docker & Docker Compose (`xecos_network`)
* **Benchmarking & Testing:** Locust / k6, pytest, docker chaos scripts

---

## 7. Milestone Roadmap Overview

All team members execute in parallel on the same milestone using dedicated feature branches (`dev1/...`, `dev2/...`, `dev3/...`), merging to `main` and tagging a release only after passing the Global E2E Gate Test (see [WORKING_STYLE.md](WORKING_STYLE.md#7-git--branching-strategy-weekly-milestone-lifecycle)).

Detailed task checklists, contracts, and test criteria are located in `docs/milestones/`:

* **[Milestone 1: The Walking Skeleton](docs/milestones/M1_WALKING_SKELETON.md) (Week 1 / Release Tag `v0.1-m1`):**  
  Single end-to-end loop running across Docker: UI $\to$ FastAPI $\to$ Redis session $\to$ Single Ollama node $\to$ Stream back.
* **[Milestone 2: The Distributed Core](docs/milestones/M2_DISTRIBUTED_CORE.md) (Week 2 / Release Tag `v0.2-m2`):**  
  Clustering, load balancing, RabbitMQ async queue, cluster observability dashboard (`/admin`), and live zero-downtime failover demonstration (`docker stop llm_worker_1`).
* **[Milestone 3: Clinical Realism, Moroccan DMP RAG & Auth Architecture](docs/milestones/M3_CLINICAL_RAG.md) (Week 3 / Release Tag `v0.3-m3`):**  
  Student self-registration & JWT auth, PostgreSQL scenario catalog, 2-column ECOS chat with voice STT/TTS, 4-worker serving fleet, Moroccan DMP ChromaDB RAG grading engine (/40), and live `/admin` interactive Chaos overrides.
* **[Milestone 4: Stress Benchmarking & Final Deliverables](docs/milestones/M4_BENCHMARKS_FINAL.md) (Weeks 4–5 / Release Tag `v1.0-final`):**  
  Locust/k6 load testing curves, 20-page technical report, presentation slide deck, and live defense rehearsal.
