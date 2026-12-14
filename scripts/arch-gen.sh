#!/bin/sh
# arch-check's generator. drover gives it 60 s, which a cold build in CI's core leg (no Rust cache) cannot meet,
# so there it restores the checked-out tree and the local/gen gate runs scripts/gen.sh in the cached local leg.
# A lane's `drover turn done` check (DROVER_LANE set by the lane, DROVER_HEAD_SHA unset: drover's full check exports it)
# runs no generator: it puts back from the index the tracked files arch-check removed, so the tree is as checked out; the PR head's full check and CI still run scripts/gen.sh and fail on any generated file that differs.
set -eu
cd "$(dirname "$0")/.."
if [ -n "${DROVER_LANE:-}" ] && [ -z "${DROVER_HEAD_SHA:-}" ]; then
  git ls-files -z --deleted | git checkout-index -q -f -z --stdin
  exit 0
fi
if [ -n "${CI:-}" ] && [ "${LEG:-}" = core ]; then
  git checkout -q HEAD -- .
  exit 0
fi
exec sh scripts/gen.sh
