# Design recipe: blocks

A design lane on this repo follows this recipe in place of drover's default medium.

## Medium

HTML mockups drawn by Blocks' own renderer: each screen is a Blocks screen JSON, drawn by the repo's shot harness
(`web/shot/cli.ts`, WebKit) from `web/dist`. No hand-written HTML or page CSS; a part Blocks cannot draw yet is drawn
as the nearest existing blocks and marked "⚠ STAND-IN" in the image and the README.

## Folder

`docs/design/<slug>/`:

- `screens/<name>.json`: one Blocks screen per image.
- `clean.css`: the look, written by the render step below (not by hand).
- `<name>-<scheme>-<size>.png`: the renders (drover moves them to the `design` branch at handoff).
- `README.md`: what lands on the issue branch.

## Look

- Every new mockup wears `clean` (`site/looks.json`, key `clean`): its scheme pair and its style, nothing else.
- Light only, unless the issue asks for dark too; then each screen is drawn in both schemes.
- Once #924 has landed (`surface: glass` on the clean look), draw with `surface: glass`: in the render step pass
  `{ ...l.style, surface: "glass" }` in place of `l.style`, never a hand-written glass.
- Never `default`, `paper`, `console` or `playful`, unless the issue is about that look itself; then that look, by the
  same render step with its key in place of `clean`.

## Sizes

1440 × 900 and 390 × 844, unless the issue names others.

## Render

From the repo root, once per lane: `npm --prefix web ci --no-audit --no-fund`, then `just gen` (builds `web/dist`).

Write the look's CSS (from the same `css()` the site and the look check use), then shoot each screen at each size and
scheme:

```sh
D="$PWD/docs/design/<slug>"
(cd web && node --no-warnings -e '
import("./src/core/look.ts").then(({ css }) => {
  const fs = require("node:fs");
  const l = JSON.parse(fs.readFileSync("../site/looks.json", "utf8")).clean;
  fs.writeFileSync(process.argv[1], css(l.schemes, l.style));
})' "$D/clean.css")
for f in "$D"/screens/*.json; do n=$(basename "$f" .json)
  for sc in light dark; do for s in 1440x900 390x844; do
    npm --prefix web run -s shot -- --screen "$f" --css "$D/clean.css" --scheme "$sc" --size "$s" \
      --out "$D/.shot/$sc-${s%%x*}" || echo "FAIL $n $sc $s"
    mv "$D/.shot/$sc-${s%%x*}/$n.png" "$D/$n-$sc-${s%%x*}.png"
  done; done
done
rm -r "${D:?}/.shot"
```

Drop `dark` from the scheme loop when the issue does not ask for it. The shots need no `FAIL` line. Then judge the
screens with the repo's CLI (`cargo build -p blocks-cli`), from the folder:

```sh
B="$(cargo metadata --format-version 1 --no-deps | node -p 'JSON.parse(require("fs").readFileSync(0)).target_directory')"
mkdir -p "$D/.blocks"
printf '{"screens":["screens"],"harness":[["node","--no-warnings","%s/web/shot/cli.ts"]],"theme":"default"}\n' \
  "$PWD" > "$D/.blocks/guard.json"
(cd "$D" && "$B/debug/blocks" check --all --render)
```

It must end in `PASS`; quote that last line in the README. The check judges names, roles, sizes and overlap; the look
is judged by eye on the shots.

## Clip

None: a shot cannot pin a frame of motion. Motion is drawn as steps and specified in text in the README.

## README

- `## Summary`: the decision, the screens, the open questions.
- `## Images`: a table, one row per image (or per name with its schemes and sizes), saying what it shows and which
  decision it carries.
- `## Reuse`: the existing kinds, fields, tokens and axes each part uses.
- `## Rules impl follows`: the measurable rules (sizes, names, states, motion, each renderer).
- `## Stand-ins`: each "⚠ STAND-IN", why, and the issue that builds it.
- `## blocks check`: the command and its last line.
- `## Files`: the screens, the look (`clean`, with `surface: glass` once #924 has landed) and how they were drawn.

## Tool tags

`webkit` (Playwright's WebKit, used by the shot harness).
