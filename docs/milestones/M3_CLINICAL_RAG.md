# Milestone 3: Clinical Realism, Moroccan DMP RAG & Auth Architecture

* **Sprint Window:** Week 3
* **Target Git Tag:** `v0.3-m3`
* **Execution Strategy:** 100% Parallel Work (Zero Waiting). No developer is blocked by another.
* **Separation of Concerns:**
  * **👩‍💻 Dev 1:** 100% UI/UX, Voice Audio (STT/TTS) & Clinical Presentation (`services/frontend/`)
  * **👨‍💻 Dev 2:** 100% Backend Infrastructure, Database, Auth & Queue Workers (`services/web_api/`, `docker-compose.yml`, background worker)
  * **👨‍💻 Dev 3:** 100% AI Serving, 4-Worker Cluster, Moroccan DMP Vector RAG & Evaluator (`services/llm_engine/`, `services/ai_dispatcher/`, vector store)

---

## 1. Day 1 Git Onboarding & Branch Management

Every developer must branch off the updated `main` (which contains stable Milestone 2 `v0.2-m2`):

```bash
git checkout main
git pull origin main
```

### Create your Milestone 3 feature branch:

* **For Dev 1 (Auth UI, Scenarios Hub, 2-Column Chat, STT/TTS & Admin Wiring):**
  ```bash
  git checkout -b dev1/m3-auth-scenarios-voice-ui
  ```
* **For Dev 2 (PostgreSQL, JWT Auth, Scenarios API, Isolated Sessions & Grader Worker):**
  ```bash
  git checkout -b dev2/m3-auth-db-grader-worker
  ```
* **For Dev 3 (3+1 Worker Serving Cluster, Moroccan DMP ChromaDB RAG & Clinical Evaluator):**
  ```bash
  git checkout -b dev3/m3-dmp-rag-grader
  ```

### Daily Commit & Push Rhythm:
```bash
git add .
git commit -m "feat(module): description of verified change"
git push -u origin <your-branch-name>
```

---

## 2. Milestone 3 Architecture & Network Topology

```
[ Medical Student Browser (:3000) ] ──────────► [ Admin Chaos Dashboard (:3000/admin) ]
            │ (Login/Signup / Scenarios Hub / Voice)          ▲
            │ (2-Column ECOS Chat: Dialogue + Brouillon)      │ Live Metrics & Chaos Overrides
            ▼                                                 │ (/api/dispatcher/metrics)
[ Ingress: Nginx Gateway (:80, :8000) ] ──────────────────────┤
            │ (Round-Robin Upstream Balancing)                │
            ├────────────────────────────────┐                │
            ▼                                ▼                │
[ web_api_1: FastAPI (:8000) ]   [ web_api_2: FastAPI (:8000) ] │
            │                                │                │
            ├───────────────────┬────────────┴────────────────┤
            ▼                   ▼                             ▼
   [ db_users:5432 ]    [ redis_state:6379 ]         [ task_queue:5672 ]
   - PostgreSQL 16      - Isolated Sessions Hash     (RabbitMQ Broker)
   - Users & Scenarios  - Dialogue Transcripts       - ordonnance_jobs
   - JWT Auth Tokens    - Scorecards Cache                     │
                                                               ▼
   ┌────────────────────────────────────────────── [ rag_grader_worker ]
   │ (Calls Dev 3 Evaluation Engine)                (Background Consumer)
   ▼
[ ai_dispatcher:5000 ] ◄── (Interactive Chaos: POST /dispatcher/workers/{id}/override)
   - Least-Connections Router across 3 Primaries + 1 Backup
   - Active 5s Health Probes & Transparent Failover
   │
   ├───────────────────────┬───────────────────────┬───────────────────────┐
   ▼                       ▼                       ▼                       ▼
[ llm_worker_1:8001 ]   [ llm_worker_2:8001 ]   [ llm_worker_3:8001 ]   [ llm_worker_backup:8001 ]
- Groq Key Shard 01     - Groq Key Shard 02     - Groq Key Shard 03     - Emergency Reserve
- Llama-3.3-70B         - Llama-3.3-70B         - Llama-3.3-70B         - Hot Promoted on Crash
```

