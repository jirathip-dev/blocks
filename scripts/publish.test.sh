#!/bin/sh
set -eu
here=$(cd "$(dirname "$0")/.." && pwd)
t=$(mktemp -d)
trap 'rm -rf "$t"' EXIT
mkdir -p "$t/bin"
cat > "$t/bin/npm" <<'NPM'
#!/bin/sh
echo npm >> "$FAKE/tools"
case "$*" in
"view @jirathip-dev/blocks@"*" version") cat "$FAKE/npm-has" 2>/dev/null || { echo "npm error code E404" >&2; exit 1; } ;;
"publish --access public") echo "npm $*" >> "$FAKE/calls" ;;
*) echo "fake npm: $*" >&2; exit 1 ;;
esac
NPM
cat > "$t/bin/cargo" <<'CARGO'
#!/bin/sh
echo cargo >> "$FAKE/tools"
case "$*" in
"publish -p blocks-macros --locked --token cio-short" | "publish -p blocks --locked --token cio-short" | "publish -p blocks-desktop --locked --token cio-short" | "publish -p blocks-cli --locked --token cio-short") echo "cargo $*" >> "$FAKE/calls" ;;
*) echo "fake cargo: $*" >&2; exit 1 ;;
esac
CARGO
cat > "$t/bin/curl" <<'CURL'
#!/bin/sh
echo curl >> "$FAKE/tools"
case "$*" in
"-sfL https://index.crates.io/bl/oc/blocks-macros") cat "$FAKE/crate-blocks-macros" 2>/dev/null || exit 22 ;;
"-sfL https://index.crates.io/bl/oc/blocks") cat "$FAKE/crate-blocks" 2>/dev/null || exit 22 ;;
"-sfL https://index.crates.io/bl/oc/blocks-desktop") cat "$FAKE/crate-blocks-desktop" 2>/dev/null || exit 22 ;;
"-sfL https://index.crates.io/bl/oc/blocks-cli") cat "$FAKE/crate-blocks-cli" 2>/dev/null || exit 22 ;;
"-sS -A blocks-publish (github.com/jirathip-dev/blocks) -w \n%{http_code} -X POST -H Content-Type: application/json -d {\"jwt\":\"gitlab-jwt\"} https://crates.io/api/v1/trusted_publishing/tokens") echo "exchange" >> "$FAKE/calls"; if [ -e "$FAKE/exchange-refused" ]; then cat "$FAKE/exchange-refused"; printf '\n403'; else printf '{"token":"cio-short"}\n200'; fi ;;
*) echo "fake curl: $*" >&2; exit 1 ;;
esac
CURL
chmod +x "$t/bin/npm" "$t/bin/cargo" "$t/bin/curl"
run() {
  rm -f "$t/calls" "$t/tools"
  bv=${4-=$2}
  mv=${5-=$2}
  rurl=${6-git+https://github.com/jirathip-dev/blocks.git}
  bline="blocks = { path = \"crates/blocks\", version = \"$bv\" }"
  [ "$bv" != NONE ] || bline='blocks = { path = "crates/blocks" }'
  printf '[workspace]\nmembers = ["crates/*"]\n\n[workspace.package]\nversion = "%s"\nedition = "2021"\nrepository = "https://github.com/jirathip-dev/blocks"\n\n[workspace.lints.rust]\nversion = "9.9.9"\n\n[workspace.dependencies]\n%s\nblocks-macros = { path = "crates/blocks-macros", version = "%s" }\nserde = "1"\n' "$2" "$bline" "$mv" > "$t/Cargo.toml"
  printf '{\n  "name": "@jirathip-dev/blocks",\n  "version": "%s",\n  "repository": {\n    "type": "git",\n    "url": "%s"\n  },\n  "type": "module"\n}\n' "$3" "$rurl" > "$t/package.json"
  (cd "$t" && FAKE="$t" CARGO_REGISTRY_TOKEN="${CRT-}" CRATES_IO_ID_TOKEN="${ID-gitlab-jwt}" PATH="$t/bin:$PATH" sh "$here/scripts/publish.sh" $1 > "$t/out.log" 2> "$t/err.log")
}
fail() { echo "$1" >&2; cat "$t/out.log" "$t/err.log" >&2; exit 1; }
rm -f "$t/npm-has" "$t/crate-blocks-macros" "$t/crate-blocks" "$t/crate-blocks-desktop" "$t/crate-blocks-cli"
run v3.2 3.2.0 3.2.0 || fail "a fresh v3.2 failed"
want='npm publish --access public
exchange
cargo publish -p blocks-macros --locked --token cio-short
cargo publish -p blocks --locked --token cio-short
cargo publish -p blocks-desktop --locked --token cio-short
cargo publish -p blocks-cli --locked --token cio-short'
test "$(cat "$t/calls")" = "$want" || fail "fresh v3.2 published: $(cat "$t/calls" 2>/dev/null)"
run v2.10 2.10.0 2.10.0 || fail "v2.10 is 2.10.0"
run "--check v3.0.1" 3.0.1 3.0.1 || fail "v3.0.1 is 3.0.1"
if run "--check v3.0.1" 3.0.0 3.0.0; then fail "a 3.0.0 passed v3.0.1"; fi
grep -qx 'publish: v3.0.1 needs version 3.0.1; Cargo.toml has 3.0.0, package.json has 3.0.0' "$t/err.log" || fail "patch mismatch line"
printf '3.2.0\n' > "$t/npm-has"
printf '{"name":"blocks-macros","vers":"3.2.0"}\n' > "$t/crate-blocks-macros"
printf '{"name":"blocks","vers":"3.1.0"}\n{"name":"blocks","vers":"3.2.0"}\n' > "$t/crate-blocks"
printf '{"name":"blocks-desktop","vers":"3.2.0"}\n' > "$t/crate-blocks-desktop"
printf '{"name":"blocks-cli","vers":"3.1.0"}\n' > "$t/crate-blocks-cli"
run v3.2 3.2.0 3.2.0 || fail "a partial publish failed"
test "$(cat "$t/calls")" = "exchange
cargo publish -p blocks-cli --locked --token cio-short" || fail "partial publish: $(cat "$t/calls" 2>/dev/null)"
grep -qx 'publish: @jirathip-dev/blocks@3.2.0 is on npm already' "$t/out.log" || fail "no npm no-op line"
grep -qx 'publish: blocks 3.2.0 is on crates.io already' "$t/out.log" || fail "no crates.io no-op line"
grep -qx 'publish: blocks-desktop 3.2.0 is on crates.io already' "$t/out.log" || fail "no blocks-desktop no-op line"
printf '{"errors":[{"detail":"No Trusted Publishing config found for repository `guyjrt/blocks`."}]}' > "$t/exchange-refused"
if run v3.2 3.2.0 3.2.0; then fail "a refused token exchange published"; fi
test "$(cat "$t/calls")" = exchange || fail "a refused exchange still published: $(cat "$t/calls")"
grep -qx 'publish: crates.io refused the trusted-publishing token exchange: HTTP 403: {"errors":\[{"detail":"No Trusted Publishing config found for repository `guyjrt/blocks`."}\]}' "$t/err.log" || fail "no refused-exchange line"
if grep -q gitlab-jwt "$t/out.log" "$t/err.log"; then fail "the JWT reached the log"; fi
rm -f "$t/exchange-refused"
if ID= run v3.2 3.2.0 3.2.0; then fail "a crate published with no ID token"; fi
test ! -e "$t/calls" || fail "no ID token still called: $(cat "$t/calls")"
grep -qx 'publish: no CARGO_REGISTRY_TOKEN or CRATES_IO_ID_TOKEN: crates.io publishes through Trusted Publishing from release.yml' "$t/err.log" || fail "no ID-token line"
printf '{"name":"blocks-cli","vers":"3.2.0"}\n' > "$t/crate-blocks-cli"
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
rm -f "$t/npm-has" "$t/crate-blocks-macros" "$t/crate-blocks" "$t/crate-blocks-desktop" "$t/crate-blocks-cli"
if ID= run "--npm v3.2" 3.2.0 3.2.0 =3.2.0 =3.2.0 ""; then fail "--npm published with no repository.url"; fi
test ! -e "$t/tools" || fail "--npm with no repository.url called tools: $(cat "$t/tools")"
ID= run "--npm v3.2" 3.2.0 3.2.0 || fail "--npm with empty CRATES_IO_ID_TOKEN failed"
test "$(cat "$t/calls")" = "npm publish --access public" || fail "--npm published: $(cat "$t/calls" 2>/dev/null)"
if grep -qx curl "$t/tools" || grep -qx cargo "$t/tools"; then fail "--npm called curl or cargo: $(cat "$t/tools")"; fi
if ID= run "--npm v3.2" 3.1.0 3.2.0; then fail "--npm bypassed version check"; fi
test ! -e "$t/tools" || fail "--npm mismatch called tools: $(cat "$t/tools")"
unset ID
run "--crates v3.2" 3.2.0 3.2.0 || fail "--crates failed"
want_crates='exchange
cargo publish -p blocks-macros --locked --token cio-short
cargo publish -p blocks --locked --token cio-short
cargo publish -p blocks-desktop --locked --token cio-short
cargo publish -p blocks-cli --locked --token cio-short'
test "$(cat "$t/calls")" = "$want_crates" || fail "--crates published: $(cat "$t/calls" 2>/dev/null)"
if grep -qx npm "$t/tools"; then fail "--crates called npm: $(cat "$t/tools")"; fi
CRT=cio-short ID= run "--crates v3.2" 3.2.0 3.2.0 || fail "--crates with the auth action's token failed"
test "$(cat "$t/calls")" = "$(printf '%s\n' "$want_crates" | sed 1d)" || fail "--crates with a token exchanged or published: $(cat "$t/calls" 2>/dev/null)"
if grep -q cio-short "$t/out.log" "$t/err.log"; then fail "the crates.io token reached the log"; fi
if run "--crates v3.2" 3.2.0 3.1.0; then fail "--crates bypassed version check"; fi
test ! -e "$t/tools" || fail "--crates mismatch called tools: $(cat "$t/tools")"
usage='usage: publish.sh [--check] [--npm|--crates] [v<S>.<n>[.<p>]]'
for bad in "--npm --crates v3.2" "--crates --npm v3.2" "--bogus v3.2" "--npm"; do
  rc=0
  run "$bad" 3.2.0 3.2.0 || rc=$?
  test "$rc" -eq 2 || fail "$bad exited $rc, expected 2"
  grep -Fxq "$usage" "$t/err.log" || fail "$bad usage line: $(cat "$t/err.log")"
  test ! -e "$t/tools" || fail "$bad called tools: $(cat "$t/tools")"
done
echo "publish tests pass"
