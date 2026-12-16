#!/bin/sh
set -eu
usage() {
  echo "usage: publish.sh [--check] [--npm|--crates] [v<S>.<n>[.<p>]]" >&2
  exit 2
}
check=
target=
while [ $# -gt 0 ]; do
  case $1 in
  --check) check=1 ;;
  --npm) [ -z "$target" ] || usage; target=npm ;;
  --crates) [ -z "$target" ] || usage; target=crates ;;
  -*) usage ;;
  *) break ;;
  esac
  shift
done
[ $# -le 1 ] || usage
tag=${1:-}
cargo_v=$(sed -n '/^\[workspace\.package\]/,/^\[/s/^version = "\(.*\)"$/\1/p' Cargo.toml)
npm_v=$(sed -n 's/^  "version": "\(.*\)",$/\1/p' package.json)
cargo_repo=$(sed -n '/^\[workspace\.package\]/,/^\[/s/^repository = "\(.*\)"$/\1/p' Cargo.toml)
npm_repo=$(sed -n '/^  "repository": {$/,/^  }/s/^    "url": "\(.*\)"$/\1/p' package.json)
check_repo() {
  [ -n "$cargo_repo" ] && [ "$npm_repo" = "git+$cargo_repo.git" ] || {
    echo "publish: package.json repository.url is ${npm_repo:-missing}, Cargo.toml repository is ${cargo_repo:-missing}: provenance needs git+<Cargo.toml repository>.git" >&2
    exit 1
  }
}
check_deps() {
  bad_dep=$(awk -v want="=$1" '
    /^\[/ { in_deps = ($0 == "[workspace.dependencies]"); next }
    in_deps && !/^[[:space:]]*#/ && /path[[:space:]]*=[[:space:]]*"crates\// {
      name = $1
      sub(/[[:space:]]*=.*/, "", name)
      v = ""
      if (match($0, /version[[:space:]]*=[[:space:]]*"[^"]*"/)) {
        v = substr($0, RSTART, RLENGTH)
        sub(/^version[[:space:]]*=[[:space:]]*"/, "", v)
        sub(/"$/, "", v)
      }
      if (v != want) {
        printf "%s has %s, expected %s\n", name, (v == "" ? "no version" : v), want
        exit 1
      }
    }
  ' Cargo.toml) || {
    echo "publish: Cargo.toml workspace.dependencies.$bad_dep" >&2
    exit 1
  }
}
if [ -z "$tag" ]; then
  [ -n "$check" ] || usage
  [ -n "$cargo_v" ] && [ "$cargo_v" = "$npm_v" ] || { echo "publish: Cargo.toml has ${cargo_v:-no version}, package.json has ${npm_v:-no version}: one version everywhere" >&2; exit 1; }
  check_deps "$cargo_v"
  check_repo
  echo "publish: Cargo.toml and package.json carry $cargo_v"
  exit 0
fi
case $tag in
v[0-9]*.[0-9]*.[0-9]*) want=${tag#v} ;;
v[0-9]*.[0-9]*) want=${tag#v}.0 ;;
*) echo "publish: $tag is no v<S>.<n>[.<p>] tag" >&2; exit 2 ;;
esac
if [ "$cargo_v" != "$want" ] || [ "$npm_v" != "$want" ]; then
  echo "publish: $tag needs version $want; Cargo.toml has ${cargo_v:-no version}, package.json has ${npm_v:-no version}" >&2
  exit 1
fi
check_deps "$want"
check_repo
[ -z "$check" ] || exit 0
if [ -z "$target" ] || [ "$target" = npm ]; then
  name=$(sed -n 's/^  "name": "\(.*\)",$/\1/p' package.json)
  if [ "$(npm view "$name@$want" version 2>/dev/null || true)" = "$want" ]; then
    echo "publish: $name@$want is on npm already"
  else
    npm publish --access public
  fi
fi
if [ -z "$target" ] || [ "$target" = crates ]; then
  token=${CARGO_REGISTRY_TOKEN:-}
  for c in blocks-macros blocks blocks-desktop blocks-cli; do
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
fi
echo "publish: $tag done"
