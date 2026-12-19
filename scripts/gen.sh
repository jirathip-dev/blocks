#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
git config merge.generated.driver true
sh scripts/web-install.sh
ls web/dist/*.js >/dev/null 2>&1 || npm --prefix web run build
cargo run -q --locked -p blocks --features schema --bin blocks-codegen kinds
cargo run -q --locked -p blocks --features schema --bin blocks-codegen
npm --prefix web run build
nextest=${NEXTEST:-$(command -v cargo-nextest 2>/dev/null || ls -t "${XDG_CACHE_HOME:-$HOME/.cache}"/gatekeeper/tools/*/cargo-nextest 2>/dev/null | head -n 1 || true)}
run() {
  if [ -n "$nextest" ]; then
    BLOCKS_GEN=1 "$nextest" nextest run "$@"
  else
    BLOCKS_GEN=1 cargo nextest run "$@"
  fi
}
run --locked -p blocks --test sim --test protocol --test all -E 'test(=the_generated_fixtures_are_the_fixed_seeds_and_expressions) | test(=prop::the_generated_corpus_is_the_fixed_seeds) | test(=gesture::the_generated_sim_is_the_machine_on_the_fixed_seeds) | test(=check::generated_cases_are_the_crates_faults) | test(=fixtures::every_kind_has_a_stress_row_and_each_variant_is_its_file_and_valid) | test(=theme_css::css_writes_each_fixtures_css_file_for_the_default_pair_and_each_scheme_in_its_mode) | test(=theme_brand::the_goldens_are_what_css_and_json_write) | test(=plot::generated_stream_is_what_push_and_diff_write) | test(=terminal::generated_stream_is_what_diff_writes)'
run --locked --manifest-path demo/client/Cargo.toml -E 'test(generated)'
