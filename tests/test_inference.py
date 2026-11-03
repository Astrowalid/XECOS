"""
Standalone CLI test client for Moroccan clinical streaming inference (Darija & French).

Usage:
    # French consultation:
    python tests/test_darija_inference.py --dialect french --message "Bonjour Hajja Fatima, où avez-vous mal ?"

    # Darija consultation:
    python tests/test_darija_inference.py --dialect darija --message "Fin kayderrek a Hajja?"
"""

import argparse
import os
import sys
import time
from pathlib import Path

# Ensure UTF-8 output on Windows consoles
if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

# Add project root to sys.path so services module is importable
PROJECT_ROOT = Path(__file__).resolve().parent.parent
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from services.llm_engine.client import (
    DEFAULT_MODEL,
    DEFAULT_OLLAMA_HOST,
    stream_generate_sync,
)


def load_prompt_lock(prompt_path: Path) -> str:
    if not prompt_path.exists():
        raise FileNotFoundError(f"Prompt lock file not found at: {prompt_path}")
    return prompt_path.read_text(encoding="utf-8").strip()


def main():
    parser = argparse.ArgumentParser(
        description="Verify real-time streaming inference for Hajja Fatima in Moroccan French or Darija."
    )
    parser.add_argument(
        "--dialect",
        "-d",
        type=str,
        choices=["darija", "french"],
        default="french",
        help="Target language/dialect (default: french).",
    )
    parser.add_argument(
        "--message",
        "-m",
        type=str,
        default=None,
        help="Doctor's clinical question.",
    )
    parser.add_argument(
        "--host",
        type=str,
        default=os.getenv("OLLAMA_HOST", DEFAULT_OLLAMA_HOST),
        help="Ollama base URL (default: http://localhost:11434).",
    )
    parser.add_argument(
        "--model",
        type=str,
        default=os.getenv("OLLAMA_MODEL", DEFAULT_MODEL),
        help="Target model name in Ollama (default: qwen2.5:3b).",
    )
    parser.add_argument(
        "--temperature",
        "-t",
        type=float,
        default=0.2,
        help="Conversational temperature (default: 0.2).",
    )
    parser.add_argument(
        "--prompt-file",
        type=str,
        default=None,
        help="Custom path to the system prompt lock file.",
    )

    args = parser.parse_args()

    # Determine prompt file and default message based on dialect
    if args.prompt_file:
        prompt_path = Path(args.prompt_file)
    else:
        prompt_name = "french_patient.txt" if args.dialect == "french" else "darija_patient.txt"
        prompt_path = PROJECT_ROOT / "prompts" / prompt_name

    if args.message is None:
        if args.dialect == "french":
            user_message = "Bonjour madame Fatima, qu'est-ce qui vous amène aujourd'hui ?"
        else:
            user_message = "Salam a Hajja Fatima, fin kayderrek?"
    else:
        user_message = args.message

    # 1. Load System Prompt Lock
    try:
        system_prompt = load_prompt_lock(prompt_path)
    except FileNotFoundError as err:
        print(f"[ERROR] {err}", file=sys.stderr)
        sys.exit(1)

    print("=" * 65)
    print(" VIRTUAL ECOS — CLINICAL STREAMING VERIFICATION (DEV 3)")
    print("=" * 65)
    print(f"[*] Dialect       : {args.dialect.upper()}")
    print(f"[*] Target Worker : {args.host}")
    print(f"[*] Model         : {args.model}")
    print(f"[*] Temperature   : {args.temperature}")
    print(f"[*] Prompt Lock   : {prompt_path.name} ({len(system_prompt)} chars)")
    print(f"[*] Doctor Query  : \"{user_message}\"")
    print("-" * 65)
    print("[*] Streaming response from patient:\n")

    # 2. Stream tokens in real-time
    start_time = time.perf_counter()
    first_token_time = None
    token_count = 0

    try:
        token_stream = stream_generate_sync(
            prompt=user_message,
            system_prompt=system_prompt,
            host=args.host,
            model=args.model,
            temperature=args.temperature,
        )

        for token in token_stream:
            if first_token_time is None:
                first_token_time = time.perf_counter()
            sys.stdout.write(token)
            sys.stdout.flush()
            token_count += 1

    except ConnectionError as err:
        print(f"\n\n[ERROR] Connection failed: {err}", file=sys.stderr)
        print("[TIP] Ensure Ollama is running ('ollama serve') and accessible.", file=sys.stderr)
        sys.exit(1)
    except Exception as err:
        print(f"\n\n[ERROR] Inference failed: {err}", file=sys.stderr)
        sys.exit(1)

    end_time = time.perf_counter()
    total_duration = end_time - start_time
    ttft_ms = (first_token_time - start_time) * 1000 if first_token_time else 0
    tps = token_count / total_duration if total_duration > 0 else 0

    print("\n")
    print("-" * 65)
    print(
        f"[✓] Completed: {token_count} tokens | "
        f"TTFT: {ttft_ms:.1f}ms | "
        f"Speed: {tps:.1f} tok/s | "
        f"Total: {total_duration:.2f}s"
    )
    print("=" * 65)


if __name__ == "__main__":
    main()
