#!/bin/sh
set -eu
. "$(dirname "$0")/fake.sh"
run "--crates v3.2" 3.2.0 3.2.0 || fail "--crates failed"
test "$(cat "$t/calls")" = "$want_crates" || fail "--crates published: $(cat "$t/calls" 2>/dev/null)"
if grep -qx npm "$t/tools"; then fail "--crates called npm: $(cat "$t/tools")"; fi
CRT=cio-short ID= run "--crates v3.2" 3.2.0 3.2.0 || fail "--crates with the auth action's token failed"
test "$(cat "$t/calls")" = "$(printf '%s\n' "$want_crates" | sed 1d)" || fail "--crates with a token exchanged or published: $(cat "$t/calls" 2>/dev/null)"
if grep -q cio-short "$t/out.log" "$t/err.log"; then fail "the crates.io token reached the log"; fi
unset CRT ID
echo 'HTTP 503 Service Unavailable' > "$t/once"
run "--crates v3.2" 3.2.0 3.2.0 || fail "transient failure not retried"
test "$(cat "$t/calls")" = "$want_crates" || fail "wrong retry order"
echo 'HTTP 403 Forbidden' > "$t/once"
if run "--crates v3.2" 3.2.0 3.2.0; then fail "retried a permission error"; fi
if run "--crates v3.2" 3.2.0 3.1.0; then fail "--crates bypassed version check"; fi
test ! -e "$t/tools" || fail "--crates mismatch called tools: $(cat "$t/tools")"
printf '{"name":"blocks-macros","vers":"3.2.0"}\n' > "$t/crate-blocks-macros"
printf '{"name":"blocks-core","vers":"3.2.0"}\n' > "$t/crate-blocks-core"
printf '{"name":"blocks-html","vers":"3.2.0"}\n' > "$t/crate-blocks-html"
printf '{"name":"blocks-guard","vers":"3.2.0"}\n' > "$t/crate-blocks-guard"
printf '{"name":"blocks","vers":"3.1.0"}\n{"name":"blocks","vers":"3.2.0"}\n' > "$t/crate-blocks"
printf '{"name":"blocks-desktop","vers":"3.2.0"}\n' > "$t/crate-blocks-desktop"
printf '{"name":"blocks-cli","vers":"3.1.0"}\n' > "$t/crate-blocks-cli"
run "--crates v3.2" 3.2.0 3.2.0 || fail "a partial publish failed"
test "$(cat "$t/calls")" = "exchange
cargo publish -p blocks-cli --locked --token cio-short" || fail "partial publish: $(cat "$t/calls" 2>/dev/null)"
grep -qx 'publish: blocks 3.2.0 is on crates.io already' "$t/out.log" || fail "no crates.io no-op line"
grep -qx 'publish: blocks-desktop 3.2.0 is on crates.io already' "$t/out.log" || fail "no blocks-desktop no-op line"
printf '{"errors":[{"detail":"No Trusted Publishing config found for repository `guyjrt/blocks`."}]}' > "$t/exchange-refused"
if run "--crates v3.2" 3.2.0 3.2.0; then fail "a refused token exchange published"; fi
test "$(cat "$t/calls")" = exchange || fail "a refused exchange still published: $(cat "$t/calls")"
grep -qx 'publish: crates.io refused the trusted-publishing token exchange: HTTP 403: {"errors":\[{"detail":"No Trusted Publishing config found for repository `guyjrt/blocks`."}\]}' "$t/err.log" || fail "no refused-exchange line"
if grep -q gitlab-jwt "$t/out.log" "$t/err.log"; then fail "the JWT reached the log"; fi
rm -f "$t/exchange-refused"
if ID= run "--crates v3.2" 3.2.0 3.2.0; then fail "a crate published with no ID token"; fi
test ! -e "$t/calls" || fail "no ID token still called: $(cat "$t/calls")"
grep -qx 'publish: no CARGO_REGISTRY_TOKEN or CRATES_IO_ID_TOKEN: crates.io publishes through Trusted Publishing from release.yml' "$t/err.log" || fail "no ID-token line"
echo "publish crates tests pass"
