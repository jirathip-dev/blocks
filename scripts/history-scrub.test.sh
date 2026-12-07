#!/bin/sh
set -eu
here=$(cd "$(dirname "$0")/.." && pwd)
t=$(mktemp -d)
trap 'rm -rf "$t"' EXIT
fail() { echo "$1" >&2; cat "$t/out.log" "$t/err.log" >&2 2>/dev/null || true; exit 1; }
export GIT_CONFIG_GLOBAL=/dev/null GIT_AUTHOR_NAME=A GIT_AUTHOR_EMAIL=a@example.com GIT_COMMITTER_NAME=A GIT_COMMITTER_EMAIL=a@example.com
u=Users h=home
names='Zorblax Foods
Q.Corp'
seed() {
  git init -q -b main "$t/$1"
  cd "$t/$1"
  printf 'made for Zorblax Foods\n' > app.md
  printf 'cd /%s/fakeuser/blocks\nsee /%s/user/x and /%s/me/x\n' "$u" "$u" "$h" > notes.md
  mkdir -p swift/out out
  printf 'q.corp at /%s/fakeuser/x\n' "$h" > swift/out/build.txt
  printf '/%s/fakeuser\n' "$u" > out/x.txt
  printf '/%s/fakeuser\n' "$u" > swift/manifest.pif
  git add -A
  git commit -q -m "start for zorblax foods in /$u/fakeuser/blocks"
  git tag v2.0
  printf 'Q.Corp ships\n' > app.md
  git commit -qam 'Q.Corp copy'
  git tag -a v2.1 -m 'v2.1 for ZORBLAX FOODS'
  git rm -q -r swift/out
  git commit -qm 'drop build output'
  git tag v2.2
  cd "$here"
}
scan() {
  git -C "$1" rev-list --objects --all | cut -d' ' -f1 | git -C "$1" cat-file --batch > "$t/all"
  if grep -a -i -q -e 'zorblax foods' -e 'q\.corp' -e "/$u/fakeuser" -e "/$h/fakeuser" "$t/all"; then
    fail "a private name or home path is left in $1"
  fi
}
seed src
git clone -q --mirror "$t/src" "$t/m"
for tag in v2.0 v2.1 v2.2; do echo "$tag $(git -C "$t/m" rev-parse "$tag^{commit}")"; done > "$t/old"
DROVER_PRIVATE_NAMES="$names" sh "$here/scripts/history-scrub.sh" "$t/m" > "$t/out.log" 2> "$t/err.log" || fail "the scrub failed"
scan "$t/m"
while read -r tag old; do
  new=$(git -C "$t/m" rev-parse "$tag^{commit}")
  [ "$new" != "$old" ] || fail "$tag was not moved"
  grep -qx "history-scrub: $tag $old -> $new" "$t/out.log" || fail "no old -> new line for $tag"
done < "$t/old"
test "$(git -C "$t/m" tag -l)" = 'v2.0
v2.1
v2.2' || fail "tag names changed: $(git -C "$t/m" tag -l)"
test "$(git -C "$t/m" cat-file -t v2.1)" = tag || fail "v2.1 is no longer annotated"
test -z "$(git -C "$t/m" log --all --format=%H -- swift/out out swift/manifest.pif)" || fail "build output is left in history"
test "$(git -C "$t/m" show v2.1:app.md)" = 'client ships' || fail "v2.1 app.md: $(git -C "$t/m" show v2.1:app.md)"
test "$(git -C "$t/m" log -1 --format=%s v2.0)" = "start for client in /$u/user/blocks" || fail "v2.0 message: $(git -C "$t/m" log -1 --format=%s v2.0)"
git -C "$t/m" show v2.0:notes.md | grep -qx "see /$u/user/x and /$h/me/x" || fail "the placeholders changed"
grep -qx 'history-scrub: 0 hit(s) in the rewritten history; names are never printed' "$t/out.log" || fail "no clean-check line"
if grep -a -i -q -e zorblax -e 'q\.corp' "$t/out.log" "$t/err.log"; then fail "a private name was printed"; fi
head=$(git -C "$t/src" rev-parse HEAD)
if DROVER_PRIVATE_NAMES="$names" sh "$here/scripts/history-scrub.sh" "$t/src" > "$t/out.log" 2> "$t/err.log"; then fail "a working checkout was scrubbed"; fi
test "$(git -C "$t/src" rev-parse HEAD)" = "$head" || fail "the working checkout was rewritten"
git clone -q --mirror "$t/src" "$t/m2"
if DROVER_PRIVATE_NAMES= sh "$here/scripts/history-scrub.sh" "$t/m2" > "$t/out.log" 2> "$t/err.log"; then fail "a scrub ran with no names"; fi
grep -qx 'history-scrub: set DROVER_PRIVATE_NAMES, one private name a line' "$t/err.log" || fail "no names line"
printf 'more\n' >> "$t/src/notes.md"
GIT_AUTHOR_NAME='Zorblax Foods' git -C "$t/src" commit -qam 'by a client'
git clone -q --mirror "$t/src" "$t/m3"
if DROVER_PRIVATE_NAMES="$names" sh "$here/scripts/history-scrub.sh" "$t/m3" > "$t/out.log" 2> "$t/err.log"; then fail "a name left in an author passed the check"; fi
grep -q '^history-scrub: private-name #1 in commit [0-9a-f]\{7\}$' "$t/out.log" || fail "no hit line for the author"
echo "history-scrub tests pass"
