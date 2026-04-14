#!/usr/bin/env python3
"""
python-client/client.py
=======================
Python client for the Darija Translator REST API.

Supports three modes:
  1. Interactive CLI  : python client.py
  2. Single argument  : python client.py "Hello, how are you?"
  3. Import as module : from client import translate

Requirements:
  pip install requests
"""

import sys
import json
import getpass
import requests
from requests.auth import HTTPBasicAuth

# ─── Default configuration ────────────────────────────────────────────────────
DEFAULT_API_URL  = "http://localhost:8080/translator-service/api/translate"
DEFAULT_USERNAME = "translator"
DEFAULT_PASSWORD = "Darija@2025"


# ─── Core translation function ────────────────────────────────────────────────

def translate(
    text: str,
    api_url: str  = DEFAULT_API_URL,
    username: str = DEFAULT_USERNAME,
    password: str = DEFAULT_PASSWORD,
    source_lang: str = "English",
    target_lang: str = "Moroccan Arabic Dialect (Darija)",
    timeout: int = 30,
) -> dict:
    """
    Calls the REST endpoint and returns the parsed JSON response.

    Returns:
        dict with keys: originalText, translatedText, sourceLang, targetLang, timestamp
    Raises:
        requests.HTTPError  on non-2xx status codes
        ValueError          on empty or malformed response
    """
    payload = {
        "text":       text,
        "sourceLang": source_lang,
        "targetLang": target_lang,
    }

    response = requests.post(
        api_url,
        json=payload,
        auth=HTTPBasicAuth(username, password),
        timeout=timeout,
        headers={"Accept": "application/json"},
    )

    if response.status_code == 401:
        raise PermissionError("Authentication failed (401). Check username / password.")

    response.raise_for_status()

    data = response.json()
    if "translatedText" not in data:
        raise ValueError(f"Unexpected response from server: {data}")

    return data


# ─── Health check helper ──────────────────────────────────────────────────────

def health_check(api_base_url: str = DEFAULT_API_URL) -> bool:
    """Returns True if the service is reachable and reports UP."""
    try:
        r = requests.get(api_base_url + "/health", timeout=5)
        return r.status_code == 200 and r.json().get("status") == "UP"
    except Exception:
        return False


# ─── CLI ──────────────────────────────────────────────────────────────────────

def _print_result(data: dict) -> None:
    print("\n" + "─" * 50)
    print(f"  Original   ({data.get('sourceLang', '?')}): {data['originalText']}")
    print(f"  Translation ({data.get('targetLang', '?')}): {data['translatedText']}")
    print("─" * 50 + "\n")


def _interactive_mode() -> None:
    print("╔══════════════════════════════════════╗")
    print("║   Darija Translator — Python Client  ║")
    print("╚══════════════════════════════════════╝\n")

    api_url  = input(f"API URL   [{DEFAULT_API_URL}]: ").strip() or DEFAULT_API_URL
    username = input(f"Username  [{DEFAULT_USERNAME}]: ").strip() or DEFAULT_USERNAME
    password = getpass.getpass(f"Password  [hidden]: ") or DEFAULT_PASSWORD

    # Quick connectivity check
    print("\n⏳ Checking service health…")
    if health_check(api_url):
        print("✅ Service is UP.\n")
    else:
        print("⚠  Service health check failed. Proceeding anyway.\n")

    while True:
        text = input("Enter text to translate (or 'quit' to exit): ").strip()
        if text.lower() in ("quit", "exit", "q"):
            print("Goodbye!")
            break
        if not text:
            continue
        try:
            data = translate(text, api_url=api_url, username=username, password=password)
            _print_result(data)
        except PermissionError as e:
            print(f"🔒 {e}\n")
        except requests.ConnectionError:
            print("🔌 Cannot connect to the server. Is it running?\n")
        except Exception as e:
            print(f"❌ Error: {e}\n")


def main() -> None:
    if len(sys.argv) > 1:
        # Single-shot mode: python client.py "text to translate"
        text = " ".join(sys.argv[1:])
        try:
            data = translate(text)
            _print_result(data)
        except Exception as e:
            print(f"Error: {e}", file=sys.stderr)
            sys.exit(1)
    else:
        _interactive_mode()


if __name__ == "__main__":
    main()
