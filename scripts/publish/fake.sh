here=$(cd "$(dirname "$0")/../.." && pwd)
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
if [ -f "$FAKE/once" ]; then
  cat "$FAKE/once" >&2
  rm "$FAKE/once"
  exit 1
fi
case "$*" in
"publish -p blocks-macros --locked --token cio-short" | "publish -p blocks-core --locked --token cio-short" | "publish -p blocks-html --locked --token cio-short" | "publish -p blocks-guard --locked --token cio-short" | "publish -p blocks --locked --token cio-short" | "publish -p blocks-desktop --locked --token cio-short" | "publish -p blocks-cli --locked --token cio-short") echo "cargo $*" >> "$FAKE/calls" ;;
*) echo "fake cargo: $*" >&2; exit 1 ;;
esac
CARGO
cat > "$t/bin/curl" <<'CURL'
#!/bin/sh
echo curl >> "$FAKE/tools"
case "$*" in
"-sfL https://index.crates.io/bl/oc/blocks-macros") cat "$FAKE/crate-blocks-macros" 2>/dev/null || exit 22 ;;
"-sfL https://index.crates.io/bl/oc/blocks-core") cat "$FAKE/crate-blocks-core" 2>/dev/null || exit 22 ;;
"-sfL https://index.crates.io/bl/oc/blocks-html") cat "$FAKE/crate-blocks-html" 2>/dev/null || exit 22 ;;
"-sfL https://index.crates.io/bl/oc/blocks-guard") cat "$FAKE/crate-blocks-guard" 2>/dev/null || exit 22 ;;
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
want_crates='exchange
cargo publish -p blocks-macros --locked --token cio-short
cargo publish -p blocks-core --locked --token cio-short
cargo publish -p blocks-html --locked --token cio-short
cargo publish -p blocks-guard --locked --token cio-short
cargo publish -p blocks --locked --token cio-short
cargo publish -p blocks-desktop --locked --token cio-short
cargo publish -p blocks-cli --locked --token cio-short'
published() {
  printf '3.2.0\n' > "$t/npm-has"
  for c in blocks-macros blocks-core blocks-html blocks-guard blocks blocks-desktop blocks-cli; do printf '{"name":"%s","vers":"3.2.0"}\n' "$c" > "$t/crate-$c"; done
}
