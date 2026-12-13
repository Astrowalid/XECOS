<p align="center">
  <img src="assets/xecos-banner.png" alt="XECOS - Virtual Medical Simulation" width="600">
</p>

# XECOS

**A Multilingual Distributed Clinical Simulation Platform**

Virtual patients in Moroccan Darija, Tashlhit, French and English, with RAG-based grading against the Moroccan National Formulary (DMP).

![Version](https://img.shields.io/badge/version-v1.0--final-blue)
![Python](https://img.shields.io/badge/python-3.11-green)
![Next.js](https://img.shields.io/badge/Next.js-14-black)
![Docker](https://img.shields.io/badge/docker-compose-2496ED)

> Distributed Systems Project, Master in Artificial Intelligence & Distributed Systems, December 2026.

---

## Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Architecture](#architecture)
- [Tech Stack](#tech-stack)
- [Services](#services)
- [Getting Started](#getting-started)
- [Configuration](#configuration)
- [Usage](#usage)
- [Fault-Tolerance Demo](#fault-tolerance-demo)
- [Testing](#testing)
- [Performance](#performance)
- [Project Milestones](#project-milestones)
- [Known Limitations](#known-limitations)
- [Roadmap](#roadmap)
- [Team](#team)
- [References](#references)

---

## Overview

XECOS lets Moroccan medical students rehearse the **ECOS** (*Examen Clinique Objectif Structuré*) practical exam against AI-driven virtual patients.

A student picks a clinical station, interviews the patient in **Darija, Tashlhit, French or English**, writes a prescription, and receives an objective scorecard out of **40**:

- **20 points** for history-taking
- **20 points** for pharmacological validity, checked against the **Moroccan National Formulary (DMP)**

The platform is built around three distributed-systems axes:

| Axis | Focus |
| --- | --- |
| **A. Microservices** | Event-driven architecture: Nginx, stateless FastAPI replicas, PostgreSQL, Redis, RabbitMQ |
| **B. LLM integration** | Asynchronous retrieval-augmented grading worker backed by ChromaDB |
| **C. Fault-tolerant AI serving** | Four-node inference fleet behind a custom least-connections dispatcher with health probing, transparent failover and a live chaos console |

## Features

- **Full ECOS station flow**: scenario selection, door briefing, timed 8-minute consultation, prescription pad and scorecard.
- **Four languages**: Darija, Tashlhit, French and English patients, with the register mirrored to the student's script (Arabic or Arabizi).
- **Voice interaction**: speech-to-text and text-to-speech in the browser via the Web Speech API (`ar-MA`, `fr-FR`).
- **Grounded grading**: prescriptions are verified against the DMP for indication, posology and contraindications (e.g. NSAID with peptic ulcer, penicillin in an allergic patient).
- **Non-blocking submission**: the API answers `202 PENDING_EVALUATION` immediately while a worker grades in the background.
- **Resilient inference**: key-sharded workers, least-connections routing, mid-stream failover with no dropped tokens.
- **Admin observability and chaos console**: live node metrics, active sessions, and controls to force nodes offline or back online.
- **Auth and RBAC**: JWT authentication with `student` and `admin` roles.

## Architecture

The platform has four tiers: presentation (Next.js), application (two stateless FastAPI replicas behind Nginx), data and messaging (PostgreSQL, Redis, RabbitMQ), and AI serving (dispatcher, three Groq-backed workers and one emergency reserve).

```
                         ┌──────────────────┐
                         │  Next.js client  │
                         └────────┬─────────┘
                                  │ HTTP / SSE
                         ┌────────▼─────────┐
                         │  nginx_gateway   │
                         └───┬──────────┬───┘
                round-robin  │          │  /api/dispatcher/
                 ┌───────────▼┐       ┌─▼───────────┐       ┌──────────────────┐
                 │ web_api_1  │       │ web_api_2   │       │  ai_dispatcher   │
                 └──┬───┬───┬─┘       └─┬───┬───┬───┘       │ least-connections│
                    │   │   │           │   │   │           │  health probes   │
        ┌───────────┘   │   └───────────┼───┘   └────┐      └───┬───┬───┬───┬──┘
        │               │               │            │          │   │   │   │
 ┌──────▼─────┐  ┌──────▼─────┐   ┌─────▼──────┐     └──────────┘   │   │   │
 │ PostgreSQL │  │   Redis    │   │  RabbitMQ  │      streaming     ▼   ▼   ▼
 │ users,RBAC │  │ sessions,  │   │ordonnance_ │               worker worker worker  + backup
 │ scenarios  │  │ scorecards │   │   jobs     │                 1      2      3     (standby)
 └────────────┘  └─────▲──────┘   └─────┬──────┘
                       │                │ consume
                       │         ┌──────▼──────────┐      ┌──────────┐
                       └─────────┤rag_grader_worker├─────►│ ChromaDB │
                        scorecard└─────────────────┘ DMP  │ (DMP)    │
                                                          └──────────┘
```

### Session lifecycle

Every consultation follows a deterministic four-state lifecycle, so any API replica can serve any request:

1. **`CASE_INIT`**: scenario profile stored in Redis under `session:{id}:profile`. IDs look like `sess_{user}_{scenario}_{uuid6}`.
2. **`INTERROGATION`**: on each turn the API loads persona and history from Redis, streams through the dispatcher, relays tokens over SSE, and appends the turn to `session:{id}:history`.
3. **`ORDONNANCE_SUBMISSION`**: diagnosis, molecules, dosage, duration and advice are published to the `ordonnance_jobs` queue; the API returns `202 PENDING_EVALUATION`.
4. **`ECOS_EVALUATED`**: the grader retrieves DMP entries, writes the scorecard to `session:{id}:scorecard`, and the UI polls and updates.

### AI dispatcher

The dispatcher tracks health, in-flight streams, request count and latency per worker.

- **Least-connections routing**: better suited than round-robin to long-lived token streams of varying length.
- **Active health probes** every 5 seconds; failed probes or streams remove a worker from the pool.
- **Transparent failover**: a stream that fails mid-way is retried on another worker.
- **Hot reserve**: the backup node stays in standby and is promoted only when primaries cannot absorb traffic.
- **Chaos API**: `POST /api/dispatcher/workers/{id}/override` with `{"status": "offline" | "healthy"}`.
- **Metrics**: `GET /api/dispatcher/metrics`.

## Tech Stack

| Layer | Technology |
| --- | --- |
| Frontend | Next.js 14 (App Router), React, Tailwind CSS, Web Speech API |
| Ingress | Nginx |
| Backend | Python 3.11, FastAPI, Uvicorn, Pydantic v2 |
| Auth | JWT (python-jose), bcrypt |
| Relational store | PostgreSQL 16, SQLAlchemy / SQLModel |
| Session store | Redis 7 |
| Message broker | RabbitMQ 3 (management-alpine) |
| Inference | Groq-hosted LLMs (key-sharded across workers; model set per worker by configuration) |
| Dispatcher | Python asyncio, httpx |
| RAG | ChromaDB, Sentence-Transformers (`paraphrase-multilingual-MiniLM-L12-v2`) |
| Orchestration | Docker, Docker Compose (`xecos_network`) |
| Testing | pytest, verification scripts, Docker-based chaos tests |

## Services

| Service | Port | Protocol | Responsibility |
| --- | --- | --- | --- |
| `nginx_gateway` | 80, 8000 | HTTP | Reverse proxy, round-robin across API replicas, proxies `/api/dispatcher/` |
| `web_api_1`, `web_api_2` | 8000 | HTTP / SSE | Stateless FastAPI replicas: auth, sessions, streaming, prescriptions |
| `db_users` | 5432 | TCP | PostgreSQL: users, RBAC, scenario catalogue |
| `redis_state` | 6379 | RESP | Session profile, history, status and scorecard |
| `task_queue` | 5672 (15672) | AMQP | RabbitMQ broker, durable queue `ordonnance_jobs`, management UI |
| `ai_dispatcher` | 5000 | HTTP | Routing, health probes, failover, metrics, chaos API |
| `llm_worker_1/2/3` | 8001 (host 8011–8013) | HTTP | Inference nodes, each with its own Groq API-key shard |
| `llm_worker_backup` | 8001 (host 8014) | HTTP | Emergency reserve |
| `rag_grader_worker` | headless | AMQP | DMP retrieval and ECOS grading, ACK/NACK with retry backoff |

## Getting Started

### Prerequisites

- Docker and Docker Compose
- Three Groq API keys (or a local Ollama instance for the reserve node)
- The repository checked out at tag `v1.0-final`

### Installation

```bash
# 1. Clone the repository
git clone https://github.com/Astrowalid/XECOS.git
cd xecos

# 2. Create your environment file and fill in API keys and secrets
cp .env.example .env

# 3. Build and start all services
docker compose up --build -d

# 4. Verify that all services are healthy
docker compose ps
```

Then open:

- **Student UI**: http://localhost
- **Admin console**: http://localhost/admin
- **RabbitMQ management** (optional): http://localhost:15672

## Configuration

Secrets live in an untracked `.env` file and must never be committed. Variable names below are indicative.

| Variable | Purpose |
| --- | --- |
| `GROQ_API_KEY_01` / `_02` / `_03` | One key per inference worker (key sharding); a further key for the reserve |
| `DATABASE_URL`, `REDIS_URL`, `AMQP_URL` | Connection strings to `db_users`, `redis_state` and `task_queue` |
| `JWT_SECRET`, `JWT_EXPIRE` | Token signing secret and lifetime |
| `ADMIN_EMAIL_*`, `ADMIN_PASSWORD_*` | Seed accounts for the three administrators |
| `DISPATCHER_WORKERS`, `HEALTH_INTERVAL` | Worker URLs managed by the dispatcher; probe period (5 s) |

## Usage

### Student journey

1. **Sign in or register.** Registration is open and always creates a `student` account. A one-click demo profile is available on the sign-in page.
2. **Choose a station.** Filter by specialty and language.
3. **Read the door briefing.** Review the vignette, triage vitals, expected actions and pitfalls. The 8-minute timer starts only when you enter the consultation box.
4. **Consult.** Type or dictate your questions, hear replies via text-to-speech, and use the draft pad (Notes, Hypotheses, Conduct).
5. **Prescribe.** Enter the diagnosis, molecules, dosage, frequency, duration, renewals, precautions and lifestyle advice.
6. **Get your score.** The scorecard (/40) appears with a written justification for each criterion.

> Switching language mid-consultation requires a fresh session, because earlier turns bias the model's context.

### Available stations

| Patient | Specialty | Scenario |
| --- | --- | --- |
| Hajja Fatima | Cardiology | Hypertensive urgency in an elderly woman |
| Si Brahim | Endocrinology | Polyuria-polydipsia in an elderly man |
| Amina | Pneumology | Nocturnal wheezing in a young woman |
| Si Allal | Gastro-enterology | Post-prandial epigastralgia in a middle-aged man |

### Grading

The grader (`rag_grader_worker`) calls `evaluate_ecos_submission(job_data)` and produces a two-axis scorecard:

- **History-taking (/20)**: LLM assessment of the transcript against a rubric (chief complaint, red flags, history and adherence, risk factors, reception and cultural respect, active listening, clarity), with justifications in French.
- **Pharmacology (/20)**: for each molecule, DMP entries are retrieved from ChromaDB (indications, contraindications, generic/trade-name mapping, Moroccan commercial dosages) to verify indication, posology and contraindications.

## Fault-Tolerance Demo

Start a consultation, then inject failures while the dialogue is running:

```bash
docker stop llm_worker_1      # lose an inference node
docker stop web_api_1         # lose an API replica
docker stop rag_grader_worker # grading jobs stay queued in RabbitMQ
docker start llm_worker_1     # node rejoins after a successful probe
```

You can also use the override control in `/admin`, or call the chaos API directly:

```bash
curl -X POST http://localhost/api/dispatcher/workers/llm_worker_1/override \
  -H "Content-Type: application/json" \
  -d '{"status": "offline"}'
```

| Scenario | Expected behaviour |
| --- | --- |
| Loss of one worker | Marked unhealthy within one probe period, requests rerouted, no visible error |
| Loss of two workers | Worker 3 and the reserve absorb the load, latency may rise |
| Rate limit hit on one key | Dispatcher steers traffic to the other shards |
| API replica failure | Nginx serves from the other replica, session intact thanks to Redis |
| Grader outage | Jobs stay queued and are scored on restart |

## Testing

```bash
python tests/verify_m2_handshake.py     # M2 gate: gateway, queue, dispatcher, streaming, failover
pytest tests/test_dispatcher_failover.py # dispatcher balance and failover suite
```

The release gate is an end-to-end scenario: register, log in, select a station, converse, submit a prescription, read the scorecard.

## Performance

| Measurement | Value | Context |
| --- | --- | --- |
| Time to first token (M1 baseline) | 340 ms | Local qwen2.5:3b, GTX 1650 |
| Local generation speed (M1 baseline) | 32 tokens/s | Same local setup |
| Prescription publish latency | 39.2 ms / 46.8 ms | Two gate runs, target < 50 ms |
| Dispatcher metrics latency | < 10 ms | Through Nginx |
| Worker health-probe latency | 45.0 – 60.6 ms | Four nodes, 12 active streams |
| Failover recovery | 2.04 s, 0 dropped tokens | Primary worker killed mid-stream |
| Stream distribution | 4 / 4 / 4 (+ 0 on backup) | 12 simultaneous streams |

A systematic Locust/k6 load sweep (p50/p95 TTFT, throughput, error rate) is listed as future work.

## Project Milestones

| Milestone | Dates | Outcome |
| --- | --- | --- |
| **M1** Walking Skeleton `v0.1-m1` | Nov 1–9, 2026 | End-to-end loop: Next.js, FastAPI, Redis, local Ollama. SSE streaming, French/Darija personas |
| **M2** Distributed Core `v0.2-m2` | Nov 8–19, 2026 | Nginx, dual replicas, RabbitMQ, Groq key-sharded workers, dispatcher with failover, admin dashboard |
| **M3** Clinical Realism `v0.3-m3` | Week 3 | PostgreSQL, JWT/RBAC, scenarios API, 3+1 worker fleet, DMP RAG, two-axis grader, chaos API, voice |
| **Final** `v1.0-final` | Dec 2026 | Integration fixes, benchmarks and deliverables |

Each milestone ended with a global gate test on `main` and a release tag. Developers worked on dedicated branches (`dev1/…`, `dev2/…`, `dev3/…`) and merged only after the gate passed.

## Known Limitations

- The dispatcher, Redis, PostgreSQL and RabbitMQ run as **single instances** (single points of failure). The platform tolerates the loss of inference nodes and API replicas, not of these components.
- Inference depends on an **external cloud provider**; the reserve node is only a partial mitigation.
- The DMP knowledge base covers a **limited set of drugs** tied to the four scenarios. LLM-based history-taking assessment is rubric-driven but not equivalent to a panel of human examiners.
- Small local models (3B) cannot hold Darija reliably, and **Tashlhit** has far less training data. Browser speech recognition varies for Darija and does not support Tashlhit.
- Tests ran on a **single host**, so network partitions and multi-host scheduling were not exercised.

## Roadmap

- Replicate the dispatcher; run Redis with Sentinel/Cluster, PostgreSQL with a replica, and RabbitMQ as a quorum-queue cluster; move to Kubernetes.
- Run the full Locust/k6 load sweep; add Prometheus, Grafana and distributed tracing.
- Add a self-hosted open-weight model on local GPUs as a first-class node, with autoscaling.
- Expand scenarios and the DMP index; validate scoring against human examiners.
- Add an instructor mode for scenario creation, cohort analytics and exportable attestations.

## Team

| Member | GitHub | Focus |
| --- | --- | --- |
| **Oubairouk Chaima** (Dev 1) | [@ChaimaOu](https://github.com/ChaimaOu) | UI/UX, clinical experience and voice: Next.js client, ECOS room, Web Speech STT/TTS, admin and chaos console |
| **Ourchane Zaynab** (Dev 2) | [@zaynab397](https://github.com/zaynab397) | Backend, relational DB and messaging: Docker Compose, Redis sessions, FastAPI streaming, Nginx, RabbitMQ, PostgreSQL, JWT auth, grader consumer |
| **Idbennacer Walid** (Dev 3) | [@Astrowalid](https://github.com/Astrowalid) | Distributed AI serving, DMP RAG and evaluator: key-sharded workers, AI dispatcher, ChromaDB DMP store, grading engine |

## References

1. Harden, R. M., et al. (1975). *Assessment of clinical competence using objective structured examination.* BMJ, 1(5955), 447–451.
2. Lewis, P., et al. (2020). *Retrieval-augmented generation for knowledge-intensive NLP tasks.* NeurIPS 33.
3. Reimers, N., & Gurevych, I. (2019). *Sentence-BERT.* EMNLP-IJCNLP 2019.
4. Basiri, A., et al. (2016). *Chaos engineering.* IEEE Software, 33(3), 35–41.
5. Ministère de la Santé, Maroc, Direction du Médicament et de la Pharmacie (DMP). *Liste des médicaments et nomenclature nationale.*

---

