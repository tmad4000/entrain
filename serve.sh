#!/usr/bin/env bash
# Start a local static server for entrain. Auto-finds a free port in 7000–9999.
set -e

PORT=${PORT:-8731}
while lsof -i :"$PORT" -sTCP:LISTEN >/dev/null 2>&1; do
  echo "port $PORT taken, trying $((PORT+1))…"
  PORT=$((PORT+1))
  if [[ $PORT -gt 9999 ]]; then echo "no free port in 7000–9999"; exit 1; fi
done

cd "$(dirname "$0")"
echo "→ http://localhost:$PORT"
echo "  (camera permission required — click 'start camera' once loaded)"
exec python3 -m http.server "$PORT" --bind 127.0.0.1
