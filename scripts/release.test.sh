#!/bin/sh
set -eu
here=$(cd "$(dirname "$0")/.." && pwd)
t=$(mktemp -d)
trap 'rm -rf "$t"' EXIT
export HOME="$t" GIT_CONFIG_NOSYSTEM=1 GIT_AUTHOR_NAME=t GIT_AUTHOR_EMAIL=t@t.test GIT_COMMITTER_NAME=t GIT_COMMITTER_EMAIL=t@t.test
mkdir -p "$t/bin" "$t/repo/crates/blocks-core/src"
for b in npm cargo; do
  printf '#!/bin/sh\ncase "$*" in\n"view "*) exit 1 ;;\n"run "*) cat "$FAKE/evals" ;;\n*) echo "%s $*" >> "$FAKE/calls" ;;\nesac\n' "$b" > "$t/bin/$b"
done
printf '#!/bin/sh\nexit 22\n' > "$t/bin/curl"
printf '9 cases, 0 failed\n' > "$t/evals"
chmod +x "$t/bin/npm" "$t/bin/cargo" "$t/bin/curl"
cd "$t/repo"
git init -q
printf 'pub const SCHEMA_VERSION: u8 = 3;\n' > crates/blocks-core/src/lib.rs
commit() {
  dv=${4:-=$1}
  printf '[workspace.package]\nversion = "%s"\nrepository = "https://github.com/jirathip-dev/blocks"\n\n[workspace.dependencies]\nblocks = { path = "crates/blocks", version = "%s" }\nblocks-macros = { path = "crates/blocks-macros", version = "=%s" }\n' "$1" "$dv" "$1" > Cargo.toml
  printf '{\n  "name": "@jirathip-dev/blocks",\n  "version": "%s",\n  "repository": {\n    "type": "git",\n    "url": "git+https://github.com/jirathip-dev/blocks.git"\n  },\n}\n' "${2:-$1}" > package.json
  git add -A
  git commit -q --allow-empty -m "$3"
}
run() {
  rm -f "$t/calls"
  FAKE="$t" PATH="$t/bin:$PATH" sh "$here/scripts/release.sh" "$@" > "$t/out.log" 2> "$t/err.log"
}
fail() { echo "$1" >&2; cat "$t/out.log" "$t/err.log" >&2; exit 1; }
commit 3.0.0 '' 'docs: a typo (#1)'
run || fail "the first check failed"
grep -qx "release: $(git rev-parse HEAD) would be tagged v3.0" "$t/out.log" || fail "the check named no tag"
test -z "$(git tag -l)" || fail "the check tagged"
run --tag || fail "the first release failed"
test "$(git tag -l)" = v3.0 || fail "first tag: $(git tag -l)"
test ! -e "$t/calls" || fail "the tag step published: $(cat "$t/calls")"
want="blocks v3.0 @ $(git rev-parse HEAD)

Skill evals: 9 of 9 pass (100%).

For apps:
Nothing to do: no change here alters what an app sees.

Since the start:
- docs: a typo (#1)"
test "$(git tag -l --format='%(contents)' v3.0)" = "$want" || fail "first notes: $(git tag -l --format='%(contents)' v3.0)"
run --tag || fail "a second run at a tagged commit failed"
test "$(git tag -l)" = v3.0 || fail "tagged twice: $(git tag -l)"
grep -q 'is tagged v3.0 already' "$t/out.log" || fail "no already-tagged line"
commit 3.0.0 '' "$(printf 'schema: a new field (#7)\n\nScreens may carry a badge.\nFor apps: nothing to do, the field is optional.')"
if run --tag; then fail "a version mismatch released"; fi
test "$(git tag -l)" = v3.0 || fail "a version mismatch tagged: $(git tag -l)"
grep -qx 'publish: v3.1 needs version 3.1.0; Cargo.toml has 3.0.0, package.json has 3.0.0' "$t/err.log" || fail "no mismatch line"
test ! -e "$t/calls" || fail "a mismatch published: $(cat "$t/calls")"
commit 3.1.0 3.0.0 'chore: bump Cargo.toml only (#8)'
if run; then fail "disagreeing manifests passed the check"; fi
commit 3.1.0 '' 'chore: release 3.1 (#9)'
printf 'ok a\nFAIL b: no `table`\n8 cases, 2 failed\n' > "$t/evals"
run --tag || fail "the second release failed"
want="blocks v3.1 @ $(git rev-parse HEAD)

Skill evals: 6 of 8 pass (75%).

For apps:
- schema: a new field (#7): nothing to do, the field is optional.

Since v3.0:
- chore: release 3.1 (#9)
- chore: bump Cargo.toml only (#8)
- schema: a new field (#7)"
test "$(git tag -l --format='%(contents)' v3.1)" = "$want" || fail "second notes: $(git tag -l --format='%(contents)' v3.1)"
commit 3.1.1 '' 'chore: release 3.1.1 (#10)'
run || fail "the patch check failed"
grep -qx "release: $(git rev-parse HEAD) would be tagged v3.1.1" "$t/out.log" || fail "the patch check named no v3.1.1"
run --tag || fail "the patch release failed"
test "$(git tag -l --points-at HEAD)" = v3.1.1 || fail "patch tag: $(git tag -l)"
printf 'evals.json: no such file\n' > "$t/evals"
commit 3.2.0 '' 'chore: release 3.2 (#11)'
run || fail "the minor check after a patch tag failed"
grep -qx "release: $(git rev-parse HEAD) would be tagged v3.2" "$t/out.log" || fail "a patch tag moved the next minor: $(cat "$t/out.log")"
if run --tag; then fail "a release with no eval result passed"; fi
test -z "$(git tag -l v3.2)" || fail "a release with no eval result tagged"
grep -qx 'release: the skill evals gave no result' "$t/err.log" || fail "no eval-result line"
commit 3.2.0 '' 'chore: stale blocks dep (#12)' '=3.1.1'
if run; then fail "a stale workspace.dependencies.blocks passed release.sh"; fi
grep -qx 'publish: Cargo.toml workspace.dependencies.blocks has =3.1.1, expected =3.2.0' "$t/err.log" || fail "no stale-dep line"
echo "release tests pass"
