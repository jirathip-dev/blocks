#!/bin/sh
set -eu
cargo test --locked -p blocks-desktop -p blocks-desk
cargo test --locked -p blocks --test protocol --test behave
cargo build --locked -p blocks-desk
desk="${CARGO_TARGET_DIR:-target}/debug/blocks-desk"
t=crates/blocks-desk/tests/thai
for size in 390x844 1440x900; do
  for f in fixtures/blocks/*.json fixtures/stress/*-*.json; do
    k=$(basename "$f" .json)
    "$desk" --screen "$f" --size "$size" --check --out "shots/desktop/$size/$k"
    test -s "shots/desktop/$size/$k/$k.png"
  done
  "$desk" --screen "$t/screen.json" --font "$t/NotoSansThai-Regular.ttf" --size "$size" --check --out "shots/desktop/$size/thai"
  test -s "shots/desktop/$size/thai/screen.png"
done
perf="cargo test --release --locked -p blocks-desk --test perf"
$perf --no-run
cpus=$(getconf _NPROCESSORS_ONLN)
tries=0
while [ "$tries" -lt 30 ]; do
  load=$( (cat /proc/loadavg 2>/dev/null || /usr/sbin/sysctl -n vm.loadavg) | tr -d '{}' | awk '{print $1}')
  awk -v l="$load" -v c="$cpus" 'BEGIN { exit !(l * 2 <= c) }' && break
  echo "perf: host busy (load $load on $cpus cpus), waiting"
  tries=$((tries + 1))
  sleep 10
done
$perf -- --ignored --nocapture --test-threads=1
