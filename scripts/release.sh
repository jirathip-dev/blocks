#!/bin/sh
set -eu
v=$(sed -n 's/^pub const SCHEMA_VERSION: u8 = \([0-9]*\);$/\1/p' crates/blocks/src/lib.rs)
[ -n "$v" ] || { echo "release: no SCHEMA_VERSION in crates/blocks/src/lib.rs" >&2; exit 2; }
publish=
if [ "${1:-}" = --publish ]; then publish=1; fi
sha=$(git rev-parse HEAD)
tag=$(git tag -l "v$v.*" --points-at "$sha" | head -n 1)
if [ -n "$tag" ]; then
  echo "release: $sha is tagged $tag already"
else
  tag="v$v.$(git tag -l "v$v.*" | grep -c . || true)"
  sh "$(dirname "$0")/publish.sh" --check "$tag" || { echo "release: no tag, no release" >&2; exit 1; }
  [ -n "$publish" ] || { echo "release: $sha would be tagged $tag"; exit 0; }
  prev=$(git describe --tags --abbrev=0 --match 'v*' "$sha^" 2>/dev/null || true)
  range=${prev:+$prev..}$sha
  apps=$(git log --first-parent --format='%s%n%b%x1e' "$range" |
    awk 'BEGIN { RS = "\036" } { sub(/^\n+/, ""); n = split($0, l, "\n"); for (i = 2; i <= n; i++) if (l[i] ~ /^For apps: /) print "- " l[1] ": " substr(l[i], 11) }')
  list=$(git log --first-parent --format='- %s' "$range")
  git tag -a "$tag" -m "blocks $tag @ $sha

For apps:
${apps:-Nothing to do: no change here alters what an app sees.}

Since ${prev:-the start}:
$list" "$sha"
  echo "release: tagged $tag"
fi
[ -z "$publish" ] || sh "$(dirname "$0")/publish.sh" "$tag"
