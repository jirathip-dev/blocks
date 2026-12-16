#!/bin/sh
set -eu
. "$(dirname "$0")/fake.sh"
if ID= run "--npm v3.2" 3.2.0 3.2.0 =3.2.0 =3.2.0 ""; then fail "--npm published with no repository.url"; fi
test ! -e "$t/tools" || fail "--npm with no repository.url called tools: $(cat "$t/tools")"
ID= run "--npm v3.2" 3.2.0 3.2.0 || fail "--npm with empty CRATES_IO_ID_TOKEN failed"
test "$(cat "$t/calls")" = "npm publish --access public" || fail "--npm published: $(cat "$t/calls" 2>/dev/null)"
if grep -qx curl "$t/tools" || grep -qx cargo "$t/tools"; then fail "--npm called curl or cargo: $(cat "$t/tools")"; fi
if ID= run "--npm v3.2" 3.1.0 3.2.0; then fail "--npm bypassed version check"; fi
test ! -e "$t/tools" || fail "--npm mismatch called tools: $(cat "$t/tools")"
printf '3.2.0\n' > "$t/npm-has"
run "--npm v3.2" 3.2.0 3.2.0 || fail "an npm already published failed"
test ! -e "$t/calls" || fail "an npm already published published: $(cat "$t/calls")"
grep -qx 'publish: @jirathip-dev/blocks@3.2.0 is on npm already' "$t/out.log" || fail "no npm no-op line"
echo "publish npm tests pass"
