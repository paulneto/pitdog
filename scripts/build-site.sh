#!/usr/bin/env bash
# Assembles what GitHub Pages serves: the front page (site/) at the root and the app (app/) at /app/.
# usage: scripts/build-site.sh [out-dir]   (default _site)
set -euo pipefail
cd "$(dirname "$0")/.."
OUT="${1:-_site}"
rm -rf "$OUT"; mkdir -p "$OUT"
cp -R site/. "$OUT/"
mkdir -p "$OUT/app"; cp -R app/. "$OUT/app/"
echo "built $OUT: front page + app/ ($(find "$OUT" -type f | wc -l | tr -d ' ') files)"
