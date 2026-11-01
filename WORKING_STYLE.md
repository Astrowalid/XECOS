# Working Style: Team & Agent Collaboration Guidelines

This document governs how our 3-person engineering team and our Antigravity (`agy`) coding agents coordinate, write code, test, and verify deliverables.

---

## 1. The Golden Principle: Contract-First Development

Because 3 developers and multiple coding agents build in parallel, **never write application code without an agreed schema**:

1. **Before writing a frontend form or hook:** The JSON payload schema must be specified and agreed upon in the milestone contract.
2. **Before writing an API router or AI dispatcher:** The request/response structure and streaming format must be documented.
3. **Never add or rename a JSON key or Redis key convention** without informing the team and updating the shared milestone specification.
4. All shared data contracts reside in `contracts/` or within the corresponding milestone file under `docs/milestones/`.

---

## 2. Docker Service DNS Names Only (Strict "No Localhost" Policy)

When generating configs, test scripts, or application source code:

* **Never use `localhost` or `127.0.0.1` for inter-service communication.**
* **Always use the pinned container service names** defined in [PROJECT.md](PROJECT.md):
  * Redis: `redis_state:6379`
  * RabbitMQ: `task_queue:5672`
  * AI Dispatcher: `ai_dispatcher:5000`
  * Ollama Node A: `llm_worker_1:11434`
  * Ollama Node B: `llm_worker_2:11434`
  * FastAPI Replicas: `web_api_1:8000`, `web_api_2:8000`
  * Nginx Gateway: `nginx_gateway:80`
* **Rule:** If code fails inside Docker because it attempted to connect to `127.0.0.1`, the task is considered broken and will not pass review.

---

## 3. Build in Small, Demonstrable Steps

* Do not attempt to implement an entire microservice in a single prompt or commit.
* Build one discrete component at a time (e.g., *"the Redis session manager helper"* or *"the SSE token consumer hook"*), verify it runs, and then connect it to the next piece.
* Every development step must end with:
  1. **What was built.**
  2. **How to test it** (the exact `curl`, `python -m`, `npm test`, or CLI command).
  3. **What is next.**

---

## 4. "Done" Means Verified Running, Not Just Generated

Code is only considered complete when it has been physically executed and verified with evidence:

* Saying *"this code should work"* or simply reading generated text is **not acceptable**.
* **For Backend logic:** Run a test script against the active Redis / RabbitMQ / FastAPI container and capture the output.
* **For AI logic:** Execute a test request against the running Ollama worker and verify the returned token stream.
* **For Distributed logic:** Stop a container (`docker stop <container>`) and demonstrate that traffic automatically reroutes without downtime.

---

## 5. Scope-Creep Protocol: Zero Speculative Fine-Tuning

* If an agent or developer suggests creating custom PyTorch training loops, fine-tuning large models from scratch, or building multi-stage vector pipelines for single patient profiles: **reject it immediately.**
* **Team Directive:**  
  > *"We run pre-trained lightweight models (`qwen2.5:3b` / `llama3.2:3b`) zero-shot with strict System Prompt Locks stored in Redis. RAG is reserved strictly for Moroccan DMP pharmacology rules and contraindication checks in the asynchronous evaluation worker."*

---

## 6. The Milestone Sprint Rhythm (100% Parallel Work)

To avoid delays, blocking dependencies, and intersection failures, the team works on the **same milestone in parallel** using a mock-first workflow.

```
DAYS 1 – 2                   DAYS 3 – 5                   DAY 6                  DAY 7
┌───────────────────────┐    ┌───────────────────────┐    ┌──────────────────┐   ┌───────────────────────┐
│ Contract & Mock Setup │ ──►│ Parallel Building     │ ──►│ Component Link   │──►│ Global E2E Test &     │
│ (Zero Waiting)        │    │ & Local Unit Tests    │    │ (The Handshake)  │   │ Merge to main         │
└───────────────────────┘    └───────────────────────┘    └──────────────────┘   └───────────────────────┘
```