---

## 3. 3-Person Parallel Tasks Breakdown

### 👩‍💻 Dev 1: UI/UX, Voice Audio (STT/TTS) & Clinical Presentation
* **Working Directory:** `services/frontend/`
* **Tasks:**
  - [ ] **Task 1.1 (Auth Screens - Student Self-Registration & Login):**
    - Build clean, modern `/signup` and `/login` pages following the medical Swiss Minimalist design.
    - **Self-Service Registration:** Any medical student can register freely using their own personal/university email, full name, student ID, and password. New accounts are automatically assigned the `student` role.
    - Implement form validation, error banners, and JWT token persistence (`localStorage` / cookies).
    - Decode user role (`student` vs `admin`) from JWT payload to manage protected routing.
  - [ ] **Task 1.2 (Clinical Scenarios Hub - `/scenarios`):**
    - Build a scenario gallery page displaying clinical stations as cards (Hajja Fatima, Si Brahim, etc.).
    - Cards display: patient identity, chief complaint, clinical specialty badge (Cardiology, Endocrinology, Pneumology), ECOS timer duration (8 min), and a *"Commencer la station"* action button.
    - If user has `role: "admin"`, display a persistent top header button to access the `/admin` Chaos Telemetry Console.
  - [ ] **Task 1.3 (Consultation Chat Simplification - 2-Column ECOS Layout):**
    - Collapse live consultation from 3 columns into **2 clean columns: [ Live Dialogue (65%) ] + [ Doctor's Brouillon / Clipboard (35%) ]**.
    - Remove redundant patient vitals column from the live room (as student already reviewed it in the Door Briefing).
    - Strip all developer-facing badges (`:8000`, `admin`, `SSE Mode`).
    - Dynamic header displaying: Scenario Title (*Station 01 — Céphalées et vertiges*), Language (Darija/French switch), and ECOS countdown timer.
  - [ ] **Task 1.4 (Voice Audio Integration - STT & TTS):**
    - **Speech-to-Text (STT):** Microphone button next to chat input using browser Web Speech API (`ar-MA` for Moroccan Darija and `fr-FR` for French) appending transcribed speech directly to input.
    - **Text-to-Speech (TTS):** Speaker icon button next to patient bubbles using `window.speechSynthesis` (`ar-SA` / `fr-FR`) to read responses out loud.
  - [ ] **Task 1.5 (Admin Live Telemetry & Chaos Dashboard with RBAC Guard):**
    - **Role-Based Guard:** Protect route `/admin` so standard students (`role: "student"`) cannot access it (redirect to `/scenarios`). Only users with `role: "admin"` can enter.
    - In `/admin`, wire worker status switches to Dev 3's real override endpoint (`POST /api/dispatcher/workers/{id}/override`).
    - Wire active students table to Dev 2's live sessions endpoint (`GET /api/v1/cases/active-sessions`) with 3-second polling.
  - [ ] **Task 1.6 (Reactive ECOS Scorecard View):**
    - Wire prescription submission to poll Dev 2's `/scorecard` endpoint, displaying the Scorecard Modal with radar breakdown (/20 History, /20 Pharmacology) and feedback upon grading completion.

---

### 👨‍💻 Dev 2: Backend Infrastructure, Database, Auth & Queue Worker
* **Working Directory:** `services/web_api/`, `docker-compose.yml`, `contracts/`
* **Tasks:**
  - [ ] **Task 2.1 (PostgreSQL Database & Relational RBAC Schema):**
    - Add `db_users:5432` container (`postgres:16-alpine`) in `docker-compose.yml` with health check and persistent volume.
    - Scaffold SQLAlchemy/SQLModel models for `User` (`id`, `email`, `hashed_password`, `student_id`, `role: "student" | "admin"`) and `ClinicalScenario`.
    - **Seed initial Admin accounts on startup:** Pre-seed 3 developer administrator accounts using environment variables (`ADMIN_EMAIL_*`, `ADMIN_PASSWORD_*` from `.env`), flagged with `role: "admin"`.
  - [ ] **Task 2.2 (Authentication, Role Protection & Isolated Session API):**
    - Password hashing using `bcrypt` and JWT token issuance using `python-jose`.
    - JWT token embeds claims: `sub` (user_id), `email`, and `role` (`admin` vs `student`).
    - Implement `require_admin_role` FastAPI dependency to reject non-admin students with HTTP 403 Forbidden on admin APIs.
    - Endpoints: `POST /api/v1/auth/register` (creates `student` role by default), `POST /api/v1/auth/login`, `GET /api/v1/auth/me`.
    - Implement unique session ID generator:
      $$\text{session\_id} = \text{sess\_}\{\text{user\_id}\}\_\{\text{scenario\_id}\}\_\{\text{uuid4()[:6]}\}$$
      guaranteeing that multiple students interacting with the same patient never collide in Redis.
  - [ ] **Task 2.3 (Scenarios API & Moroccan Case Seeding):**
    - Seed database with diverse Moroccan clinical scenarios:
      1. *Hajja Fatima (58 ans)* — Céphalées & vertiges (HTA / Rupture thérapeutique).
      2. *Si Brahim (64 ans)* — Polyurie & soif intense (Diabète type 2 décompensé).
      3. *Amina (24 ans)* — Sifflements & toux nocturne (Crise d'asthme aiguë).
      4. *Si Allal (45 ans)* — Épigastralgies post-prandiales (Ulcère gastro-duodénal).
    - Endpoints: `GET /api/v1/scenarios` and `GET /api/v1/scenarios/{id}`.
    - Update `POST /api/v1/cases/init` to populate Redis profile directly from scenario data.
  - [ ] **Task 2.4 (Headless Background Grader Worker - `rag_grader_worker`):**
    - Build standalone background Python service container in `docker-compose.yml` listening to RabbitMQ queue `ordonnance_jobs`.
    - Message handling with ACK/NACK and retry backoff.
    - Passes job payload to Dev 3's unified grading engine, stores resulting scorecard JSON in Redis under `session:{session_id}:scorecard`, and transitions status to `ECOS_EVALUATED`.
  - [ ] **Task 2.5 (Live Active Sessions & Scorecard APIs):**
    - Endpoint `GET /api/v1/cases/active-sessions`: Scans Redis `session:*:profile` to list all live student turns for the Admin dashboard.
    - Endpoint `GET /api/v1/cases/{session_id}/scorecard`: Returns current evaluation state and final grade for frontend polling.

---

### 👨‍💻 Dev 3: AI Serving Fleet (3+1), Moroccan DMP RAG & Clinical Evaluator
* **Working Directory:** `services/llm_engine/`, `services/ai_dispatcher/`, `ECOS-books/`
* **Tasks:**
  - [ ] **Task 3.1 (Expand Serving Fleet to 3 Primaries + 1 Backup):**
    - Add `llm_worker_3` to `docker-compose.yml` (port `8013:8001`) with dedicated `GROQ_API_KEY_03`.
    - Update `ai_dispatcher` configuration to manage **4 workers total** (3 primary active nodes + 1 emergency backup in standby).
  - [ ] **Task 3.2 (Moroccan DMP Formulary Vector Store):**
    - Parse official Moroccan DMP (Direction du Médicament et de la Pharmacie) drug registry from `ECOS-books/`.
    - Ingest into a local **ChromaDB** vector database using `sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2` embeddings for French & Moroccan generic/trade brand resolution (*Amlodipine $\leftrightarrow$ Amlor*, *Ramipril $\leftrightarrow$ Triatec*).
  - [ ] **Task 3.3 (Pharmacological Contraindication & Dosage Evaluator - /20):**
    - Query ChromaDB against the student's prescribed molecules.
    - Verify indication accuracy, standard Moroccan dosage limits (5mg vs 10mg), and detect dangerous contraindications (e.g. prescribing NSAID/Ibuprofen for hypertension or peptic ulcer).
  - [ ] **Task 3.4 (Clinical History-Taking Transcript Evaluator - /20):**
    - Prompt engineering module using Groq `llama-3.3-70b-versatile` analyzing the conversation transcript stored in Redis against standard ECOS objectives (characterizing chief complaint, ruling out red flags, checking therapeutic compliance, investigating diet triggers).
    - Generates constructive clinical feedback in French.
  - [ ] **Task 3.5 (Unified Grader Module Export):**
    - Combine History (/20) + Pharmacology (/20) into standardized ECOS Scorecard JSON (/40 total, percentage, rubrics, feedback).
    - Export clean Python function:
      ```python
      def evaluate_ecos_submission(job_data: dict) -> dict: ...
      ```
      for Dev 2's background worker to call cleanly.
  - [ ] **Task 3.6 (AI Dispatcher Interactive Chaos Override API):**
    - Implement `POST /api/dispatcher/workers/{id}/override` in `dispatcher.py` (`status: "offline" | "healthy"`).
    - When marked offline from `/admin`, Dispatcher instantly diverts ongoing and incoming traffic with zero dropped tokens.

---

## 4. Shared Milestone 3 Contracts & Schemas

### A. Authentication & User Schema (Role-Based Access Control)
* **User Entity:**
  ```json
  {
    "id": "usr_94f8a1",
    "email": "doctor@hospital.ma",
    "student_id": "EXT-2026-MED",
    "full_name": "Dr. Candidate",
    "role": "student",
    "created_at": "2026-11-20T10:00:00Z"
  }
  ```
* **Auth Response:**
  ```json
  {
    "access_token": "eyJhbGciOiJIUzI1NiIsIn...",
    "token_type": "bearer",
    "user": {
      "id": "usr_94f8a1",
      "email": "doctor@hospital.ma",
      "role": "student"
    }
  }
  ```
* **Role Permissions Matrix:**
  | Role | Scope | Registration & Access Rights |
  | :--- | :--- | :--- |
  | `student` | Medical Candidates | **Open Self-Registration:** Students create their own personal accounts via `/signup` using their personal email/username, student ID, and password. Access is restricted to `/scenarios`, live consultations, and personal scorecards. |
  | `admin` | System Evaluators / Devs | **Privileged Accounts:** Only the 3 developer administrator accounts (provisioned securely via `.env`). Full access to `/admin` cluster telemetry, live active student sessions monitor, and worker chaos overrides. |

### B. Clinical Scenario Schema
* **`GET /api/v1/scenarios` Response:**
  ```json
  [
    {
      "id": "scen-hta-fatima",
      "title": "Station 01 — Poussée hypertensive chez une patiente âgée",
      "specialty": "Cardiologie",
      "difficulty": "Intermédiaire",
      "duration_minutes": 8,
      "patient_name": "Hajja Fatima",
      "patient_age": 58,
      "target_dialect": "darija",
      "chief_complaint": "Sda3 f rasi w dwekh (Céphalées occipitales)",
      "door_briefing": "Vous êtes interne aux urgences. Une femme de 58 ans consulte..."
    }
  ]
  ```

### C. Live Active Sessions Monitoring Contract
* **`GET /api/v1/cases/active-sessions` Response:**
  ```json
  [
    {
      "session_id": "sess_usr12_scen1_a9f8",
      "student_name": "Walid (EXT-2026)",
      "scenario": "Poussée hypertensive (Hajja Fatima)",
      "dialect": "darija",
      "turns_count": 6,
      "status": "INTERROGATION",
      "last_active": "2026-11-20T10:14:02Z",
      "handled_by": "llm_worker_2"
    }
  ]
  ```

### D. Chaos Override API Contract
* **`POST /api/dispatcher/workers/{id}/override`:**
  * **Payload:** `{"status": "offline"}` or `{"status": "healthy"}`
  * **Response:**
    ```json
    {
      "worker_id": "llm_worker_1",
      "status": "offline",
      "failovers_triggered": 1,
      "active_workers": ["llm_worker_2", "llm_worker_3", "llm_worker_backup"]
    }
    ```

### E. ECOS Graded Scorecard Contract
* **Stored under Redis `session:{id}:scorecard`:**
  ```json
  {
    "session_id": "sess_usr12_scen1_a9f8",
    "student_id": "EXT-2026-MED",
    "patient_name": "Hajja Fatima",
    "scenario_id": "scen-hta-fatima",
    "history_taking_score": 18,
    "pharmacological_score": 17,
    "total_score": 35,
    "max_score": 40,
    "percentage": 87.5,
    "status": "ECOS_EVALUATED",
    "evaluator_feedback": "Excellente anamnèse ciblée. Bonne identification de la rupture d'Amlodipine et prescription conforme aux recommandations DMP.",
    "rubrics": [
      {
        "category": "Histoire de la maladie",
        "criterion": "Caractérisation de la céphalée matinale en casque",
        "score": 5,
        "max_score": 5,
        "feedback": "Céphalée très bien explorée."
      },
      {
        "category": "Pharmacologie DMP",
        "criterion": "Indication et posologie d'Amlodipine 5mg",
        "score": 8,
        "max_score": 8,
        "feedback": "Posologie standard marocaine respectée."
      }
    ]
  }
  ```

---

## 5. Milestone 3 Global Gate Verification Tests

The engineering team executes this 5-stage verification suite together on `main`:

### Clean Launch:
```powershell
git checkout main
git pull origin main
docker compose down -v
docker compose up --build -d
```

### Verification 1: Multi-User Isolated Consultations (Dev 2 Focus)
* Two separate curl requests initialize consultations for two different students on the same scenario.
* **Criteria:** Verified in Redis: `session:sess_user1_...:history` and `session:sess_user2_...:history` maintain distinct, unpolluted conversation turns.

### Verification 2: 4-Worker AI Dispatcher Balancing (Dev 3 Focus)
```powershell
curl.exe http://localhost/api/dispatcher/metrics
```
* **Criteria:** Returns 4 registered worker nodes (`llm_worker_1`, `llm_worker_2`, `llm_worker_3` healthy + `llm_worker_backup` in standby).

### Verification 3: Live Interactive Chaos Kill from `/admin` (Dev 1 & Dev 3 Focus)
1. Student begins consultation with Hajja Fatima or Si Brahim.
2. In `/admin`, toggle `llm_worker_1` to **OFFLINE** while a message is streaming.
* **Criteria:**
  - Token stream does NOT abort.
  - Dispatcher logs hot reroute to `llm_worker_2` or `llm_worker_3`.
  - Admin dashboard shows `Failovers Triggered: 1` and `llm_worker_1` badge is red.

### Verification 4: Asynchronous Moroccan DMP RAG Grading (Dev 2 & Dev 3 Focus)
* Submit prescription with *Amlodipine 5mg* + *Ramipril 5mg* and an intentional contraindication test.
* **Criteria:**
  - RabbitMQ `ordonnance_jobs` passes payload to `rag_grader_worker`.
  - ChromaDB retrieves drug monographs.
  - Redis receives evaluated Scorecard JSON in $<8$ seconds.

### Verification 5: Full 2-Column ECOS Consultation & Voice (Dev 1 Focus)
1. Log in via `/login` as a student doctor.
2. Select a scenario from `/scenarios`.
3. Conduct 2-column consultation using Microphone (STT) and listen to patient audio (TTS) in Moroccan Darija or French.
4. Submit prescription $\rightarrow$ Scorecard Modal pops up with /40 rubric breakdown and feedback.

---

## 6. Milestone 3 Release Tagging

Once all 5 gate verification criteria pass:

```powershell
git checkout main
git pull origin main
git tag -a v0.3-m3 -m "Milestone 3: Clinical Realism, Moroccan DMP RAG & Auth Architecture Complete"
git push origin --tags
```
