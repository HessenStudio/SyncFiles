#!/usr/bin/env bash
# Start a Node development server for TypeWords or chart-generator
set -euo pipefail
ROOT_DIR="$(dirname "$0")/../../"
cd "$ROOT_DIR" || exit 1
# Prefer TypeWords if it exists
if [ -d TypeWords ] && [ -f TypeWords/package.json ]; then
  cd TypeWords
elif [ -d chart-generator ] && [ -f chart-generator/package.json ]; then
  cd chart-generator
else
  echo "No known Node project (TypeWords or chart-generator) with package.json found." >&2
  exit 1
fi
npm install --no-audit --no-fund
# try common dev scripts
if npm run | grep -q "dev"; then
  npm run dev
elif npm run | grep -q "start"; then
  npm start
else
  echo "No dev/start script found; consider running a simple static server inside the project." >&2
  exit 1
fi
