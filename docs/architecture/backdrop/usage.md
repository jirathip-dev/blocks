# backdrop: the callers' usage, first

## 1. cooee's hero, after (its `gen/src/main.rs`)

The 22-bird table stays; it now builds typed items for the hero section's `backdrop` field. No `cooee-flock`
element, no flock code in `site.js`.

```rust
use blocks::kind::{Backdrop, Facing, Frames, Item, Land, Look, Section, Spot, Toward};

fn bird(look: &str) -> Frames {
    let species = look.split('-').next().unwrap_or(look);
    Frames::new(format!("birds/{look}.png"))
        .faces(Facing::Right)
        .looks(vec![
            Look::new(Toward::Up, format!("birds/{species}-up.png")),
            Look::new(Toward::Front, format!("birds/{species}-front.png")),
        ])
        .blink(format!("birds/{species}-blink.png"))
}

fn flock() -> Backdrop {
    let items = FLOCK.iter().map(|&(x, y, near, look, compact, land)| {
        let item = Item::new(bird(look), Spot::new(x, y), near);
        let item = match compact { Some((cx, cy)) => item.compact(Spot::new(cx, cy)), None => item };
        match land {
            "mac-l" => item.land(Land::new("mac", 16)),
            "mac-r" => item.land(Land::new("mac", 78)),
            "phone" => item.land(Land::new("phone", 50)),
            _ => item,
        }
    });
    Backdrop::new("A flock of cooee's birds", items.collect())
}

let hero = Section::new(vec![copy, text("hero-sub", SUB)]).id("hero").backdrop(flock());
vec![Block::Section(Box::new(hero)), stage, try_it]
```

- The layer fills the section's box; the copy and sub-line draw over it and take every hit.
- `Land::new("mac", 16)`: land on block `mac`, 16 % along its top edge. `mac` and `phone` live in `stage`;
  `Built::check` fails the screen with `Fault::Land` if either is missing or sits inside `hero`.
- An app with a plain `hero` writes `Hero::new("Blocks").subtitle(…).backdrop(Backdrop::new(…))` the same way.
- `near` was 0.0 to 1.0 in the island; it is 0 to 100 here, the same unit as `at`.

## 2. The JSON on the wire

```json
{ "type": "section", "id": "hero", "blocks": [ … ],
  "backdrop": { "label": "A flock of cooee's birds",
    "items": [
      { "image": { "rest": "birds/kookaburra-tilt.png", "faces": "right",
                   "looks": [{ "toward": "up", "src": "birds/kookaburra-up.png" }],
                   "blink": "birds/kookaburra-blink.png" },
        "at": { "x": 17, "y": 57 }, "compact": { "x": 13, "y": 87 }, "depth": 95,
        "land": { "on": "mac", "x": 16 } } ] } }
```

## 3. What a visitor sees

| | Motion allowed | Reduce Motion |
|---|---|---|
| load | items at `at` (wide) or `compact`; no `compact`: not drawn when compact | items at rest; landing items already perched |
| pointer moves | each item picks the look frame toward it (or mirrors the rest frame), tilts up to 12° | nothing |
| scroll over the first 75 % of the holder | items drift outward and up, the nearest farthest and a little larger; landing items arc onto their targets | nothing |
| scroll past | landed items ride their target; the rest are out of view, the loop stops | the same still |
| scroll back up | the flight runs backward; landed items lift off | the same still |
| idle | items with a `blink` frame blink every 3 to 7 s while on screen | no blink |
| the app redraws a target | the landed items sit on it again by the next frame | the same |
| touch only | no pointer: items keep their rest frame | the same |

## 4. The tests that prove the AC

```ts
// web/test/backdrop.test.ts — the still (Reduce Motion), through the real renderer
test("with Reduce Motion each item rests at its spot, landed items sit on their target, and pointer or scroll moves nothing", async () => {
  const { rects } = await shot({ screen: flockSample, reducedMotion: true, width: 1440,
    steps: [{ shot: { name: "still" } }, { pointer: { x: 10, y: 10 } }, { scroll: { id: "mac" } }, { shot: { name: "after" } }] });
  // each resting item's centre within 1 px of (x %, y %) of the holder's box
  // each landed item's bottom on its target's top edge, at x % of its width
  // "after" equals "still" for every item, relative to its home
});

// web/test/alone/backdrop.test.ts — the frame budget, CI only like plot's
test("the section-backdrop sample at 1440, 120 pointer moves and a scroll over the first screen, keeps every frame in 16.7 ms", ...);

// web/react/test/backdrop.test.ts — the perch belongs to the loop (boundaries.md)

// fixtures/guard/bad/render/ — a hero whose backdrop item sits over its title fails render/overlap:
// "backdrop item 2 covers hero's words"
```

The cooee half of the first AC (its hero on `backdrop`, no flock JS) is cooee's PR after this ships; this PR's
`section-backdrop` sample is cooee's hero cut down to 22 plain shapes, three landing on two cards.
