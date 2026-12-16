#!/bin/sh
set -eu
out=${1:?usage: compat.sh <dir>, the last release tag of this version and the one before on the fixtures of today (docs/consume.md)}
v=$(sed -n 's/^pub const SCHEMA_VERSION: u8 = \([0-9]*\);$/\1/p' crates/blocks-core/src/lib.rs)
[ -n "$v" ] || { echo "compat: no SCHEMA_VERSION in crates/blocks-core/src/lib.rs" >&2; exit 2; }
for w in "$v" "$((v - 1))"; do
  t=$(git tag -l "v$w.*" --sort=-v:refname | head -n 1)
  if [ -z "$t" ]; then
    echo "compat: no v$w.* release tag yet; skipped"
    continue
  fi
  d="$out/$t"
  git worktree add --detach "$d" "$t"
  rm -rf "${d:?}/fixtures/protocol"
  cp -R fixtures/protocol "$d/fixtures/protocol"
  echo "compat: $t's crate and TS on today's fixtures/protocol"
  (cd "$d" && ${NEXTEST:-cargo} nextest run --locked -p blocks --test protocol)
  (cd "$d/web" && npm ci --no-audit --no-fund && node --no-warnings --test test/protocol.test.ts)
  git worktree remove --force "$d"
done