1. **Days 1 – 2: Contract & Mock Setup (Zero Waiting)**
   * Team agrees on the JSON schemas in the milestone doc.
   * **Dev 1** builds UI views against a local mock server/endpoint.
   * **Dev 2** builds FastAPI routes returning mock strings.
   * **Dev 3** tests local Ollama inference with standalone Python scripts.
   * *No teammate waits for another to finish before starting.*
2. **Days 3 – 5: Parallel Building & Local Testing**
   * Each developer implements their assigned module on their dedicated Git feature branch.
   * Each developer writes and runs their own **Individual Local Verification Test**.
3. **Day 6: Component Link (The Handshake Day)**
   * Switch endpoints from mocks to live container DNS names inside Docker.
   * Connect Dev 1's UI $\to$ Dev 2's FastAPI $\to$ Dev 3's AI Dispatcher.
4. **Day 7: Global E2E Integration Gate & Merge**
   * Run the full end-to-end integration test scenario on Docker Compose.
   * Once all verification criteria pass, open PRs and merge into `main`. Tag the release (e.g. `v0.1-m1`).

---

## 7. Git & Branching Strategy (Weekly Milestone Lifecycle)

To keep the repository clean, avoid merge conflicts, and provide clear proof of individual contributions for the professor's grading:

### Core Rules
* **`main`:** Only contains stable, tested, green milestone releases. **Direct commits to `main` are strictly forbidden.**
* **Individual Feature Branches:** Every developer works exclusively on their own branch per milestone:
  * Dev 1: `dev1/m1-chat-ui`, `dev1/m2-scorecard`, `dev1/m3-prompts`
  * Dev 2: `dev2/m1-redis-session`, `dev2/m2-nginx-cluster`, `dev2/m3-rabbitmq-worker`
  * Dev 3: `dev3/m1-ollama-setup`, `dev3/m2-ai-dispatcher`, `dev3/m3-dmp-rag`

### Step-by-Step Weekly Git Workflow

#### 1. Day 1: Branch Creation
At the start of each milestone, every developer checks out a fresh branch from the updated `main`:
```bash
git checkout main
git pull origin main
git checkout -b devX/mX-feature-name   # e.g., git checkout -b dev1/m1-chat-ui
```

#### 2. Days 1 – 5: Daily Commits & Pushes
Work on your assigned module, commit frequently, and push your branch to GitHub so your progress is tracked:
```bash
git add .
git commit -m "feat(module): description of verified change"
git push origin devX/mX-feature-name
```

#### 3. Day 6: The Handshake & Merge Sequence
Once all 3 developers pass their **Individual Local Tests**, merge branches into `main` via Pull Requests (or local merge) in this clean architectural order:
1. **Dev 2 merges first:** Infrastructure & Redis state setup (`dev2/mX-...` $\to$ `main`).
2. **Dev 3 merges second:** AI inference & dispatcher endpoints (`dev3/mX-...` $\to$ `main`).
3. **Dev 1 merges third:** Frontend UI & case routes (`dev1/mX-...` $\to$ `main`).

#### 4. Day 7: Global Integration Gate Test & Release Tagging
Everyone switches back to `main`, pulls the merged code, and runs the Global E2E test:
```bash
git checkout main
git pull origin main
docker compose down -v
docker compose up --build
```
Once the test criteria pass, tag the milestone release on GitHub:
```bash
git tag -a v0.1-m1 -m "Milestone 1: The Walking Skeleton Complete"
git push origin --tags
```


---

## 8. How to Prompt Antigravity (`agy`)

Whenever prompting an `agy` coding assistant, include this standard prompt header to enforce discipline:

> *"I am working as **[Dev 1 / Dev 2 / Dev 3]** on **Milestone [X]**.  
> Please read `PROJECT.md`, `WORKING_STYLE.md`, and `docs/milestones/M[X]_*.md`.  
> Follow the strict 'No Localhost' rule, use pinned Docker DNS hostnames, respect our shared JSON contract schemas, and provide the exact test command to verify your changes."*
