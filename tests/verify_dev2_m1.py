#!/usr/bin/env python3
"""End-to-End Verification Script for Dev 2 (Milestone 1).

Verifies:
1. web_api_1 /health endpoint and Redis connection.
2. Clinical case initialization (POST /api/v1/cases/init).
3. Retrieval of patient profile from Redis state (GET /api/v1/cases/{session_id}/profile).
4. SSE streaming on POST /api/v1/chat/message.
5. Verification that Redis recorded both user question and assistant response.

Usage:
  python tests/verify_dev2_m1.py [--url http://localhost:8000]
"""

import argparse
import json
import sys
import urllib.error
import urllib.request


def print_step(title: str):
    print(f"\n==========================================")
    print(f"👉 [STEP] {title}")
    print(f"==========================================")


def test_health(base_url: str):
    print_step("Checking /health endpoint")
    url = f"{base_url}/health"
    req = urllib.request.Request(url)
    with urllib.request.urlopen(req, timeout=5) as resp:
        assert resp.status == 200, f"Expected status 200, got {resp.status}"
        data = json.loads(resp.read().decode("utf-8"))
        print(f"Response: {json.dumps(data, indent=2)}")
        assert data.get("status") == "healthy", "Service status is not healthy"
        assert data.get("dependencies", {}).get("redis_state") == "connected", "Redis is not connected"
    print("✅ Health check PASSED.")


def test_case_init(base_url: str, session_id: str):
    print_step(f"Initializing Case for session: {session_id}")
    url = f"{base_url}/api/v1/cases/init"
    payload = {
        "session_id": session_id,
        "patient_name": "Hajja Fatima",
        "patient_age": 58,
        "chief_complaint": "Sda3 f rasi w dwekh (Headache and dizziness)",
        "hidden_pathology": "Hypertension artérielle mal équilibrée",
        "dialect": "darija",
    }
    data_bytes = json.dumps(payload).encode("utf-8")
    req = urllib.request.Request(
        url,
        data=data_bytes,
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=5) as resp:
        assert resp.status == 201, f"Expected 201, got {resp.status}"
        body = json.loads(resp.read().decode("utf-8"))
        print(f"Response: {body}")
        assert body.get("session_id") == session_id

    # Verify retrieval
    get_url = f"{base_url}/api/v1/cases/{session_id}/profile"
    with urllib.request.urlopen(get_url, timeout=5) as resp:
        assert resp.status == 200
        profile = json.loads(resp.read().decode("utf-8"))
        print(f"Retrieved profile from Redis: {json.dumps(profile, indent=2)}")
        assert profile.get("patient_name") == "Hajja Fatima"
        assert profile.get("patient_age") == 58
    print("✅ Case initialization & profile retrieval PASSED.")


def test_chat_stream(base_url: str, session_id: str):
    print_step(f"Testing SSE Token Stream for session: {session_id}")
    url = f"{base_url}/api/v1/chat/message"
    payload = {
        "session_id": session_id,
        "message": "Salam a Hajja Fatima, labas 3lik? Fin kayderrek?",
        "dialect": "darija",
    }
    data_bytes = json.dumps(payload).encode("utf-8")
    req = urllib.request.Request(
        url,
        data=data_bytes,
        headers={"Content-Type": "application/json"},
        method="POST",
    )

    accumulated_text = ""
    chunk_count = 0

    with urllib.request.urlopen(req, timeout=15) as resp:
        assert resp.status == 200
        print("Receiving tokens: ", end="", flush=True)
        for line in resp:
            decoded = line.decode("utf-8").strip()
            if decoded.startswith("data: "):
                raw_json = decoded[len("data: ") :]
                chunk = json.loads(raw_json)
                token = chunk.get("token", "")
                accumulated_text += token
                chunk_count += 1
                print(token, end="", flush=True)

    print("\n")
    print(f"Received {chunk_count} tokens successfully.")
    assert chunk_count > 0, "No tokens received"
    print("✅ SSE Token Streaming PASSED.")

    # Verify Redis session history
    print_step(f"Verifying Redis History for session: {session_id}")
    history_url = f"{base_url}/api/v1/cases/{session_id}/history"
    with urllib.request.urlopen(history_url, timeout=5) as resp:
        assert resp.status == 200
        hist_data = json.loads(resp.read().decode("utf-8"))
        turns = hist_data.get("history", [])
        print(f"History in Redis ({len(turns)} turns):")
        for idx, turn in enumerate(turns):
            print(f"  Turn {idx + 1} [{turn['role']}]: {turn['content']}")

        assert len(turns) >= 2, f"Expected at least 2 turns (user + assistant), got {len(turns)}"
        assert turns[-2]["role"] == "user"
        assert turns[-1]["role"] == "assistant"
    print("✅ Redis History persistence PASSED.")


def main():
    parser = argparse.ArgumentParser(description="Dev 2 Milestone 1 Verification Suite")
    parser.add_argument("--url", default="http://localhost:8000", help="Base URL of web_api_1")
    parser.add_argument("--session", default="test-session-dev2-001", help="Session ID to test")
    args = parser.parse_args()

    print(f"🚀 Starting Dev 2 Milestone 1 Verification against {args.url} ...")
    try:
        test_health(args.url)
        test_case_init(args.url, args.session)
        test_chat_stream(args.url, args.session)
        print("\n🎉 ALL DEV 2 MILESTONE 1 VERIFICATION CHECKS PASSED SUCCESSFULLY!\n")
    except Exception as exc:
        print(f"\n❌ Verification FAILED: {exc}\n")
        sys.exit(1)


if __name__ == "__main__":
    main()
