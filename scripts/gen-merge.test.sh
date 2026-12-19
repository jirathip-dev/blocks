#!/bin/sh
set -eu
here=$(cd "$(dirname "$0")/.." && pwd)
grep -qx 'git config merge.generated.driver true' "$here/scripts/gen.sh" || { echo "scripts/gen.sh does not set the generated merge driver" >&2; exit 1; }
t=$(mktemp -d)
trap 'rm -rf "$t"' EXIT
cd "$t"
git init -q -b staging
git config user.name gen-merge
git config user.email gen-merge@example.invalid
git config merge.generated.driver true
cp "$here/.gitattributes" .gitattributes
mkdir -p web/dist web/src/gen src
gen() { cat src/*.txt > web/dist/blocks.js; cp web/dist/blocks.js web/dist/blocks.css; cp web/dist/blocks.js web/src/gen/scoped.css; }
stale() { gen; test -n "$(git status --porcelain)"; }
printf 'a\n' > src/a.txt
printf 'b\n' > src/b.txt
gen
git add -A
git commit -qm base
git checkout -qb pr
printf 'a from pr\n' > src/a.txt
gen
git commit -qam pr
git checkout -q staging
printf 'b from staging\n' > src/b.txt
gen
git commit -qam staging
git checkout -q pr
git merge -q --no-edit staging > merge.log 2>&1 || { cat merge.log >&2; echo "merging staging into pr conflicted" >&2; exit 1; }
rm merge.log
if grep -q '^<<<<<<<' web/dist/blocks.js web/dist/blocks.css web/src/gen/scoped.css; then echo "a generated file has a conflict marker" >&2; exit 1; fi
stale || { echo "the stale-generated check passed on a merge that was not regenerated" >&2; exit 1; }
git commit -qam regen
if stale; then echo "the stale-generated check failed after regenerating" >&2; exit 1; fi
test "$(cat web/dist/blocks.js)" = "$(printf 'a from pr\nb from staging')" || { echo "regenerated blocks.js is not both sides: $(cat web/dist/blocks.js)" >&2; exit 1; }
echo "gen-merge tests pass"
