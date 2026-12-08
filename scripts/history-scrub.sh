#!/bin/sh
set -eu
repo=${1:-}
[ "$#" -eq 1 ] && [ -n "$repo" ] || { echo "usage: history-scrub.sh <fresh mirror clone>" >&2; exit 2; }
if [ "$(git -C "$repo" rev-parse --is-bare-repository 2>/dev/null)" != true ] ||
  [ "$(git -C "$repo" config --bool remote.origin.mirror 2>/dev/null)" != true ]; then
  echo "history-scrub: $repo is no fresh mirror clone: run it on git clone --mirror <forge> <dir>, never the forge or a checkout" >&2
  exit 2
fi
names=$(printf '%s\n' "${DROVER_PRIVATE_NAMES:-}" | sed 's/^[[:space:]]*//; s/[[:space:]]*$//; /^$/d')
[ -n "$names" ] || { echo "history-scrub: set DROVER_PRIVATE_NAMES, one private name a line" >&2; exit 2; }
t=$(mktemp -d)
trap 'rm -rf "$t"' EXIT
git -C "$repo" for-each-ref --sort=v:refname --format='%(refname:short)' refs/tags > "$t/tags"
while read -r tag; do
  printf '%s %s\n' "$tag" "$(git -C "$repo" rev-parse "$tag^{commit}")"
done < "$t/tags" > "$t/old"
a='A-Za-z0-9_\x80-\xff'
{
  printf 'regex:(?i)(/(?:users|home)/)(?!(?:user|me)(?![%s]))[%s][%s.-]*==>\\1user\n' "$a" "$a" "$a"
  printf '%s\n' "$names" | sed 's/[][\\.^$*+?(){}|/-]/\\&/g' |
    sed 's/^/regex:(?i)(?<![A-Za-z0-9])/; s/$/(?![A-Za-z0-9])==>client/'
} > "$t/expressions"
set --
for p in out debug .lock .buildSystem_debug CACHEDIR.TAG manifest.pif workspace-state.json; do
  set -- "$@" --path "$p" --path "swift/$p"
done
git -C "$repo" filter-repo --invert-paths "$@" --replace-text "$t/expressions" --replace-message "$t/expressions"
while read -r tag old; do
  echo "history-scrub: $tag $old -> $(git -C "$repo" rev-parse "$tag^{commit}")"
done < "$t/old"
git -C "$repo" rev-list --objects --all | cut -d' ' -f1 | git -C "$repo" cat-file --batch |
  NAMES="$names" python3 -c '
import os, re, sys
edge = r"(?![^\W_])"
pats = [("home-path", re.compile(r"/(?:users|home)/(?!(?:user|me)(?!\w))\w"))]
for i, n in enumerate(os.environ["NAMES"].splitlines(), 1):
    pats.append((f"private-name #{i}", re.compile(r"(?<![^\W_])" + re.escape(n.lower()) + edge)))
inp, hits = sys.stdin.buffer, 0
while head := inp.readline():
    sha, kind, size = head.split()
    text = inp.read(int(size)).decode("utf-8", "replace").lower()
    inp.read(1)
    for name, p in pats:
        if p.search(text):
            hits += 1
            print(f"history-scrub: {name} in {kind.decode()} {sha.decode()[:7]}")
print(f"history-scrub: {hits} hit(s) in the rewritten history; names are never printed")
sys.exit(1 if hits else 0)
'
