#!/bin/sh
set -eu
want=$1
token=${CARGO_REGISTRY_TOKEN:-}
for c in blocks-macros blocks-core blocks-html blocks-guard blocks blocks-desktop blocks-cli; do
  if curl -sfL "https://index.crates.io/$(printf %s "$c" | cut -c1-2)/$(printf %s "$c" | cut -c3-4)/$c" | grep -q "\"vers\":\"$want\""; then
    echo "publish: $c $want is on crates.io already"
  else
    if [ -z "$token" ]; then
      [ -n "${CRATES_IO_ID_TOKEN:-}" ] || { echo "publish: no CARGO_REGISTRY_TOKEN or CRATES_IO_ID_TOKEN: crates.io publishes through Trusted Publishing from release.yml" >&2; exit 1; }
      resp=$(curl -sS -A 'blocks-publish (github.com/jirathip-dev/blocks)' -w '\n%{http_code}' -X POST -H 'Content-Type: application/json' -d "{\"jwt\":\"$CRATES_IO_ID_TOKEN\"}" https://crates.io/api/v1/trusted_publishing/tokens) || true
      code=$(printf '%s\n' "$resp" | tail -n 1)
      case $code in
      2??) token=$(printf '%s\n' "$resp" | sed -n 's/.*"token":"\([^"]*\)".*/\1/p') ;;
      *) echo "publish: crates.io refused the trusted-publishing token exchange: HTTP ${code:-000}: $(printf '%s\n' "$resp" | sed '$d')" >&2; exit 1 ;;
      esac
      [ -n "$token" ] || { echo "publish: crates.io gave no trusted-publishing token (HTTP $code)" >&2; exit 1; }
    fi
    cargo publish -p "$c" --locked --token "$token"
  fi
done
