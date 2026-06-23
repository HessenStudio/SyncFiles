#!/usr/bin/env bash
# Start a Python server for realesrgan-ai with GPU/Metal support (example)
# This script assumes you have a Python environment with required packages installed.
set -euo pipefail
cd "$(dirname "$0")/../../realesrgan-ai" || exit 1
REQ=requirements.txt
if [ -f "$REQ" ]; then
  python3 -m venv .venv || true
  . .venv/bin/activate
  pip install --upgrade pip
  pip install -r "$REQ"
fi
# Example entrypoint — adjust based on realesrgan-ai README
if [ -f app.py ]; then
  python app.py
elif [ -f server.py ]; then
  python server.py
else
  echo "No app.py/server.py found — run the project's recommended start command." >&2
  exit 1
fi
