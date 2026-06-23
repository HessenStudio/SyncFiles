#!/usr/bin/env bash
# Simple helper to start Playwright test server for TypeWords (example)
set -euo pipefail
cd "$(dirname "$0")/../../TypeWords" || exit 1
# ensure dependencies installed
if [ -f package.json ]; then
  npm install --no-audit --no-fund
  npx playwright install --with-deps
  # start a simple static server or the project's dev server depending on package.json
  if npm run | grep -q "dev"; then
    npm run dev
  else
    npx http-server -p 3000
  fi
else
  echo "No package.json found in TypeWords/ — open the folder and run the appropriate start command." >&2
  exit 1
fi
