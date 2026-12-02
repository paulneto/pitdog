#!/usr/bin/env bash
# Serve the site locally the way it's deployed: the front page (site/) at / and the app (app/) at /app/.
# Symlinks, so edits show on reload. Service worker + manifest need http, not file://.
# Usage: scripts/serve.sh [port]   then open http://localhost:8765 (front page) or http://localhost:8765/app/
set -euo pipefail
cd "$(dirname "$0")/.."
D=.serve; rm -rf "$D"; mkdir -p "$D"
for f in site/*; do ln -s "../$f" "$D/$(basename "$f")"; done
ln -s ../app "$D/app"
cd "$D" && python3 -m http.server "${1:-8765}" --bind 127.0.0.1
