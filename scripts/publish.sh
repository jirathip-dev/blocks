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
[ -n "$tag" ] || [ -n "$check" ] || usage
here=$(dirname "$0")/publish
. "$here/version.sh"
[ -z "$check" ] || exit 0
[ "$target" = crates ] || sh "$here/npm.sh" "$want"
[ "$target" = npm ] || sh "$here/crates.sh" "$want"
echo "publish: $tag done"
