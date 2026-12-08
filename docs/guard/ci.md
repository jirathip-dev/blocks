# The guard: CI

```yaml
- name: "blocks check: the lint and the ratchet on the changed screens"
  run: just blocks check --base "origin/${{ github.base_ref }}" --format sarif --out guard.sarif
```

This repo checks itself: `.blocks/guard.json` points at `fixtures/screens/` and `fixtures/guard/ok/`, `just guard`
runs in `just check`, and the `ci` job runs it with `BASE=HEAD^1` on a pull request. The `guard` pipeline (`pipelines/guard.toml`) sweeps every fixture
with `--all --render` each night on macOS, the WebKit the committed baselines were drawn in, then walks them with
`--explore` for ten minutes from the day number as the seed; the run keeps `shots/` with its `steps.json`.
