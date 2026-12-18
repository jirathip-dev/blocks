#!/bin/sh
# arch-check's generator. drover gives it 60 s, which a cold build in CI's core leg (no Rust cache) cannot meet,
# so there it restores the checked-out tree and the local/gen gate runs scripts/gen.sh in the cached local leg.
# A lane's `drover turn done` check (DROVER_LANE set by the lane, DROVER_HEAD_SHA unset: drover's full check exports it)
# runs no generator; the PR head's full check and CI still run scripts/gen.sh and fail on any generated file that differs.
# Every path first puts back from the index the tracked files arch-check removed outside the diff's scope, so the tree is as checked out and gen.sh finds demo/client and the rest.
set -eu
cd "$(dirname "$0")/.."
git ls-files -z --deleted | git checkout-index -q -f -z --stdin
if [ -n "${DROVER_LANE:-}" ] && [ -z "${DROVER_HEAD_SHA:-}" ]; then
  exit 0
fi
if [ -n "${CI:-}" ] && [ "${LEG:-}" = core ]; then
  git checkout -q HEAD -- .
  exit 0
fi
exec sh scripts/gen.sh
