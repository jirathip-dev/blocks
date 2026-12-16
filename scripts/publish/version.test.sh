#!/bin/sh
set -eu
. "$(dirname "$0")/fake.sh"
run v3.2 3.2.0 3.2.0 || fail "a fresh v3.2 failed"
test "$(cat "$t/calls")" = "npm publish --access public
$want_crates" || fail "fresh v3.2 published: $(cat "$t/calls" 2>/dev/null)"
grep -qx 'publish: v3.2 done' "$t/out.log" || fail "no done line"
run v2.10 2.10.0 2.10.0 || fail "v2.10 is 2.10.0"
run "--check v3.0.1" 3.0.1 3.0.1 || fail "v3.0.1 is 3.0.1"
if run "--check v3.0.1" 3.0.0 3.0.0; then fail "a 3.0.0 passed v3.0.1"; fi
grep -qx 'publish: v3.0.1 needs version 3.0.1; Cargo.toml has 3.0.0, package.json has 3.0.0' "$t/err.log" || fail "patch mismatch line"
published
run v3.2 3.2.0 3.2.0 || fail "an already-published v3.2 failed"
test ! -e "$t/calls" || fail "an already-published v3.2 published: $(cat "$t/calls")"
if run v3.2 3.1.0 3.2.0; then fail "a Cargo.toml at 3.1.0 published v3.2"; fi
test ! -e "$t/calls" || fail "a mismatch published: $(cat "$t/calls")"
grep -qx 'publish: v3.2 needs version 3.2.0; Cargo.toml has 3.1.0, package.json has 3.2.0' "$t/err.log" || fail "mismatch line"
if run v3.2 3.2.0 3.2.1; then fail "a package.json at 3.2.1 published v3.2"; fi
grep -qx 'publish: v3.2 needs version 3.2.0; Cargo.toml has 3.2.0, package.json has 3.2.1' "$t/err.log" || fail "npm mismatch line"
run --check 3.2.0 3.2.0 || fail "agreeing manifests failed the check"
test ! -e "$t/calls" || fail "the check published: $(cat "$t/calls")"
if run --check 3.2.0 3.1.0; then fail "disagreeing manifests passed the check"; fi
grep -qx 'publish: Cargo.toml has 3.2.0, package.json has 3.1.0: one version everywhere' "$t/err.log" || fail "disagree line"
if run --check 3.2.0 3.2.0 =3.1.0; then fail "a mismatched workspace.dependencies.blocks passed --check"; fi
grep -qx 'publish: Cargo.toml workspace.dependencies.blocks has =3.1.0, expected =3.2.0' "$t/err.log" || fail "blocks dep mismatch line"
if run "--check v3.2" 3.2.0 3.2.0 =3.2.0 =3.1.0; then fail "a mismatched workspace.dependencies.blocks-macros passed --check tag"; fi
grep -qx 'publish: Cargo.toml workspace.dependencies.blocks-macros has =3.1.0, expected =3.2.0' "$t/err.log" || fail "blocks-macros dep mismatch line"
if run --check 3.2.0 3.2.0 3.2.0; then fail "a non-exact workspace.dependencies.blocks passed --check"; fi
grep -qx 'publish: Cargo.toml workspace.dependencies.blocks has 3.2.0, expected =3.2.0' "$t/err.log" || fail "non-exact dep line"
if run --check 3.2.0 3.2.0 NONE; then fail "a versionless workspace.dependencies.blocks passed --check"; fi
grep -qx 'publish: Cargo.toml workspace.dependencies.blocks has no version, expected =3.2.0' "$t/err.log" || fail "versionless dep line"
if run --check 3.2.0 3.2.0 =3.2.0 =3.2.0 git+https://gitlab.com/guyjrt/blocks.git; then fail "a GitLab repository.url passed --check"; fi
grep -qx 'publish: package.json repository.url is git+https://gitlab.com/guyjrt/blocks.git, Cargo.toml repository is https://github.com/jirathip-dev/blocks: provenance needs git+<Cargo.toml repository>.git' "$t/err.log" || fail "repository mismatch line"
usage='usage: publish.sh [--check] [--npm|--crates] [v<S>.<n>[.<p>]]'
for bad in "--npm --crates v3.2" "--crates --npm v3.2" "--bogus v3.2" "--npm"; do
  rc=0
  run "$bad" 3.2.0 3.2.0 || rc=$?
  test "$rc" -eq 2 || fail "$bad exited $rc, expected 2"
  grep -Fxq "$usage" "$t/err.log" || fail "$bad usage line: $(cat "$t/err.log")"
  test ! -e "$t/tools" || fail "$bad called tools: $(cat "$t/tools")"
done
echo "publish version tests pass"
