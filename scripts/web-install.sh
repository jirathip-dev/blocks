#!/bin/sh
set -eu
sum=$({ sha256sum web/package-lock.json 2>/dev/null || shasum -a 256 web/package-lock.json; } | cut -d' ' -f1)
stamp=web/node_modules/.lock.sha256
if [ -d web/node_modules ] && [ -f "$stamp" ] && [ "$(cat "$stamp")" = "$sum" ]; then
  exit 0
fi
npm --prefix web ci --no-audit --no-fund
printf '%s\n' "$sum" > "$stamp"
