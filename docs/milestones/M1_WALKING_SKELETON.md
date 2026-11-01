# Milestone 1: The Walking Skeleton (Single-Loop E2E)

* **Sprint Window:** Week 1 (Nov 1 – Nov 7, 2026)
* **Target Git Tag:** `v0.1-m1`
* **Execution Strategy:** 100% Parallel Work (Zero Waiting). No developer is blocked by another.

---

## 1. Day 1 Git Onboarding Commands

Every developer must run these commands on Day 1 to initialize their workspace and branch off `main`:

### If you are cloning for the first time:
```bash
git clone <GITHUB_REPO_URL>
cd XECOS
git checkout main
git pull origin main
```

### Create your individual Milestone 1 feature branch:

* **For Dev 1 (Frontend & Clinical Prompts):**
  ```bash
  git checkout -b dev1/m1-chat-ui
  ```
* **For Dev 2 (Docker Compose & Stateless API):**
  ```bash
  git checkout -b dev2/m1-redis-session
  ```
* **For Dev 3 (GPU Ollama & Inference Client):**
  ```bash
  git checkout -b dev3/m1-ollama-setup
  ```

### Daily workflow (Commit and Push often):
```bash
git add .
git commit -m "feat(module): description of verified change"
git push -u origin <your-branch-name>
```

---

## 2. Milestone 1 Shared Contract (The Agreement)

*All code must adhere strictly to these schemas before writing business logic:*

### A. Patient Profile Schema (`contracts/case_schema.json`)
```json
{
  "session_id": "test-session-123",
  "patient_name": "Hajja Fatima",
  "patient_age": 58,
  "chief_complaint": "Sda3 f rasi w dwekh (Headache and dizziness)",
  "hidden_pathology": "Hypertension artérielle mal équilibrée",
  "dialect": "darija"
}
```

### B. Chat Request Endpoint (`POST /api/v1/chat/message`)
* **Endpoint:** `http://web_api_1:8000/api/v1/chat/message`
* **Request Payload (JSON):**
  ```json
  {
    "session_id": "test-session-123",
    "message": "Salam a khti Fatima, fin kayderrek?",
    "dialect": "darija"
  }
  ```
* **Streaming Response Protocol:** Server-Sent Events (SSE) with `Content-Type: text/event-stream`.
  * Each chunk is a JSON string:
    ```json
    data: {"token": "Salam ", "done": false}
    data: {"token": "a ", "done": false}
    data: {"token": "si ", "done": false}
    data: {"token": "l'tbib, ", "done": false}
    data: {"token": "kayderni ", "done": false}
    data: {"token": "rasi.", "done": true}
    ```

### C. Redis Key Conventions (`redis_state:6379`)
* `session:{session_id}:profile` $\to$ Hash storing patient demographics and hidden pathology.
* `session:{session_id}:history` $\to$ List of serialized dialogue turns: `{"role": "user"|"assistant", "content": "..."}`.

---

## 3. Individual Developer Tasks & Local Verification

### 👩‍💻 Dev 1: Full-Stack Clinical UX & Moroccan Prompt Locks
* **Working Directory:** `services/frontend/`
* **Tasks:**
  - [ ] **Task 1.1:** Scaffold Next.js 14 (App Router) + Tailwind CSS in `services/frontend/`.
  - [ ] **Task 1.2:** Build the **Patient Vitals Card** (Displays Patient Name, Age, Blood Pressure, Heart Rate).
  - [ ] **Task 1.3:** Build the **Streaming Dialogue Box** with message history and input form.
  - [ ] **Task 1.4 (Mock Stream):** Create a mock API route (`/api/mock/chat`) returning fake SSE tokens so UI testing requires **no backend or Docker on Day 1**.
  - [ ] **Task 1.5:** Draft the Moroccan Darija System Prompt Lock in `prompts/darija_patient.txt`.
* **Definition of Done (Individual Test):**
  ```bash
  cd services/frontend
  npm run dev
  ```
  *Open `http://localhost:3000`. Type a message $\to$ verify tokens stream in character without UI lag.*

---

### 👨‍💻 Dev 2: Docker Compose & Stateless FastAPI Backbone
* **Working Directory:** `services/web_api/` & root `docker-compose.yml`
* **Tasks:**
  - [ ] **Task 2.1:** Create base `docker-compose.yml` defining an internal bridge network and two services: `redis_state:6379` and `web_api_1:8000`.
  - [ ] **Task 2.2:** Create minimal `Dockerfile` for Python 3.11 + FastAPI in `services/web_api/`.
  - [ ] **Task 2.3:** Write Redis session manager (`services/web_api/state/redis_client.py`) connecting to `redis_state:6379`.
  - [ ] **Task 2.4:** Implement route `POST /api/v1/chat/message` returning a mock SSE streaming response while persisting the user message to Redis.
