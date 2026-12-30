#!/usr/bin/env bash
# warm-cache.sh [base-url] — load every prerendered page once so the server caches it.
# Read-only. One request at a time on purpose: parallel requests exhaust the database.
# Exits 1 and lists the pages if any still fail after two retries.
set -euo pipefail
cd "$(dirname "$0")/.."

BASE="${1:-${DEPLOY_SITE_URL:-https://aienterpriseit.com/market-intelligence}}"
BASE="${BASE%/}"
LIST=$(mktemp) RESULTS=$(mktemp)
trap 'rm -f "$LIST" "$RESULTS"' EXIT

# One curl process with a config file keeps a single connection open for all pages.
# "overview" and the bare root are the homepage, which WordPress serves at BASE/.
{ echo "/"; find dist -name index.html | sed -e 's|^dist||' -e 's|/index.html$||' | grep -vE '^(/overview)?$' | LC_ALL=C sort; } |
  while read -r route; do printf 'url = "%s%s"\noutput = "/dev/null"\n' "$BASE" "$route"; done > "$LIST"

TOTAL=$(grep -c '^url' "$LIST")
echo "▶ Rebuilding the cache for $TOTAL pages, one at a time (about 3 minutes)…"
START=$SECONDS
curl -s --max-time 60 --retry 2 --retry-delay 2 -w '%{http_code} %{url_effective}\n' -K "$LIST" > "$RESULTS" || true

OK=$(grep -c '^200 ' "$RESULTS" || true)
echo "   $OK of $TOTAL pages loaded in $((SECONDS - START))s"
if [ "$OK" -ne "$TOTAL" ]; then
  grep -v '^200 ' "$RESULTS" || true
  exit 1
fi
