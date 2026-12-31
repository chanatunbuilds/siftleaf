#!/usr/bin/env bash
# Install each integration's pinned dependencies in a throwaway copy and run its
# tests. Needs Node.js 24+, uv and Chromium. Usage: integrations/verify.sh
set -euo pipefail
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
tar -C "$(dirname "$0")" --exclude=node_modules --exclude=__pycache__ -cf - . | tar -C "$work" -xf -
export PYTHONDONTWRITEBYTECODE=1 ANONYMIZED_TELEMETRY=false

py() { # directory, requirements file, python -m arguments
  uv venv -q -p 3.13 "$work/venv-$1"
  uv pip install -q -p "$work/venv-$1" -r "$work/$1/$2"
  echo "== $1 (Python)"
  (cd "$work/$1" && "$work/venv-$1/bin/python" -m "${@:3}")
}
js() {
  echo "== $1 (Node.js)"
  (cd "$work/$1" && npm ci --silent && npm test --silent)
}

js crawlee
js ai-sdk
py crawlee python/requirements.txt unittest discover -s python
py langchain requirements.txt unittest discover -s tests
py llamaindex requirements.txt unittest
py scrapy requirements.txt pytest -q -p no:cacheprovider
py browser-use requirements.txt unittest
echo "All integration tests passed."