* **Definition of Done (Individual Test):**
  ```bash
  docker compose down -v
  docker compose up --build -d
  # Send test message:
  curl -N -X POST http://localhost:8000/api/v1/chat/message \
    -H "Content-Type: application/json" \
    -d '{"session_id":"test-1","message":"Hello","dialect":"darija"}'
  # Verify Redis logged the turn:
  docker exec -it redis_state redis-cli LRANGE session:test-1:history 0 -1
  ```

---

### 👨‍💻 Dev 3 (You): GPU Ollama Setup & Streaming Inference Client
* **Working Directory:** `services/llm_engine/` & `tests/`
* **Tasks:**
  - [ ] **Task 3.1:** Setup Ollama with GPU acceleration on your GTX hardware serving `qwen2.5:3b` or `llama3.2:3b`.
  - [ ] **Task 3.2:** Write a standalone Python streaming client (`services/llm_engine/client.py`) that queries Ollama's `/api/generate` endpoint.
  - [ ] **Task 3.3:** Test the Darija patient prompt with conversational temperature $0.7$: verify response stays strictly in Darija and does not leak the hidden disease prematurely.
  - [ ] **Task 3.4:** Wrap the inference call into a reusable async generator function for Dev 2 to plug into FastAPI:  
    `async def stream_patient_response(history, user_message, dialect) -> AsyncGenerator[str, None]`
* **Definition of Done (Individual Test):**
  ```bash
  python tests/test_darija_inference.py --message "Fin kayderrek a Hajja?"
  # Expected output: Real-time tokens streaming in terminal in authentic Moroccan Darija.
  ```

---

## 4. Day 6: The Component Handshake (Linking Day)

Once all 3 developers pass their individual tests, connect the services:
1. **FastAPI $\to$ Ollama:** Dev 2 imports Dev 3's `stream_patient_response` into the FastAPI `/api/v1/chat/message` route.
2. **Next.js $\to$ FastAPI:** Dev 1 switches the UI endpoint URL from `/api/mock/chat` to `http://localhost:8000/api/v1/chat/message`.
3. Add `llm_worker_1` to `docker-compose.yml` (or route to host port `11434`).

---

## 5. Day 7: Global Integration Gate Test & Release Tagging

The whole team runs this verification together before any code touches `main`:

### Clean Build & Launch:
```bash
docker compose down -v
docker compose up --build -d
```

### Verification Checklist:
* [ ] Open `http://localhost:3000` in the browser.
* [ ] Enter consultation: Hajja Fatima (58 years old).
* [ ] Type: *"Salam a Hajja, fin kayderrek?"*
* [ ] Verify tokens stream smoothly into the UI in Darija without freezing.
* [ ] Inspect Redis session state:
  ```bash
  docker exec -it redis_state redis-cli LRANGE session:test-session-123:history 0 -1
  ```
  *(Both student question and patient answer must be stored as JSON).*
* [ ] Check container logs for banned `localhost` addresses:
  ```bash
  docker compose logs | grep "127.0.0.1"
  # Must return 0 inter-service violations.
  ```

### Merging & Release Tagging:
Once all checks pass:
1. Merge PRs into `main` in order: **Dev 2 $\to$ Dev 3 $\to$ Dev 1**.
2. Tag the release:
   ```bash
   git checkout main
   git pull origin main
   git tag -a v0.1-m1 -m "Milestone 1: The Walking Skeleton Complete"
   git push origin --tags
   ```

---

## 6. Pro-Tip: How to Automatically Close Issues with Git

When you create GitHub Issues for each developer's task (e.g., Issue #1 for Dev 1, Issue #2 for Dev 2, Issue #3 for Dev 3), you can have GitHub automatically mark them as **Closed** and update the milestone progress bar!

In your final commit message or Pull Request description, include the `Closes #<ID>` keyword:

* **For Dev 1:**
  ```bash
  git commit -m "feat(ui): complete Next.js clinical chat UI (Closes #1)"
  ```
* **For Dev 2:**
  ```bash
  git commit -m "feat(api): setup Docker Compose and Redis session streaming (Closes #2)"
  ```
* **For Dev 3:**
  ```bash
  git commit -m "feat(llm): verify GPU Ollama Darija streaming inference (Closes #3)"
  ```

GitHub will automatically:
1. Link your commit/PR directly to the issue.
2. Close the issue upon merge into `main`.
3. Advance the Milestone 1 progress percentage (e.g. `0% -> 33% -> 66% -> 100%`), giving clear proof of work for the professor.

