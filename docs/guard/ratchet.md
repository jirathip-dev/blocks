# The guard: the ratchet

## The files

```
.blocks/guard.json               the config, by hand
.blocks/ignore/<fixture>.json    [{ "rule", "at", "reason" }], by hand; `at` exact or a prefix ending in "/*"
.blocks/baseline/<fixture>.json  { "guard", "known": [{ "rule", "at" }], "hatches": { "<type>": [{ "at", "reason" }] } }, written by --tighten; a hatch's reason by hand
```

An escape hatch is a block the guard sees only the fallback of: an `island`, a `web` view or an `app` block (a kind in
`kinds`). `--tighten` records each fixture's hatches by type and keeps each one's `reason`. With `--base`, a hatch
the base's fixture does not have fails `guard/hatch-grew` until its baseline entry has a `reason`, like an ignore.

## The ratchet

In scope, each error is ignored, known or new; a warning is printed and never fails. These fail too:
`guard/baseline-stale` (a baseline entry no longer found), `guard/unused-ignore` (an ignore that matches no
finding), and, with `--base`, `guard/baseline-grew` (a baseline gained an entry whose rule is not newer than base's
file) and `guard/hatch-grew` (a new escape hatch with no `reason`). Each one's fix is in
[the rule table](../../skill/blocks/rules.md).

A `render/` or `css/` entry or ignore goes stale only in a run with `--render`, and a tighten without it keeps them.
A stylesheet's finding is not baselined: it is new until the rule is fixed. A fixture new on the branch has no base
baseline, so it may record nothing: a new screen starts clean; one on base with no baseline there was clean at the
newest `guard` base's baselines record. A base with no
`.blocks/guard.json` is adopting, and its first baselines are taken as written. When a pin move brings a rule newer
than a fixture's baseline, `--tighten` may record that rule's findings once.
