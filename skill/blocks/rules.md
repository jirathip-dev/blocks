# The guard's rules

Guard version 19. A new error fails `blocks check`; a warning never fails.

| rule | severity | since | fires on | fix |
|---|---|---|---|---|
| `lint/action-no-id` | warn | 1 | a block that sends an action has no id | Give the block an `id`; tests, the harness and explore find it by id. |
| `lint/actions-many` | warn | 1 | more than 12 actions on a screen, the rows' own not counted | Move the rare actions into a `menu` or a sheet. |
| `guard/baseline-grew` | error | 1 | a baseline gained an entry for a rule older than the file | Fix the finding, or add an ignore with a reason. |
| `guard/baseline-stale` | error | 1 | a baseline entry is no longer found | Run `blocks check --tighten`. |
| `lint/buttons-many` | error | 1 | more than 3 buttons in one group | Keep up to three; move the rest into a `menu`. |
| `guard/capability-undeclared` | error | 16 | a block requires a capability not declared in `layout.json` | Declare the capability in `layout.json`'s `capabilities` list and pass its handler to `mount()`. |
| `card/nested` | error | 18 | a card nested inside another card, or 3 or more stacked single-row cards inside a container (other than a `carousel`) where a hairlined list belongs | Flatten nested cards into rows or sections, replace stacked single-row cards with a hairlined `list`, or place cards directly inside an inset-framed `section` (`frame: "inset"`). |
| `catalog/action` | error | 4 | an action its kind's catalog entry does not list | Send only an action the finding lists for this kind, spelt as written, or none. |
| `catalog/field` | error | 4 | a field its kind's catalog entry does not offer, or one no catalog offers | Leave the field out: the kind takes the fields listed in the finding. |
| `catalog/input` | error | 4 | a form field of a type its catalog entry does not list | Use only the field types the finding lists for this form. |
| `catalog/kind` | error | 4 | a block of a kind its catalog does not name | Use only the kinds the catalog names, listed in the finding. |
| `catalog/link` | error | 4 | a `url`, `href` or `link`, or a link in `markdown` or `text`, that starts with none of its catalog's `links` | Start a link with one of the starts the finding lists, or write it as text. |
| `catalog/media` | error | 4 | a `src`, `avatar`, `poster`, sidebar `image` or hero `logo` or `wordmark` that starts with none of its catalog's `media` | Load a file only from a start the finding lists; else describe it in text. |
| `catalog/open` | error | 4 | a tap with `open`, `sheet` or `thread` in a block held to a catalog | Send an action instead; the app opens the screen. |
| `catalog/size` | error | 4 | more blocks than its catalog's `max.blocks` | Say it in fewer blocks. |
| `chips/follow-up-many` | warn | 19 | a `style: follow_up` choice with more than 5 prompts | Keep follow-ups to 3–5 short prompts; move a larger set to a `choice` with cards or a `picker` field. |
| `chips/too-many` | error | 16 | a chips block with more than 10 options | Use a `PickerField` (searchable picker) instead of a multi-row chip wall. |
| `chrome/over-pillified` | error | 18 | more than 3 badges or pills on a single row or card, or more than 6 in one header or section | Keep at most 3 badges or pills on a row or card and at most 6 in a header or section; promote extra status pills to plain metadata or a table column. |
| `render/clipped-text` | error | 2 | text is cut by its box with no ellipsis | Let the text wrap, or shorten it. |
| `render/code-overflow` | error | 19 | a code block extends past its .pcode card or overflows its parent container horizontally | Keep `.pcode` contained (`overflow: hidden; min-width: 0; max-width: 100%`) and let `.pcode > pre` scroll (`overflow-x: auto; max-width: 100%`) without custom overflow overrides; see skill/blocks/rules/quality.md. |
| `render/console` | error | 1 | a console error or an uncaught exception | Fix the script error; the message is in the finding. |
| `contract/lost-confirm` | error | 19 | an action that required confirmation in the pre-refactor inventory lost its confirmation flow | Restore `confirm` on the refactored action so destructive or confirmed operations still ask before running. |
| `contract/missing-action` | error | 19 | an action, button, menu item or link from the pre-refactor inventory is missing | Restore the missing action (directly or inside a toolbar overflow menu, split button menu, tab or modal) or pass `--waivers <file>` (default `<repo>/.blocks/contract-waivers.json`) with a non-empty `reason`. |
| `contract/missing-data` | error | 19 | a table column, stat, summary or displayed data field from the pre-refactor inventory is missing | Restore the missing data item (in a table, stat, DescriptionList, collapsible section, hover card, tab or modal) or pass `--waivers <file>` (default `<repo>/.blocks/contract-waivers.json`) with a non-empty `reason`. |
| `contract/missing-field` | error | 19 | an input, select or filter field from the pre-refactor inventory is missing | Restore the missing field (in a form, FilterBar facet, table column facet, collapsible section or modal) or pass `--waivers <file>` (default `<repo>/.blocks/contract-waivers.json`) with a non-empty `reason`. |
| `render/contrast` | error | 2 | text under 4.5:1 against what is drawn behind it (3:1 from 24 px, or 18.66 px bold); text over an image is skipped and counted | Use a token pair the scheme gate passes: `--fg` on `--bg`, or a tone's own pair. |
| `copy/ai-slop` | error | 18 | generic AI marketing or filler copy, or repeated eyebrow/kicker clichés across sibling cards | Replace generic AI filler copy and repeated card kickers with concrete domain terminology and real operational data. |
| `css/anti-slop` | error | 18 | CSS anti-slop patterns: side-tab accent stripes on rounded cards, raw `backdrop-filter: blur(...)` outside designated overlay/shell tokens, or muted gray text on tinted/colored surfaces | Drop card side-tab borders, use `var(--glass-blur)` for overlays, and use `var(--fg)` instead of muted gray on tinted or colored surfaces. |
| `lint/dead-control` | error | 7 | a button, a tappable or chevron row, a link or an act whose action is missing, blank or not one of the host's `handlers` | Send an action the host lists in `.blocks/guard.json`'s `handlers`, or give the `tap` somewhere to go; else draw it as text. |
| `lint/depth` | error | 1 | blocks nested deeper than 6, counted again from each `frame: "window"` or `"phone"` section | Flatten it: open the inner part as a sheet or a screen of its own with `tap.open`. |
| `lint/destructive-unconfirmed` | error | 1 | a destructive button or act sends an action with no confirm | Add a `confirm` whose title names what is lost. |
| `render/dropped` | warn | 2 | an island sent an event its `events` does not name | Name the event in the island's `events`, or stop sending it. |
| `lint/empty-state` | error | 1 | a list with no rows and no `empty` text, a section with no blocks or a message with no blocks, no files and no activity that is no system divider, and no visible text, prose, hero or card beside it | Add a `text` beside it, or give a list its `empty` text, that says what will appear here. |
| `explore/error-screen` | error | 1 | an answer is an error, its ops do not apply, or the screen they give has a fault | Answer with ops that apply to the screen as it is; `Built::check` the result. |
| `lint/fault` | error | 1 | Built::check returns a fault | Build the block with its typed constructor; `Built::check` must return nothing. |
| `render/fixed-escape` | error | 19 | a fixed-position overlay escapes its non-overlay container and covers unrelated flow content | Render modals, sheets, drawers and toasts at the top overlay slot rather than inside static sections or cards, or replace previewed overlays with inline cards; see skill/blocks/rules/anti-patterns.md. |
| `css/fixed-width` | error | 2 | a `width` or `min-width` over 390 px | Use `max-width`, or a width in `%`. |
| `lint/format-mixed` | error | 13 | two blocks on one screen write money, numbers, dates or units in different styles | Write each in one style across the screen, such as `$1,200` for money and `5 Jan 2026` for dates. |
| `render/frame-budget` | warn | 1 | first paint over 300 ms, or a frame over 16.7 ms | Draw fewer blocks at first: page the list, or fold the rest. |
| `lint/glance-heavy` | warn | 5 | a glance whose JSON is over 3,000 bytes | Send fewer rows or shorter lines: a Live Activity's state is at most 4 KB, and a form draws two rows. |
| `guard/handlers-unlisted` | warn | 7 | no `handlers` declared: `lint/dead-control` does not check that an action names a handler | List the actions the host handles in `.blocks/guard.json`'s `handlers`; a name ending in `*` is a prefix. |
| `guard/hatch-grew` | error | 12 | an escape hatch new since base with no reason in the baseline | Draw it with core kinds, or run `blocks check --tighten` and give its `hatches` entry in the baseline a `reason`. |
| `lint/icon-unknown` | warn | 15 | a nav link's or choice option's `icon` written as a name the built-in line icons lack, drawn as its text instead | Write a built-in icon name, as the finding lists, or a one-character glyph. |
| `lint/island-unsized` | warn | 1 | an island with no size | Reserve its box with `size`, so the page does not jump when it loads. |
| `lint/label-empty` | error | 1 | a blank button, act, chip, option or field label, row title, or message, tool or attachment name | Give it a label of one to three words. |
| `lint/label-long` | error | 1 | a button, act or chip label, or a message's or tool's name, over 30 characters, a system message's divider label over 80, or a badge over 20 | Shorten it to a verb and its object; move the rest to a `confirm` or a `text` block. |
| `lint/label-twice` | error | 1 | two buttons or acts in one group with one label and different actions | Rename one so that each says what it does. |
| `layout/hero-slop` | error | 18 | an unanchored KPI wall (more than 6 stat blocks or tiles without grouping) or redundant eyebrow/hero/KPI boilerplate on an operational screen | Group stats into named sections of at most 6 metrics, and remove marketing hero banners from operational screens. |
| `lint/level-blocks` | warn | 1 | more than 12 blocks in one level, rows not counted | Group them into sections, or split the screen. |
| `lint/menu-nested` | error | 9 | a menu entry with a menu of its own | List its entries in the one menu, or open a sheet with `tap.sheet`. |
| `css/motion` | error | 2 | a transition or keyframe of anything but `transform` and `opacity` | Animate `transform` or `opacity` only. |
| `lint/nav-depth` | error | 8 | a 3rd navigation level: a `nav` or `sidebar` in the panel beside another, itself beside a third | Keep 2 navigation levels: drop the middle bar, or open the inner part as a screen of its own with `tap.open`. |
| `nav/group-too-long` | error | 16 | a nav group with more than 12 direct links | Move large dynamic collections (e.g. repos, projects, tenants) into a `PickerField` or a dedicated index screen instead of dumping them into the sidebar or phone More sheet. |
| `nav/missing-icon` | error | 16 | a sidebar nav link with no icon or image | Supply a built-in Blocks icon name (e.g. inbox, list, folder, chat, gear, home) so desktop icon rails and phone bottom tabs don't fall back to single-letter initials. |
| `lint/nesting` | error | 8 | a section inside a card or section, or a card inside a non-inset section (except a lane of a `columns` or `move` section, a card row of such a lane's list, or a direct card inside a `frame: "inset"` section or a `carousel`), or a wrapper with no effect: a card or section below the root with one child and no field but its `type`, `id` and `blocks`; a `frame: "window"` or `"phone"` section holds its blocks as a screen of their own | Keep the screen to screen, section, row: lift the inner card or section to the screen's level, opt into `section.frame = "inset"`, or put the wrapper's one child in its place. |
| `guard/no-inline-waiver` | error | 18 | an inline waiver or suppression attribute or comment appears in screen JSON | Remove inline suppressions from the screen JSON; record waivers only in `.blocks/baseline/<screen>.json` with a non-empty `reason`. |
| `render/no-name` | error | 2 | an actionable element or image with no accessible name | Give it a label, or an `alt` for an image. |
| `css/no-restyle` | error | 18 | adopter stylesheet overrides Blocks internal classes or hardcodes raw colors or layout radii | Remove Blocks internal class overrides and hardcoded colors or radii; customize look with theme tokens and CSS variables. |
| `render/no-size` | error | 2 | a drawn block has no width or no height | Give the block content, or hide it with `show`. |
| `lint/old-kind` | warn | 14 | a block under a kind's older name, read and drawn until the version that retires it | Write the kind that took it, as the finding names. |
| `render/overflow` | error | 2 | a block leaves the 390 px width, or the page scrolls sideways | Let the block wrap: remove the fixed width or the unbroken text that holds it open. |
| `render/overlap` | error | 2 | two sibling blocks cover each other, or a backdrop item and its holder's words or buttons | Remove the app rule that positions the block; let the layout place it. For a backdrop item, move its `at` or `compact` clear of the words. |
| `lint/overlay-stack` | error | 11 | a control inside a modal or sheet whose `tap.sheet` opens another overlay; not a `tap.open` screen, an action that closes it or a destructive `confirm` | Keep one overlay deep: open the next part as a screen with `tap.open`, or send an action that closes this overlay first. |
| `lint/placeholder` | error | 10 | placeholder content in a text, label, title or table cell, such as Lorem, TODO or John Doe | Write the real content; add an app's own stand-in words to `.blocks/guard.json`'s `placeholders`. |
| `lint/primary-twice` | error | 1 | two primary buttons among one block's children, or one at the top of a screen that has done | Keep one primary action in a group; make the others `plain`. |
| `css/private-selector` | error | 2 | an app selector names a `.b-` class that is no generated hook, or an `.as-` class that is no finish | Style a hook from the renderer contract (`.b-<kind>`, `.b-<kind>__<part>`, `.as-<finish>`, `[data-variant]`, `[data-tone]`). |
| `css/raw-colour` | error | 2 | an app colour property set to anything but a scheme token (`var(--fg)`, `var(--card)`, …), `currentColor`, `transparent` or `inherit` | Use the scheme token for that role, or add the colour to the app's scheme so the gate checks it. |
| `guard/seed-missing` | warn | 1 | a screen with a list has no `empty` fixture, or no `long` one | Add the fixture from the app's fixture writer. |
| `explore/sent-differs` | error | 1 | the renderer sent other actions than the screen declares for the step | Send the action from the block that declares it; an app view posts through the `act` it is handed. |
| `shell/side-chrome` | error | 16 | a sidebar screen containing unrelated content blocks alongside its sidebar nav | Keep only the sidebar `Nav` (and optional search or header controls intended for nav) in a sidebar screen; move page content such as sections, cards or lists into the main screen. |
| `render/sibling-alignment` | error | 19 | peer sections or cards in a vertical stack do not share aligned left and right edges | Remove custom per-block horizontal margins or widths so sibling sections and cards share the container's inset gutters; see skill/blocks/rules/quality.md and skill/blocks/rules/anti-patterns.md. |
| skill/stale | error | 17 | skill docs are missing a registered kind, field, theme axis, or rule index entry | Document the missing kind, field, or theme axis in docs/guard/rules/components.md (or index the rule in SKILL.md) and rerun `just gen`. |
| `guard/state-fixtures` | error | 18 | a screen fixture is missing one or more required state fixtures (`empty`, `loading`, `error`, `long`) | Add the missing `<screen>-<state>.json` state fixtures, or waive purely static screens in `.blocks/baseline/<screen>.json` with a non-empty `reason`. |
| `render/sticky-budget` | error | 19 | a sticky or fixed top header bar exceeds 18% of the narrow mobile viewport height | Keep mobile sticky top chrome to one compact row (<= 18% of viewport height) and move secondary filters or tabs into scrolling content; see skill/blocks/rules/quality.md and skill/blocks/rules/compose.md. |
| `lint/stream-no-id` | error | 3 | a message, a tool, or a text or prose with `streaming`, that has no id | Give it an `id`: ops reach a block by its id, and without one each change replaces its parent. |
| `lint/summary-long` | warn | 3 | a tool's summary over 80 characters | Keep one line that says what it did; put the output in `body`. |
| `lint/tap-empty` | error | 3 | an attachment whose tap opens nothing | Give its `tap` a `url`, an `open`, a `sheet` or an `action`. |
| `render/tap-target` | error | 2 | a control under 44 by 44 px; a link inside running text is exempt | Give the control at least 44 px each way: use the kind's own button, or drop the app rule that shrinks it. |
| `lint/text-wall` | warn | 1 | a text block's markdown over 600 characters | Write it as `text` with `parts`, or split it under section headers. |
| `theme/stale` | error | 6 | a generated theme file is not what the pinned theme writes | Run `blocks theme write` and commit the result; never edit the file. |
| `theme/unpinned` | warn | 6 | no theme pinned: the screens are drawn in Blocks' default look | Pin the app's theme (docs/theme.md), or set `"theme": "default"` to keep Blocks' default. |
| `lint/title-long` | error | 1 | a title, header or question over 60 characters | Shorten it to 60 characters or fewer; move the detail to `subtitle` or to a `text` block. |
| `lint/tone-unknown` | error | 16 | a `tone` that is neither a built-in role nor declared in the pinned theme's `tones` | Use a built-in tone (ok, warn, bad, info, accent, mute) or declare it under `tones` in the pinned theme. |
| `render/tree` | error | 2 | the drawn tree is not the one the crate expects: a block missing, or a fallback where a view was expected | Register the kind's view, or send a kind this renderer draws. |
| `render/truncated` | warn | 2 | a title or label ends in an ellipsis | Shorten it, or let it take two lines. |
| `explore/unanswered` | error | 1 | the answerer gave no answer to an action the screen declares | Handle the action in the app, or remove the control. |
| `explore/unstable` | error | 1 | the answerer gave another answer to the same walk | Make the answerer a function of its seed and the actions so far. |
| `lint/untitled` | warn | 1 | a screen with no title | Give the screen a title of one to three words. |
| `guard/unused-ignore` | error | 1 | an ignore matches no finding | Delete the ignore. |

## Incorrect and Correct

Each rule a screen can hit, as a screen that hits it and the same screen fixed. A `render/` half is drawn with the app CSS or script under it; a `css/` half is an app style sheet over any screen. A `catalog/` pair is held to this catalog:

```json
{
  "name": "fixture",
  "kinds": {
    "text": {
      "fields": [
        "markdown"
      ]
    },
    "section": {},
    "button": {
      "fields": [
        "label",
        "action",
        "style",
        "values",
        "tap"
      ],
      "actions": [
        "pick"
      ]
    },
    "form": {
      "actions": [
        "save"
      ],
      "inputs": [
        "text"
      ]
    },
    "row": {
      "fields": [
        "title",
        "subtitle",
        "tap"
      ]
    },
    "media": {}
  },
  "links": [
    "https://"
  ],
  "media": [
    "https://cdn.example/"
  ],
  "max": {
    "blocks": 4
  }
}
```

### `lint/action-no-id`

Incorrect:

```json
{
  "blocks": [
    {
      "action": "drive",
      "label": "Drive",
      "type": "button"
    }
  ],
  "id": "s",
  "title": "Queue",
  "type": "screen"
}
```

Correct:

```json
{
  "blocks": [
    {
      "action": "drive",
      "id": "drive",
      "label": "Drive",
      "type": "button"
    }
  ],
  "id": "s",
  "title": "Queue",
  "type": "screen"
}
```

### `lint/actions-many`

Incorrect:

```json
{
  "actions": [
    {
      "action": "do-0",
      "label": "Do 0"
    },
    {
      "action": "do-1",
      "label": "Do 1"
    },
    {
      "action": "do-2",
      "label": "Do 2"
    },
    {
      "action": "do-3",
      "label": "Do 3"
    },
    {
      "action": "do-4",
      "label": "Do 4"
    },
    {
      "action": "do-5",
      "label": "Do 5"
    },
    {
      "action": "do-6",
      "label": "Do 6"
    },
    {
      "action": "do-7",
      "label": "Do 7"
    },
    {
      "action": "do-8",
      "label": "Do 8"
    },
    {
      "action": "do-9",
      "label": "Do 9"
    },
    {
      "action": "do-10",
      "label": "Do 10"
    },
    {
      "action": "do-11",
      "label": "Do 11"
    },
    {
      "action": "do-12",
      "label": "Do 12"
    }
  ],
  "blocks": [
    {
      "markdown": "Pick one.",
      "type": "text"
    }
  ],
  "id": "s",
  "title": "Queue",
  "type": "screen"
}
```

Correct:

```json
{
  "actions": [
    {
      "action": "do-0",
      "label": "Do 0"
    },
    {
      "action": "do-1",
      "label": "Do 1"
    },
    {
      "action": "do-2",
      "label": "Do 2"
    },
    {
      "action": "do-3",
      "label": "Do 3"
    },
    {
      "action": "do-4",
      "label": "Do 4"
    },
    {
      "action": "do-5",
      "label": "Do 5"
    },
    {
      "action": "do-6",
      "label": "Do 6"
    },
    {
      "action": "do-7",
      "label": "Do 7"
    },
    {
      "action": "do-8",
      "label": "Do 8"
    },
    {
      "action": "do-9",
      "label": "Do 9"
    },
    {
      "action": "do-10",
      "label": "Do 10"
    },
    {
      "label": "More",
      "tap": {
        "sheet": "more"
      }
    }
  ],
  "blocks": [
    {
      "markdown": "Pick one.",
      "type": "text"
    }
  ],
  "id": "s",
  "title": "Queue",
  "type": "screen"
}
```

### `lint/buttons-many`

Incorrect:

```json
{
  "blocks": [
    {
      "buttons": [
        {
          "action": "stop",
          "id": "stop",
          "label": "Stop",
          "type": "button"
        },
        {
          "action": "kill",
          "id": "kill",
          "label": "Kill",
          "type": "button"
        },
        {
          "action": "clean",
          "id": "clean",
          "label": "Clean",
          "type": "button"
        },
        {
          "action": "spawn",
          "id": "spawn",
          "label": "Spawn",
          "type": "button"
        }
      ],
      "id": "c",
      "title": "Lane",
      "type": "card"
    }
  ],
  "id": "s",
  "title": "Queue",
  "type": "screen"
}
```

Correct:

```json
{
  "blocks": [
    {
      "buttons": [
        {
          "action": "stop",
          "id": "stop",
          "label": "Stop",
          "type": "button"
        },
        {
          "action": "kill",
          "id": "kill",
          "label": "Kill",
          "type": "button"
        },
        {
          "action": "clean",
          "id": "clean",
          "label": "Clean",
          "type": "button"
        }
      ],
      "id": "c",
      "title": "Lane",
      "type": "card"
    }
  ],
  "id": "s",
  "title": "Queue",
  "type": "screen"
}
```

### `card/nested`

Incorrect:

```json
{
  "blocks": [
    {
      "blocks": [
        {
          "id": "step",
          "subtitle": "passed",
          "title": "Test",
          "type": "card"
        }
      ],
      "id": "run",
      "title": "Build",
      "type": "card"
    }
  ],
  "id": "s",
  "title": "Runs",
  "type": "screen"
}
```

Correct:

```json
{
  "blocks": [
    {
      "blocks": [
        {
          "id": "step",
          "title": "Test",
          "type": "row",
          "value": "passed"
        }
      ],
      "id": "run",
      "title": "Build",
      "type": "card"
    }
  ],
  "id": "s",
  "title": "Runs",
  "type": "screen"
}
```

### `catalog/action`

Incorrect:

```json
{
  "blocks": [
    {
      "action": "wipe",
      "id": "b",
      "label": "Go",
      "type": "button"
    }
  ],
  "id": "s",
  "title": "Queue",
  "type": "screen"
}
```

Correct:

```json
{
  "blocks": [
    {
      "action": "pick",
      "id": "b",
      "label": "Go",
      "type": "button"
    }
  ],
  "id": "s",
  "title": "Queue",
  "type": "screen"
}
```

### `catalog/field`

Incorrect:

```json
{
  "blocks": [
    {
      "id": "t",
      "markdown": "Hi",
      "tone": "ok",
      "type": "text"
    }
  ],
  "id": "s",
  "title": "Queue",
  "type": "screen"
}
```

Correct:

```json
{
  "blocks": [
    {
      "id": "t",
      "markdown": "Hi",
      "type": "text"
    }
  ],
  "id": "s",
  "title": "Queue",
  "type": "screen"
}
```

### `catalog/input`

Incorrect:

```json
{
  "blocks": [
    {
      "action": "save",
      "fields": [
        {
          "label": "On",
          "name": "on",
          "type": "toggle"
        }
      ],
      "id": "f",
      "type": "form"
    }
  ],
  "id": "s",
  "title": "Queue",
  "type": "screen"
}
```

Correct:

```json
{
  "blocks": [
    {
      "action": "save",
      "fields": [
        {
          "label": "On",
          "name": "on",
          "type": "text"
        }
      ],
      "id": "f",
      "type": "form"
    }
  ],
  "id": "s",
  "title": "Queue",
  "type": "screen"
}
```

### `catalog/kind`

Incorrect:

```json
{
  "blocks": [
    {
      "id": "c",
      "title": "Plans",
      "type": "card"
    }
  ],
  "id": "s",
  "title": "Queue",
  "type": "screen"
}
```

Correct:

```json
{
  "blocks": [
    {
      "id": "c",
      "markdown": "Plans",
      "type": "text"
    }
  ],
  "id": "s",
  "title": "Queue",
  "type": "screen"
}
```

### `catalog/link`

Incorrect:

```json
{
  "blocks": [
    {
      "id": "r",
      "tap": {
        "url": "http://docs.example/"
      },
      "title": "Docs",
      "type": "row"
    }
  ],
  "id": "s",
  "title": "Queue",
  "type": "screen"
}
```

Correct:

```json
{
  "blocks": [
    {
      "id": "r",
      "tap": {
        "url": "https://docs.example/"
      },
      "title": "Docs",
      "type": "row"
    }
  ],
  "id": "s",
  "title": "Queue",
  "type": "screen"
}
```

### `catalog/media`

Incorrect:

```json
{
  "blocks": [
    {
      "alt": "A cat",
      "height": 10,
      "id": "m",
      "src": "https://evil.example/a.png",
      "type": "media",
      "width": 10
    }
  ],
  "id": "s",
  "title": "Queue",
  "type": "screen"
}
```

Correct:

```json
{
  "blocks": [
    {
      "alt": "A cat",
      "height": 10,
      "id": "m",
      "src": "https://cdn.example/a.png",
      "type": "media",
      "width": 10
    }
  ],
  "id": "s",
  "title": "Queue",
  "type": "screen"
}
```

### `catalog/open`

Incorrect:

```json
{
  "blocks": [
    {
      "id": "b",
      "label": "Settings",
      "tap": {
        "open": "settings"
      },
      "type": "button"
    }
  ],
  "id": "s",
  "title": "Queue",
  "type": "screen"
}
```

Correct:

```json
{
  "blocks": [
    {
      "id": "b",
      "label": "Settings",
      "tap": {
        "action": "pick"
      },
      "type": "button"
    }
  ],
  "id": "s",
  "title": "Queue",
  "type": "screen"
}
```

### `catalog/size`

Incorrect:

```json
{
  "blocks": [
    {
      "id": "t0",
      "markdown": "Line 0.",
      "type": "text"
    },
    {
      "id": "t1",
      "markdown": "Line 1.",
      "type": "text"
    },
    {
      "id": "t2",
      "markdown": "Line 2.",
      "type": "text"
    },
    {
      "id": "t3",
      "markdown": "Line 3.",
      "type": "text"
    },
    {
      "id": "t4",
      "markdown": "Line 4.",
      "type": "text"
    }
  ],
  "id": "s",
  "title": "Queue",
  "type": "screen"
}
```

Correct:

```json
{
  "blocks": [
    {
      "id": "t0",
      "markdown": "Line 0.",
      "type": "text"
    },
    {
      "id": "t1",
      "markdown": "Line 1.",
      "type": "text"
    },
    {
      "id": "t2",
      "markdown": "Line 2.",
      "type": "text"
    },
    {
      "id": "t3",
      "markdown": "Line 3.",
      "type": "text"
    }
  ],
  "id": "s",
  "title": "Queue",
  "type": "screen"
}
```

### `chips/follow-up-many`

Incorrect:

```json
{
  "blocks": [
    {
      "action": "ask",
      "id": "next",
      "options": [
        {
          "label": "Explain the diff",
          "value": "Explain the diff"
        },
        {
          "label": "Run tests",
          "value": "Run tests"
        },
        {
          "label": "Compare options",
          "value": "Compare options"
        },
        {
          "label": "Show the logs",
          "value": "Show the logs"
        },
        {
          "label": "Open the PR",
          "value": "Open the PR"
        },
        {
          "label": "Draft a reply",
          "value": "Draft a reply"
        },
        {
          "label": "Summarize the thread",
          "value": "Summarize the thread"
        }
      ],
      "style": "follow_up",
      "type": "choice"
    }
  ],
  "id": "s",
  "title": "Chat",
  "type": "screen"
}
```

Correct:

```json
{
  "blocks": [
    {
      "action": "ask",
      "id": "next",
      "options": [
        {
          "label": "Explain the diff",
          "value": "Explain the diff"
        },
        {
          "label": "Run tests",
          "value": "Run tests"
        },
        {
          "label": "Compare options",
          "value": "Compare options"
        }
      ],
      "style": "follow_up",
      "type": "choice"
    }
  ],
  "id": "s",
  "title": "Chat",
  "type": "screen"
}
```

### `chips/too-many`

Incorrect:

```json
{
  "blocks": [
    {
      "action": "filter",
      "id": "repo",
      "name": "repo",
      "options": [
        {
          "label": "Api",
          "value": "api"
        },
        {
          "label": "Auth",
          "value": "auth"
        },
        {
          "label": "Billing",
          "value": "billing"
        },
        {
          "label": "Blocks",
          "value": "blocks"
        },
        {
          "label": "Catalog",
          "value": "catalog"
        },
        {
          "label": "Cli",
          "value": "cli"
        },
        {
          "label": "Docs",
          "value": "docs"
        },
        {
          "label": "Events",
          "value": "events"
        },
        {
          "label": "Files",
          "value": "files"
        },
        {
          "label": "Gateway",
          "value": "gateway"
        },
        {
          "label": "Web",
          "value": "web"
        }
      ],
      "selected": "api",
      "type": "choice"
    }
  ],
  "id": "s",
  "title": "Queue",
  "type": "screen"
}
```

Correct:

```json
{
  "blocks": [
    {
      "action": "filter",
      "fields": [
        {
          "label": "Repository",
          "name": "repo",
          "options": [
            "api",
            "auth",
            "billing",
            "blocks",
            "catalog",
            "cli",
            "docs",
            "events",
            "files",
            "gateway",
            "web"
          ],
          "search": true,
          "type": "picker",
          "value": "api"
        }
      ],
      "id": "pick-repo",
      "type": "form"
    }
  ],
  "id": "s",
  "title": "Queue",
  "type": "screen"
}
```

### `chrome/over-pillified`

Incorrect:

```json
{
  "blocks": [
    {
      "id": "orders",
      "rows": [
        {
          "badge": {
            "text": "Open"
          },
          "badges": [
            {
              "text": "VIP"
            },
            {
              "text": "Rush"
            },
            {
              "text": "Paid"
            }
          ],
          "id": "r1",
          "title": "Order #42",
          "type": "row"
        }
      ],
      "type": "list"
    }
  ],
  "id": "s",
  "title": "Orders",
  "type": "screen"
}
```

Correct:

```json
{
  "blocks": [
    {
      "id": "orders",
      "rows": [
        {
          "badge": {
            "text": "Open"
          },
          "id": "r1",
          "subtitle": "VIP · Rush · Paid",
          "title": "Order #42",
          "type": "row"
        }
      ],
      "type": "list"
    }
  ],
  "id": "s",
  "title": "Orders",
  "type": "screen"
}
```

### `render/clipped-text`

Incorrect:

```json
{
  "blocks": [
    {
      "id": "a",
      "markdown": "A note that is long enough to fill more than one line of the screen at 390 px wide",
      "type": "text"
    }
  ],
  "id": "s",
  "title": "Bad",
  "type": "screen"
}
```
```css
.b-text{white-space:nowrap;overflow:hidden}
```

Correct:

```json
{
  "blocks": [
    {
      "id": "a",
      "markdown": "A note that is long enough to fill more than one line of the screen at 390 px wide",
      "type": "text"
    }
  ],
  "id": "s",
  "title": "Bad",
  "type": "screen"
}
```

### `render/code-overflow`

Incorrect:

```json
{
  "blocks": [
    {
      "id": "a",
      "parts": [
        {
          "lang": "sh",
          "part": "code",
          "text": "https://example.invalid/long/path"
        }
      ],
      "type": "text"
    }
  ],
  "id": "s",
  "title": "Snippet",
  "type": "screen"
}
```
```css
.b-text{max-width:200px}
.b-text div,.b-text pre{overflow:visible}
```

Correct:

```json
{
  "blocks": [
    {
      "id": "a",
      "parts": [
        {
          "lang": "sh",
          "part": "code",
          "text": "https://example.invalid/long/path"
        }
      ],
      "type": "text"
    }
  ],
  "id": "s",
  "title": "Snippet",
  "type": "screen"
}
```

### `render/console`

Incorrect:

```json
{
  "blocks": [
    {
      "id": "note",
      "markdown": "The app's script throws as the page loads.",
      "type": "text"
    }
  ],
  "id": "s",
  "title": "Console",
  "type": "screen"
}
```
```js
throw new Error("the app script broke");
```

Correct:

```json
{
  "blocks": [
    {
      "id": "note",
      "markdown": "The app's script throws as the page loads.",
      "type": "text"
    }
  ],
  "id": "s",
  "title": "Console",
  "type": "screen"
}
```

### `render/contrast`

Incorrect:

```json
{
  "blocks": [
    {
      "id": "a",
      "markdown": "A note that is long enough to fill more than one line of the screen at 390 px wide",
      "type": "text"
    }
  ],
  "id": "s",
  "title": "Bad",
  "type": "screen"
}
```
```css
:root{--fg:#bbb}
```

Correct:

```json
{
  "blocks": [
    {
      "id": "a",
      "markdown": "A note that is long enough to fill more than one line of the screen at 390 px wide",
      "type": "text"
    }
  ],
  "id": "s",
  "title": "Bad",
  "type": "screen"
}
```

### `copy/ai-slop`

Incorrect:

```json
{
  "blocks": [
    {
      "id": "intro",
      "markdown": "Welcome to our all-in-one hub to effortlessly supercharge your workflow.",
      "type": "text"
    }
  ],
  "id": "s",
  "title": "Billing",
  "type": "screen"
}
```

Correct:

```json
{
  "blocks": [
    {
      "id": "intro",
      "markdown": "Three invoices are awaiting approval this week.",
      "type": "text"
    }
  ],
  "id": "s",
  "title": "Billing",
  "type": "screen"
}
```

### `css/anti-slop`

Incorrect:

```css
.app-panel{border:1px solid var(--edge);color:var(--fg)}
.app-sheet{backdrop-filter:var(--glass-blur)}
.app-panel{border-radius:var(--radius);border-left:4px solid var(--l)}
```

Correct:

```css
.app-panel{border:1px solid var(--edge);color:var(--fg)}
.app-sheet{backdrop-filter:var(--glass-blur)}
```

### `lint/dead-control`

Incorrect:

```json
{
  "blocks": [
    {
      "id": "lanes",
      "rows": [
        {
          "accessory": "chevron",
          "id": "lane",
          "menu": [
            {
              "action": "retire-lane",
              "label": "Retire"
            }
          ],
          "tap": {
            "action": ""
          },
          "title": "impl 415",
          "type": "row"
        }
      ],
      "type": "list"
    },
    {
      "id": "approve",
      "label": "Approve",
      "type": "button"
    }
  ],
  "id": "s",
  "title": "Lanes",
  "type": "screen"
}
```

Correct:

```json
{
  "blocks": [
    {
      "id": "lanes",
      "rows": [
        {
          "accessory": "chevron",
          "id": "lane",
          "menu": [
            {
              "action": "stop",
              "label": "Stop"
            }
          ],
          "tap": {
            "action": "open-lane"
          },
          "title": "impl 415",
          "type": "row"
        }
      ],
      "type": "list"
    },
    {
      "action": "approve",
      "id": "approve",
      "label": "Approve",
      "type": "button"
    }
  ],
  "id": "s",
  "title": "Lanes",
  "type": "screen"
}
```

### `lint/depth`

Incorrect:

```json
{
  "blocks": [
    {
      "rows": [
        {
          "rows": [
            {
              "rows": [
                {
                  "rows": [
                    {
                      "rows": [
                        {
                          "rows": [
                            {
                              "markdown": "Seven levels down.",
                              "type": "text"
                            }
                          ],
                          "type": "list"
                        }
                      ],
                      "type": "list"
                    }
                  ],
                  "type": "list"
                }
              ],
              "type": "list"
            }
          ],
          "type": "list"
        }
      ],
      "type": "list"
    }
  ],
  "id": "s",
  "title": "Queue",
  "type": "screen"
}
```

Correct:

```json
{
  "blocks": [
    {
      "rows": [
        {
          "rows": [
            {
              "rows": [
                {
                  "rows": [
                    {
                      "rows": [
                        {
                          "markdown": "Six levels down.",
                          "type": "text"
                        }
                      ],
                      "type": "list"
                    }
                  ],
                  "type": "list"
                }
              ],
              "type": "list"
            }
          ],
          "type": "list"
        }
      ],
      "type": "list"
    }
  ],
  "id": "s",
  "title": "Queue",
  "type": "screen"
}
```

### `lint/destructive-unconfirmed`

Incorrect:

```json
{
  "blocks": [
    {
      "action": "remove",
      "id": "rm",
      "label": "Remove fleet",
      "style": "destructive",
      "type": "button"
    }
  ],
  "id": "s",
  "title": "Queue",
  "type": "screen"
}
```

Correct:

```json
{
  "blocks": [
    {
      "action": "remove",
      "confirm": {
        "title": "Remove the fleet and its lanes?"
      },
      "id": "rm",
      "label": "Remove fleet",
      "style": "destructive",
      "type": "button"
    }
  ],
  "id": "s",
  "title": "Queue",
  "type": "screen"
}
```

### `render/dropped`

Incorrect:

```json
{
  "blocks": [
    {
      "events": [],
      "fallback": {
        "title": "No echo"
      },
      "id": "e",
      "name": "x-echo",
      "props": {
        "zoom": 3
      },
      "type": "island"
    }
  ],
  "id": "s",
  "title": "Bad",
  "type": "screen"
}
```

Correct:

```json
{
  "blocks": [
    {
      "events": [
        "echo"
      ],
      "fallback": {
        "title": "No echo"
      },
      "id": "e",
      "name": "x-echo",
      "props": {
        "zoom": 3
      },
      "size": {
        "height": 240,
        "width": 390
      },
      "type": "island"
    }
  ],
  "id": "s",
  "title": "Bad",
  "type": "screen"
}
```

### `lint/empty-state`

Incorrect:

```json
{
  "blocks": [
    {
      "id": "rows",
      "rows": [],
      "type": "list"
    }
  ],
  "id": "s",
  "title": "Queue",
  "type": "screen"
}
```

Correct:

```json
{
  "blocks": [
    {
      "id": "rows",
      "rows": [],
      "type": "list"
    },
    {
      "markdown": "Queued lanes will show here.",
      "type": "text"
    }
  ],
  "id": "s",
  "title": "Queue",
  "type": "screen"
}
```

### `lint/fault`

Incorrect:

```json
{
  "blocks": [
    {
      "id": "g",
      "type": "gizmo"
    }
  ],
  "id": "s",
  "title": "Queue",
  "type": "screen"
}
```

Correct:

```json
{
  "blocks": [
    {
      "id": "g",
      "markdown": "A note.",
      "type": "text"
    }
  ],
  "id": "s",
  "title": "Queue",
  "type": "screen"
}
```

### `render/fixed-escape`

Incorrect:

```json
{
  "blocks": [
    {
      "blocks": [
        {
          "id": "note",
          "markdown": "Background page content",
          "type": "text"
        }
      ],
      "header": "Overview",
      "id": "intro",
      "type": "section"
    },
    {
      "blocks": [
        {
          "blocks": [],
          "id": "m",
          "message": "Escaped overlay inside section",
          "title": "Confirm",
          "type": "modal",
          "variant": "alert"
        }
      ],
      "header": "Preview",
      "id": "preview",
      "type": "section"
    }
  ],
  "id": "s",
  "title": "Gallery",
  "type": "screen"
}
```

Correct:

```json
{
  "blocks": [
    {
      "blocks": [
        {
          "id": "note",
          "markdown": "Background page content",
          "type": "text"
        }
      ],
      "header": "Overview",
      "id": "intro",
      "type": "section"
    },
    {
      "blocks": [
        {
          "id": "msg",
          "markdown": "Contained preview block",
          "type": "text"
        }
      ],
      "header": "Preview",
      "id": "preview",
      "type": "section"
    }
  ],
  "id": "s",
  "title": "Gallery",
  "type": "screen"
}
```

### `css/fixed-width`

Incorrect:

```css
.b-diagram{
  max-width:500px;
  min-width:400px
}
```

Correct:

```css
.b-diagram{
  max-width:100%
}
```

### `lint/format-mixed`

Incorrect:

```json
{
  "blocks": [
    {
      "id": "revenue",
      "items": [
        {
          "label": "Revenue",
          "value": "$1,200"
        }
      ],
      "type": "stat"
    },
    {
      "id": "note",
      "markdown": "Last month brought in USD 950.",
      "type": "text"
    }
  ],
  "id": "s",
  "title": "Sales",
  "type": "screen"
}
```

Correct:

```json
{
  "blocks": [
    {
      "id": "revenue",
      "items": [
        {
          "label": "Revenue",
          "value": "$1,200"
        }
      ],
      "type": "stat"
    },
    {
      "id": "note",
      "markdown": "Last month brought in $950.",
      "type": "text"
    }
  ],
  "id": "s",
  "title": "Sales",
  "type": "screen"
}
```

### `lint/glance-heavy`

Incorrect:

```json
{
  "blocks": [
    {
      "id": "builds",
      "medium": {
        "rows": [
          {
            "subtitle": "main · linux-arm64",
            "title": "Build 1 of the orders service",
            "tone": "working",
            "value": "1m"
          },
          {
            "subtitle": "main · linux-arm64",
            "title": "Build 2 of the orders service",
            "tone": "working",
            "value": "2m"
          },
          {
            "subtitle": "main · linux-arm64",
            "title": "Build 3 of the orders service",
            "tone": "working",
            "value": "3m"
          },
          {
            "subtitle": "main · linux-arm64",
            "title": "Build 4 of the orders service",
            "tone": "working",
            "value": "4m"
          },
          {
            "subtitle": "main · linux-arm64",
            "title": "Build 5 of the orders service",
            "tone": "working",
            "value": "5m"
          },
          {
            "subtitle": "main · linux-arm64",
            "title": "Build 6 of the orders service",
            "tone": "working",
            "value": "6m"
          },
          {
            "subtitle": "main · linux-arm64",
            "title": "Build 7 of the orders service",
            "tone": "working",
            "value": "7m"
          },
          {
            "subtitle": "main · linux-arm64",
            "title": "Build 8 of the orders service",
            "tone": "working",
            "value": "8m"
          },
          {
            "subtitle": "main · linux-arm64",
            "title": "Build 9 of the orders service",
            "tone": "working",
            "value": "9m"
          },
          {
            "subtitle": "main · linux-arm64",
            "title": "Build 10 of the orders service",
            "tone": "working",
            "value": "10m"
          },
          {
            "subtitle": "main · linux-arm64",
            "title": "Build 11 of the orders service",
            "tone": "working",
            "value": "11m"
          },
          {
            "subtitle": "main · linux-arm64",
            "title": "Build 12 of the orders service",
            "tone": "working",
            "value": "12m"
          },
          {
            "subtitle": "main · linux-arm64",
            "title": "Build 13 of the orders service",
            "tone": "working",
            "value": "13m"
          },
          {
            "subtitle": "main · linux-arm64",
            "title": "Build 14 of the orders service",
            "tone": "working",
            "value": "14m"
          },
          {
            "subtitle": "main · linux-arm64",
            "title": "Build 15 of the orders service",
            "tone": "working",
            "value": "15m"
          },
          {
            "subtitle": "main · linux-arm64",
            "title": "Build 16 of the orders service",
            "tone": "working",
            "value": "16m"
          },
          {
            "subtitle": "main · linux-arm64",
            "title": "Build 17 of the orders service",
            "tone": "working",
            "value": "17m"
          },
          {
            "subtitle": "main · linux-arm64",
            "title": "Build 18 of the orders service",
            "tone": "working",
            "value": "18m"
          },
          {
            "subtitle": "main · linux-arm64",
            "title": "Build 19 of the orders service",
            "tone": "working",
            "value": "19m"
          },
          {
            "subtitle": "main · linux-arm64",
            "title": "Build 20 of the orders service",
            "tone": "working",
            "value": "20m"
          },
          {
            "subtitle": "main · linux-arm64",
            "title": "Build 21 of the orders service",
            "tone": "working",
            "value": "21m"
          },
          {
            "subtitle": "main · linux-arm64",
            "title": "Build 22 of the orders service",
            "tone": "working",
            "value": "22m"
          },
          {
            "subtitle": "main · linux-arm64",
            "title": "Build 23 of the orders service",
            "tone": "working",
            "value": "23m"
          },
          {
            "subtitle": "main · linux-arm64",
            "title": "Build 24 of the orders service",
            "tone": "working",
            "value": "24m"
          },
          {
            "subtitle": "main · linux-arm64",
            "title": "Build 25 of the orders service",
            "tone": "working",
            "value": "25m"
          },
          {
            "subtitle": "main · linux-arm64",
            "title": "Build 26 of the orders service",
            "tone": "working",
            "value": "26m"
          },
          {
            "subtitle": "main · linux-arm64",
            "title": "Build 27 of the orders service",
            "tone": "working",
            "value": "27m"
          },
          {
            "subtitle": "main · linux-arm64",
            "title": "Build 28 of the orders service",
            "tone": "working",
            "value": "28m"
          },
          {
            "subtitle": "main · linux-arm64",
            "title": "Build 29 of the orders service",
            "tone": "working",
            "value": "29m"
          },
          {
            "subtitle": "main · linux-arm64",
            "title": "Build 30 of the orders service",
            "tone": "working",
            "value": "30m"
          },
          {
            "subtitle": "main · linux-arm64",
            "title": "Build 31 of the orders service",
            "tone": "working",
            "value": "31m"
          },
          {
            "subtitle": "main · linux-arm64",
            "title": "Build 32 of the orders service",
            "tone": "working",
            "value": "32m"
          },
          {
            "subtitle": "main · linux-arm64",
            "title": "Build 33 of the orders service",
            "tone": "working",
            "value": "33m"
          },
          {
            "subtitle": "main · linux-arm64",
            "title": "Build 34 of the orders service",
            "tone": "working",
            "value": "34m"
          },
          {
            "subtitle": "main · linux-arm64",
            "title": "Build 35 of the orders service",
            "tone": "working",
            "value": "35m"
          },
          {
            "subtitle": "main · linux-arm64",
            "title": "Build 36 of the orders service",
            "tone": "working",
            "value": "36m"
          },
          {
            "subtitle": "main · linux-arm64",
            "title": "Build 37 of the orders service",
            "tone": "working",
            "value": "37m"
          },
          {
            "subtitle": "main · linux-arm64",
            "title": "Build 38 of the orders service",
            "tone": "working",
            "value": "38m"
          },
          {
            "subtitle": "main · linux-arm64",
            "title": "Build 39 of the orders service",
            "tone": "working",
            "value": "39m"
          },
          {
            "subtitle": "main · linux-arm64",
            "title": "Build 40 of the orders service",
            "tone": "working",
            "value": "40m"
          }
        ]
      },
      "title": "Builds",
      "type": "glance",
      "value": "40 running"
    }
  ],
  "id": "s",
  "title": "Builds",
  "type": "screen"
}
```

Correct:

```json
{
  "blocks": [
    {
      "id": "builds",
      "medium": {
        "rows": [
          {
            "subtitle": "main · linux-arm64",
            "title": "Build 1 of the orders service",
            "tone": "working",
            "value": "1m"
          },
          {
            "subtitle": "main · linux-arm64",
            "title": "Build 2 of the orders service",
            "tone": "working",
            "value": "2m"
          }
        ]
      },
      "title": "Builds",
      "type": "glance",
      "value": "2 running"
    }
  ],
  "id": "s",
  "title": "Builds",
  "type": "screen"
}
```

### `guard/hatch-grew`

Incorrect:

```json
{
  "blocks": [
    {
      "fallback": {
        "title": "Lanes"
      },
      "id": "lanes",
      "name": "lane-list",
      "size": {
        "height": 240,
        "width": 390
      },
      "type": "island"
    }
  ],
  "id": "s",
  "title": "Queue",
  "type": "screen"
}
```

Correct:

```json
{
  "blocks": [
    {
      "id": "lanes",
      "rows": [
        {
          "id": "r1",
          "title": "#159 guard lint",
          "type": "row"
        },
        {
          "id": "r2",
          "title": "#160 blocks check",
          "type": "row"
        }
      ],
      "type": "list"
    }
  ],
  "id": "s",
  "title": "Queue",
  "type": "screen"
}
```

### `lint/icon-unknown`

Incorrect:

```json
{
  "blocks": [
    {
      "groups": [
        {
          "links": [
            {
              "current": true,
              "href": "#inbox",
              "icon": "mailbox",
              "label": "Inbox"
            },
            {
              "href": "#settings",
              "icon": "gear",
              "label": "Settings"
            }
          ]
        }
      ],
      "id": "side",
      "label": "main",
      "type": "nav"
    }
  ],
  "id": "s",
  "title": "Inbox",
  "type": "screen"
}
```

Correct:

```json
{
  "blocks": [
    {
      "groups": [
        {
          "links": [
            {
              "current": true,
              "href": "#inbox",
              "icon": "inbox",
              "label": "Inbox"
            },
            {
              "href": "#settings",
              "icon": "gear",
              "label": "Settings"
            },
            {
              "href": "#dictate",
              "icon": "mic",
              "label": "Dictate"
            },
            {
              "href": "#call",
              "icon": "phone",
              "label": "Call"
            },
            {
              "href": "#send",
              "icon": "send",
              "label": "Send"
            }
          ]
        }
      ],
      "id": "side",
      "label": "main",
      "type": "nav"
    }
  ],
  "id": "s",
  "title": "Inbox",
  "type": "screen"
}
```

### `lint/island-unsized`

Incorrect:

```json
{
  "blocks": [
    {
      "fallback": {
        "title": "Fleet map"
      },
      "id": "map",
      "name": "fleet-map",
      "type": "island"
    }
  ],
  "id": "s",
  "title": "Queue",
  "type": "screen"
}
```

Correct:

```json
{
  "blocks": [
    {
      "fallback": {
        "title": "Fleet map"
      },
      "id": "map",
      "name": "fleet-map",
      "size": {
        "height": 240,
        "width": 390
      },
      "type": "island"
    }
  ],
  "id": "s",
  "title": "Queue",
  "type": "screen"
}
```

### `lint/label-empty`

Incorrect:

```json
{
  "blocks": [
    {
      "action": "go",
      "id": "go",
      "label": " ",
      "type": "button"
    }
  ],
  "id": "s",
  "title": "Queue",
  "type": "screen"
}
```

Correct:

```json
{
  "blocks": [
    {
      "action": "go",
      "id": "go",
      "label": "Go",
      "type": "button"
    }
  ],
  "id": "s",
  "title": "Queue",
  "type": "screen"
}
```

### `lint/label-long`

Incorrect:

```json
{
  "blocks": [
    {
      "action": "merge",
      "id": "go",
      "label": "Merge every pull request that is green",
      "type": "button"
    }
  ],
  "id": "s",
  "title": "Queue",
  "type": "screen"
}
```

Correct:

```json
{
  "blocks": [
    {
      "action": "merge",
      "id": "go",
      "label": "Merge green PRs",
      "type": "button"
    }
  ],
  "id": "s",
  "title": "Queue",
  "type": "screen"
}
```

### `lint/label-twice`

Incorrect:

```json
{
  "blocks": [
    {
      "buttons": [
        {
          "action": "ship",
          "id": "a",
          "label": "Go",
          "type": "button"
        },
        {
          "action": "stage",
          "id": "b",
          "label": "Go",
          "type": "button"
        }
      ],
      "id": "c",
      "title": "Next",
      "type": "card"
    }
  ],
  "id": "s",
  "title": "Queue",
  "type": "screen"
}
```

Correct:

```json
{
  "blocks": [
    {
      "buttons": [
        {
          "action": "ship",
          "id": "a",
          "label": "Ship",
          "type": "button"
        },
        {
          "action": "stage",
          "id": "b",
          "label": "Stage",
          "type": "button"
        }
      ],
      "id": "c",
      "title": "Next",
      "type": "card"
    }
  ],
  "id": "s",
  "title": "Queue",
  "type": "screen"
}
```

### `layout/hero-slop`

Incorrect:

```json
{
  "blocks": [
    {
      "id": "kpi",
      "items": [
        {
          "label": "Open",
          "value": 12
        },
        {
          "label": "Running",
          "value": 4
        },
        {
          "label": "Queued",
          "value": 8
        },
        {
          "label": "Blocked",
          "value": 1
        },
        {
          "label": "Merged",
          "value": 19
        },
        {
          "label": "Failed",
          "value": 2
        },
        {
          "label": "Retries",
          "value": 5
        }
      ],
      "type": "stat"
    }
  ],
  "id": "s",
  "title": "Operations",
  "type": "screen"
}
```

Correct:

```json
{
  "blocks": [
    {
      "blocks": [
        {
          "id": "queue-kpi",
          "items": [
            {
              "label": "Open",
              "value": 12
            },
            {
              "label": "Running",
              "value": 4
            },
            {
              "label": "Queued",
              "value": 8
            },
            {
              "label": "Blocked",
              "value": 1
            }
          ],
          "type": "stat"
        }
      ],
      "header": "Queue",
      "id": "queue",
      "type": "section"
    },
    {
      "blocks": [
        {
          "id": "outcomes-kpi",
          "items": [
            {
              "label": "Merged",
              "value": 19
            },
            {
              "label": "Failed",
              "value": 2
            },
            {
              "label": "Retries",
              "value": 5
            }
          ],
          "type": "stat"
        }
      ],
      "header": "Outcomes",
      "id": "outcomes",
      "type": "section"
    }
  ],
  "id": "s",
  "title": "Operations",
  "type": "screen"
}
```

### `lint/level-blocks`

Incorrect:

```json
{
  "blocks": [
    {
      "markdown": "Line 0.",
      "type": "text"
    },
    {
      "markdown": "Line 1.",
      "type": "text"
    },
    {
      "markdown": "Line 2.",
      "type": "text"
    },
    {
      "markdown": "Line 3.",
      "type": "text"
    },
    {
      "markdown": "Line 4.",
      "type": "text"
    },
    {
      "markdown": "Line 5.",
      "type": "text"
    },
    {
      "markdown": "Line 6.",
      "type": "text"
    },
    {
      "markdown": "Line 7.",
      "type": "text"
    },
    {
      "markdown": "Line 8.",
      "type": "text"
    },
    {
      "markdown": "Line 9.",
      "type": "text"
    },
    {
      "markdown": "Line 10.",
      "type": "text"
    },
    {
      "markdown": "Line 11.",
      "type": "text"
    },
    {
      "markdown": "Line 12.",
      "type": "text"
    }
  ],
  "id": "s",
  "title": "Queue",
  "type": "screen"
}
```

Correct:

```json
{
  "blocks": [
    {
      "markdown": "Line 0.",
      "type": "text"
    },
    {
      "markdown": "Line 1.",
      "type": "text"
    },
    {
      "markdown": "Line 2.",
      "type": "text"
    },
    {
      "markdown": "Line 3.",
      "type": "text"
    },
    {
      "markdown": "Line 4.",
      "type": "text"
    },
    {
      "markdown": "Line 5.",
      "type": "text"
    },
    {
      "markdown": "Line 6.",
      "type": "text"
    },
    {
      "markdown": "Line 7.",
      "type": "text"
    },
    {
      "markdown": "Line 8.",
      "type": "text"
    },
    {
      "markdown": "Line 9.",
      "type": "text"
    },
    {
      "markdown": "Line 10.",
      "type": "text"
    },
    {
      "markdown": "Line 11.",
      "type": "text"
    }
  ],
  "id": "s",
  "title": "Queue",
  "type": "screen"
}
```

### `lint/menu-nested`

Incorrect:

```json
{
  "blocks": [
    {
      "id": "pack",
      "menu": [
        {
          "action": "rename",
          "label": "Rename"
        },
        {
          "label": "Move to",
          "menu": [
            {
              "action": "archive",
              "label": "Archive"
            },
            {
              "action": "share",
              "label": "Shared"
            }
          ]
        }
      ],
      "title": "Inspection pack",
      "type": "card"
    }
  ],
  "id": "s",
  "title": "Packs",
  "type": "screen"
}
```

Correct:

```json
{
  "blocks": [
    {
      "id": "pack",
      "menu": [
        {
          "action": "rename",
          "label": "Rename"
        },
        {
          "action": "archive",
          "label": "Move to archive"
        },
        {
          "action": "share",
          "label": "Move to shared"
        }
      ],
      "title": "Inspection pack",
      "type": "card"
    }
  ],
  "id": "s",
  "title": "Packs",
  "type": "screen"
}
```

### `css/motion`

Incorrect:

```css
.b-card{transition:opacity .2s, transform .2s}
@keyframes in{from{opacity:0;transform:none}to{opacity:1}}
.b-card{transition:height .2s}
```

Correct:

```css
.b-card{transition:opacity .2s, transform .2s}
```

### `lint/nav-depth`

Incorrect:

```json
{
  "blocks": [
    {
      "groups": [
        {
          "links": [
            {
              "href": "#home",
              "label": "Home"
            },
            {
              "current": true,
              "href": "#orders",
              "label": "Orders"
            }
          ]
        }
      ],
      "id": "top",
      "label": "main",
      "type": "nav",
      "variant": "bar"
    },
    {
      "blocks": [
        {
          "groups": [
            {
              "links": [
                {
                  "current": true,
                  "href": "#open",
                  "label": "Open"
                },
                {
                  "href": "#done",
                  "label": "Done"
                }
              ]
            }
          ],
          "id": "views",
          "label": "views",
          "type": "nav",
          "variant": "bar"
        },
        {
          "blocks": [
            {
              "groups": [
                {
                  "links": [
                    {
                      "current": true,
                      "href": "#newest",
                      "label": "Newest"
                    },
                    {
                      "href": "#oldest",
                      "label": "Oldest"
                    }
                  ]
                }
              ],
              "id": "sort",
              "label": "sort",
              "type": "nav",
              "variant": "bar"
            },
            {
              "markdown": "Three orders wait to ship.",
              "type": "text"
            }
          ],
          "id": "open",
          "title": "Open",
          "type": "modal"
        }
      ],
      "header": "Orders",
      "id": "orders",
      "type": "section"
    }
  ],
  "id": "s",
  "title": "Orders",
  "type": "screen"
}
```

Correct:

```json
{
  "blocks": [
    {
      "groups": [
        {
          "links": [
            {
              "href": "#home",
              "label": "Home"
            },
            {
              "current": true,
              "href": "#orders",
              "label": "Orders"
            }
          ]
        }
      ],
      "id": "top",
      "label": "main",
      "type": "nav",
      "variant": "bar"
    },
    {
      "blocks": [
        {
          "groups": [
            {
              "links": [
                {
                  "current": true,
                  "href": "#open",
                  "label": "Open"
                },
                {
                  "href": "#done",
                  "label": "Done"
                }
              ]
            }
          ],
          "id": "views",
          "label": "views",
          "type": "nav",
          "variant": "bar"
        },
        {
          "blocks": [
            {
              "markdown": "Three orders wait to ship.",
              "type": "text"
            }
          ],
          "id": "open",
          "title": "Open",
          "type": "modal"
        }
      ],
      "header": "Orders",
      "id": "orders",
      "type": "section"
    }
  ],
  "id": "s",
  "title": "Orders",
  "type": "screen"
}
```

### `nav/group-too-long`

Incorrect:

```json
{
  "blocks": [
    {
      "groups": [
        {
          "links": [
            {
              "current": true,
              "href": "#api",
              "icon": "folder",
              "label": "Api"
            },
            {
              "href": "#auth",
              "icon": "folder",
              "label": "Auth"
            },
            {
              "href": "#billing",
              "icon": "folder",
              "label": "Billing"
            },
            {
              "href": "#blocks",
              "icon": "folder",
              "label": "Blocks"
            },
            {
              "href": "#catalog",
              "icon": "folder",
              "label": "Catalog"
            },
            {
              "href": "#cli",
              "icon": "folder",
              "label": "Cli"
            },
            {
              "href": "#docs",
              "icon": "folder",
              "label": "Docs"
            },
            {
              "href": "#events",
              "icon": "folder",
              "label": "Events"
            },
            {
              "href": "#files",
              "icon": "folder",
              "label": "Files"
            },
            {
              "href": "#gateway",
              "icon": "folder",
              "label": "Gateway"
            },
            {
              "href": "#mobile",
              "icon": "folder",
              "label": "Mobile"
            },
            {
              "href": "#search",
              "icon": "folder",
              "label": "Search"
            },
            {
              "href": "#web",
              "icon": "folder",
              "label": "Web"
            }
          ],
          "title": "Code"
        }
      ],
      "id": "side",
      "label": "main",
      "type": "nav"
    }
  ],
  "id": "s",
  "title": "Workspace",
  "type": "screen"
}
```

Correct:

```json
{
  "blocks": [
    {
      "groups": [
        {
          "links": [
            {
              "current": true,
              "href": "#repos",
              "icon": "folder",
              "label": "Repositories"
            },
            {
              "href": "#threads",
              "icon": "chat",
              "label": "Threads"
            }
          ],
          "title": "Code"
        }
      ],
      "id": "side",
      "label": "main",
      "type": "nav"
    }
  ],
  "id": "s",
  "title": "Workspace",
  "type": "screen"
}
```

### `nav/missing-icon`

Incorrect:

```json
{
  "blocks": [
    {
      "groups": [
        {
          "links": [
            {
              "current": true,
              "href": "#inbox",
              "label": "Inbox"
            },
            {
              "href": "#settings",
              "icon": "gear",
              "label": "Settings"
            }
          ]
        }
      ],
      "id": "side",
      "label": "main",
      "type": "nav"
    }
  ],
  "id": "s",
  "title": "Workspace",
  "type": "screen"
}
```

Correct:

```json
{
  "blocks": [
    {
      "groups": [
        {
          "links": [
            {
              "current": true,
              "href": "#inbox",
              "icon": "inbox",
              "label": "Inbox"
            },
            {
              "href": "#settings",
              "icon": "gear",
              "label": "Settings"
            }
          ]
        }
      ],
      "id": "side",
      "label": "main",
      "type": "nav"
    }
  ],
  "id": "s",
  "title": "Workspace",
  "type": "screen"
}
```

### `lint/nesting`

Incorrect:

```json
{
  "blocks": [
    {
      "blocks": [
        {
          "blocks": [
            {
              "id": "step-note",
              "markdown": "Passed",
              "type": "text"
            }
          ],
          "header": "Test",
          "id": "step",
          "type": "section"
        }
      ],
      "id": "run",
      "title": "Build",
      "type": "card"
    },
    {
      "blocks": [
        {
          "id": "note",
          "markdown": "Runs from the last day.",
          "type": "text"
        }
      ],
      "id": "wrap",
      "type": "section"
    }
  ],
  "id": "s",
  "title": "Runs",
  "type": "screen"
}
```

Correct:

```json
{
  "blocks": [
    {
      "blocks": [
        {
          "id": "step",
          "title": "Test",
          "type": "row",
          "value": "passed"
        }
      ],
      "id": "run",
      "title": "Build",
      "type": "card"
    },
    {
      "id": "note",
      "markdown": "Runs from the last day.",
      "type": "text"
    }
  ],
  "id": "s",
  "title": "Runs",
  "type": "screen"
}
```

### `guard/no-inline-waiver`

Incorrect:

```json
{
  "blocks": [
    {
      "id": "t",
      "markdown": "Ready.",
      "type": "text"
    }
  ],
  "blocks-ignore": [
    "lint/title-long"
  ],
  "id": "s",
  "title": "Queue",
  "type": "screen"
}
```

Correct:

```json
{
  "blocks": [
    {
      "id": "t",
      "markdown": "Ready.",
      "type": "text"
    }
  ],
  "id": "s",
  "title": "Queue",
  "type": "screen"
}
```

### `render/no-name`

Incorrect:

```json
{
  "blocks": [
    {
      "type": ""
    }
  ],
  "id": "s",
  "title": "Bad",
  "type": "screen"
}
```

Correct:

```json
{
  "blocks": [
    {
      "id": "a",
      "markdown": "A note.",
      "type": "text"
    }
  ],
  "id": "s",
  "title": "Bad",
  "type": "screen"
}
```

### `render/no-size`

Incorrect:

```json
{
  "blocks": [
    {
      "id": "a",
      "markdown": "A note that is long enough to fill more than one line of the screen at 390 px wide",
      "type": "text"
    }
  ],
  "id": "s",
  "title": "Bad",
  "type": "screen"
}
```
```css
.b-text{height:0;padding:0;margin:0}
```

Correct:

```json
{
  "blocks": [
    {
      "id": "a",
      "markdown": "A note that is long enough to fill more than one line of the screen at 390 px wide",
      "type": "text"
    }
  ],
  "id": "s",
  "title": "Bad",
  "type": "screen"
}
```

### `lint/old-kind`

Incorrect:

```json
{
  "blocks": [
    {
      "id": "notes",
      "parts": [
        {
          "part": "para",
          "spans": [
            {
              "text": "Shipped on Monday."
            }
          ]
        }
      ],
      "type": "prose"
    },
    {
      "id": "pull",
      "series": [
        {
          "name": "Force",
          "x": [
            0,
            1
          ],
          "y": [
            20,
            24
          ]
        }
      ],
      "title": "Pull",
      "type": "plot"
    },
    {
      "axis": "Peak force",
      "boxes": [
        {
          "max": 31,
          "median": 26,
          "min": 20,
          "name": "Left",
          "q1": 24,
          "q3": 28
        }
      ],
      "id": "grip",
      "title": "Grip",
      "type": "boxplot"
    },
    {
      "columns": [
        "Mon"
      ],
      "grid": [
        {
          "cells": [
            {
              "value": 3
            }
          ],
          "name": "wk 1"
        }
      ],
      "id": "load",
      "title": "Load",
      "type": "heat"
    },
    {
      "action": "filter",
      "id": "effort",
      "name": "effort",
      "options": [
        {
          "label": "low",
          "value": "low"
        },
        {
          "label": "high",
          "value": "high"
        }
      ],
      "type": "chips"
    },
    {
      "bars": [
        {
          "label": "CPU",
          "sub": "4 of 8 cores",
          "tone": "warn",
          "value": 62
        }
      ],
      "id": "usage",
      "title": "Usage",
      "type": "steps"
    }
  ],
  "id": "s",
  "title": "Notes",
  "type": "screen"
}
```

Correct:

```json
{
  "blocks": [
    {
      "id": "notes",
      "parts": [
        {
          "part": "para",
          "spans": [
            {
              "text": "Shipped on Monday."
            }
          ]
        }
      ],
      "type": "text"
    },
    {
      "chart": "plot",
      "id": "pull",
      "series": [
        {
          "name": "Force",
          "x": [
            0,
            1
          ],
          "y": [
            20,
            24
          ]
        }
      ],
      "title": "Pull",
      "type": "chart"
    },
    {
      "axis": "Peak force",
      "boxes": [
        {
          "max": 31,
          "median": 26,
          "min": 20,
          "name": "Left",
          "q1": 24,
          "q3": 28
        }
      ],
      "chart": "box",
      "id": "grip",
      "title": "Grip",
      "type": "chart"
    },
    {
      "chart": "heat",
      "columns": [
        "Mon"
      ],
      "grid": [
        {
          "cells": [
            {
              "value": 3
            }
          ],
          "name": "wk 1"
        }
      ],
      "id": "load",
      "title": "Load",
      "type": "chart"
    },
    {
      "action": "filter",
      "id": "effort",
      "name": "effort",
      "options": [
        {
          "label": "low",
          "value": "low"
        },
        {
          "label": "high",
          "value": "high"
        }
      ],
      "type": "choice"
    },
    {
      "blocks": [
        {
          "bar": {
            "label": "CPU",
            "sub": "4 of 8 cores",
            "tone": "warn",
            "value": 62
          },
          "id": "cpu",
          "subtitle": "4 of 8 cores",
          "title": "CPU",
          "type": "row",
          "value": "62%"
        }
      ],
      "header": "Usage",
      "id": "usage",
      "type": "section"
    }
  ],
  "id": "s",
  "title": "Notes",
  "type": "screen"
}
```

### `render/overflow`

Incorrect:

```json
{
  "blocks": [
    {
      "id": "a",
      "markdown": "A note that is long enough to fill more than one line of the screen at 390 px wide",
      "type": "text"
    }
  ],
  "id": "s",
  "title": "Bad",
  "type": "screen"
}
```
```css
.b-text{margin-left:200px;width:300px}
```

Correct:

```json
{
  "blocks": [
    {
      "id": "a",
      "markdown": "A note that is long enough to fill more than one line of the screen at 390 px wide",
      "type": "text"
    }
  ],
  "id": "s",
  "title": "Bad",
  "type": "screen"
}
```

### `render/overlap`

Incorrect:

```json
{
  "blocks": [
    {
      "id": "a",
      "markdown": "A note that is long enough to fill more than one line of the screen at 390 px wide",
      "type": "text"
    },
    {
      "id": "b",
      "markdown": "A second note",
      "type": "text"
    }
  ],
  "id": "s",
  "title": "Bad",
  "type": "screen"
}
```
```css
.b-text{position:relative}
.b-text + .b-text{top:-30px}
```

Correct:

```json
{
  "blocks": [
    {
      "id": "a",
      "markdown": "A note that is long enough to fill more than one line of the screen at 390 px wide",
      "type": "text"
    },
    {
      "id": "b",
      "markdown": "A second note",
      "type": "text"
    }
  ],
  "id": "s",
  "title": "Bad",
  "type": "screen"
}
```

### `lint/overlay-stack`

Incorrect:

```json
{
  "blocks": [
    {
      "accessory": "chevron",
      "id": "log",
      "tap": {
        "sheet": "/screens/lanes/log"
      },
      "title": "Build log",
      "type": "row"
    }
  ],
  "id": "lane",
  "title": "Lane",
  "type": "sheet"
}
```

Correct:

```json
{
  "blocks": [
    {
      "accessory": "chevron",
      "id": "log",
      "tap": {
        "open": "/screens/lanes/log"
      },
      "title": "Build log",
      "type": "row"
    }
  ],
  "id": "lane",
  "title": "Lane",
  "type": "sheet"
}
```

### `lint/placeholder`

Incorrect:

```json
{
  "blocks": [
    {
      "id": "intro",
      "markdown": "Lorem ipsum dolor sit amet.",
      "type": "text"
    }
  ],
  "id": "s",
  "title": "Invoices",
  "type": "screen"
}
```

Correct:

```json
{
  "blocks": [
    {
      "id": "intro",
      "markdown": "Three invoices are due this week.",
      "type": "text"
    }
  ],
  "id": "s",
  "title": "Invoices",
  "type": "screen"
}
```

### `lint/primary-twice`

Incorrect:

```json
{
  "blocks": [
    {
      "buttons": [
        {
          "action": "ship",
          "id": "ship",
          "label": "Ship",
          "style": "primary",
          "type": "button"
        },
        {
          "action": "stage",
          "id": "stage",
          "label": "Stage",
          "style": "primary",
          "type": "button"
        }
      ],
      "id": "c",
      "title": "Deploy",
      "type": "card"
    }
  ],
  "id": "s",
  "title": "Queue",
  "type": "screen"
}
```

Correct:

```json
{
  "blocks": [
    {
      "buttons": [
        {
          "action": "ship",
          "id": "ship",
          "label": "Ship",
          "style": "primary",
          "type": "button"
        },
        {
          "action": "stage",
          "id": "stage",
          "label": "Stage",
          "style": "plain",
          "type": "button"
        }
      ],
      "id": "c",
      "title": "Deploy",
      "type": "card"
    }
  ],
  "id": "s",
  "title": "Queue",
  "type": "screen"
}
```

### `css/private-selector`

Incorrect:

```css
.b-card{color:var(--fg)}
/* .b-nope{} .as-nope{} */
.b-card__title, .b-card__nope{color:var(--fg)}
.as-surface, .as-title-label{color:var(--fg)}
```

Correct:

```css
.b-card__title{color:var(--fg)}
.as-surface, .as-title-label{color:var(--fg)}
```

### `css/raw-colour`

Incorrect:

```css
.b-card{color:var(--fg);background:var(--card) url(#red);border:1px solid currentColor;--brand:#1a73e8}
.b-card__title{display:grid;gap:8px;padding:4px;position:relative;outline:2px solid transparent;box-shadow:0 0 0 1px var(--edge, inherit)}
.b-card{border-color:#1a73e8}
```

Correct:

```css
.b-card{color:var(--fg);background:var(--card);border:1px solid currentColor}
```

### `shell/side-chrome`

Incorrect:

```json
{
  "blocks": [
    {
      "groups": [
        {
          "links": [
            {
              "current": true,
              "href": "#inbox",
              "icon": "inbox",
              "label": "Inbox"
            },
            {
              "href": "#settings",
              "icon": "gear",
              "label": "Settings"
            }
          ]
        }
      ],
      "id": "side",
      "label": "main",
      "type": "nav"
    },
    {
      "blocks": [
        {
          "id": "stats",
          "rows": [
            {
              "id": "active",
              "title": "Active lanes",
              "type": "row",
              "value": "4"
            }
          ],
          "type": "list"
        }
      ],
      "header": "Snapshot",
      "id": "snapshot",
      "type": "section"
    }
  ],
  "id": "s",
  "title": "Workspace",
  "type": "screen"
}
```

Correct:

```json
{
  "blocks": [
    {
      "groups": [
        {
          "links": [
            {
              "current": true,
              "href": "#inbox",
              "icon": "inbox",
              "label": "Inbox"
            },
            {
              "href": "#settings",
              "icon": "gear",
              "label": "Settings"
            }
          ]
        }
      ],
      "id": "side",
      "label": "main",
      "type": "nav"
    }
  ],
  "id": "s",
  "title": "Workspace",
  "type": "screen"
}
```

### `render/sibling-alignment`

Incorrect:

```json
{
  "blocks": [
    {
      "blocks": [
        {
          "id": "t1",
          "markdown": "Aligned card",
          "type": "text"
        }
      ],
      "id": "a",
      "title": "First",
      "type": "card"
    },
    {
      "blocks": [
        {
          "id": "t2",
          "markdown": "Inset drifted card",
          "type": "text"
        }
      ],
      "id": "b",
      "title": "Second",
      "type": "card"
    }
  ],
  "id": "s",
  "title": "Bad",
  "type": "screen"
}
```
```css
.b-card + .b-card{margin-inline:24px}
```

Correct:

```json
{
  "blocks": [
    {
      "blocks": [
        {
          "id": "t1",
          "markdown": "Aligned card",
          "type": "text"
        }
      ],
      "id": "a",
      "title": "First",
      "type": "card"
    },
    {
      "blocks": [
        {
          "id": "t2",
          "markdown": "Aligned sibling card",
          "type": "text"
        }
      ],
      "id": "b",
      "title": "Second",
      "type": "card"
    }
  ],
  "id": "s",
  "title": "Good",
  "type": "screen"
}
```

### `render/sticky-budget`

Incorrect:

```json
{
  "blocks": [
    {
      "id": "a",
      "markdown": "Main content below the header.",
      "type": "text"
    }
  ],
  "id": "s",
  "title": "Dashboard",
  "type": "screen"
}
```
```css
.b-screen > p{min-height:180px}
```

Correct:

```json
{
  "blocks": [
    {
      "id": "a",
      "markdown": "Main content below the header.",
      "type": "text"
    }
  ],
  "id": "s",
  "title": "Dashboard",
  "type": "screen"
}
```

### `lint/stream-no-id`

Incorrect:

```json
{
  "blocks": [
    {
      "blocks": [
        {
          "id": "t1-a",
          "parts": [
            {
              "part": "para",
              "spans": [
                {
                  "text": "Done."
                }
              ]
            }
          ],
          "type": "text"
        }
      ],
      "name": "Scout",
      "role": "agent",
      "type": "message"
    }
  ],
  "id": "s",
  "title": "Thread",
  "type": "screen"
}
```

Correct:

```json
{
  "blocks": [
    {
      "blocks": [
        {
          "id": "t1-a",
          "parts": [
            {
              "part": "para",
              "spans": [
                {
                  "text": "Done."
                }
              ]
            }
          ],
          "type": "text"
        }
      ],
      "id": "t1",
      "name": "Scout",
      "role": "agent",
      "type": "message"
    }
  ],
  "id": "s",
  "title": "Thread",
  "type": "screen"
}
```

### `lint/summary-long`

Incorrect:

```json
{
  "blocks": [
    {
      "blocks": [
        {
          "id": "t1-b",
          "name": "Test",
          "state": "done",
          "summary": "ran every test in the workspace with all features and the locked lockfile, all passed",
          "type": "tool"
        }
      ],
      "id": "t1",
      "name": "Scout",
      "role": "agent",
      "type": "message"
    }
  ],
  "id": "s",
  "title": "Thread",
  "type": "screen"
}
```

Correct:

```json
{
  "blocks": [
    {
      "blocks": [
        {
          "id": "t1-b",
          "name": "Test",
          "state": "done",
          "summary": "ran every test, all passed",
          "type": "tool"
        }
      ],
      "id": "t1",
      "name": "Scout",
      "role": "agent",
      "type": "message"
    }
  ],
  "id": "s",
  "title": "Thread",
  "type": "screen"
}
```

### `lint/tap-empty`

Incorrect:

```json
{
  "blocks": [
    {
      "blocks": [
        {
          "id": "t1-a",
          "parts": [
            {
              "part": "para",
              "spans": [
                {
                  "text": "Done."
                }
              ]
            }
          ],
          "type": "text"
        }
      ],
      "files": [
        {
          "name": "plan.pdf",
          "tap": {}
        }
      ],
      "id": "t1",
      "name": "You",
      "role": "owner",
      "type": "message"
    }
  ],
  "id": "s",
  "title": "Thread",
  "type": "screen"
}
```

Correct:

```json
{
  "blocks": [
    {
      "blocks": [
        {
          "id": "t1-a",
          "parts": [
            {
              "part": "para",
              "spans": [
                {
                  "text": "Done."
                }
              ]
            }
          ],
          "type": "text"
        }
      ],
      "files": [
        {
          "name": "plan.pdf",
          "tap": {
            "url": "https://example.com/plan.pdf"
          }
        }
      ],
      "id": "t1",
      "name": "You",
      "role": "owner",
      "type": "message"
    }
  ],
  "id": "s",
  "title": "Thread",
  "type": "screen"
}
```

### `render/tap-target`

Incorrect:

```json
{
  "blocks": [
    {
      "action": "go",
      "id": "go",
      "label": "Go",
      "type": "button"
    }
  ],
  "id": "s",
  "title": "Bad",
  "type": "screen"
}
```
```css
.b-button{min-width:0;min-height:0;height:28px}
```

Correct:

```json
{
  "blocks": [
    {
      "id": "go",
      "tap": {
        "action": "go"
      },
      "title": "Go",
      "type": "row"
    }
  ],
  "id": "s",
  "title": "Bad",
  "type": "screen"
}
```

### `lint/text-wall`

Incorrect:

```json
{
  "blocks": [
    {
      "markdown": "The lane waits for its review. The lane waits for its review. The lane waits for its review. The lane waits for its review. The lane waits for its review. The lane waits for its review. The lane waits for its review. The lane waits for its review. The lane waits for its review. The lane waits for its review. The lane waits for its review. The lane waits for its review. The lane waits for its review. The lane waits for its review. The lane waits for its review. The lane waits for its review. The lane waits for its review. The lane waits for its review. The lane waits for its review. The lane waits for its review. The lane waits for its review.",
      "type": "text"
    }
  ],
  "id": "s",
  "title": "Queue",
  "type": "screen"
}
```

Correct:

```json
{
  "blocks": [
    {
      "markdown": "The lane waits for its review.",
      "type": "text"
    }
  ],
  "id": "s",
  "title": "Queue",
  "type": "screen"
}
```

### `lint/title-long`

Incorrect:

```json
{
  "blocks": [
    {
      "markdown": "Nothing queued.",
      "type": "text"
    }
  ],
  "id": "s",
  "title": "Every lane that waits on the owner, the reviewer or the CI runner",
  "type": "screen"
}
```

Correct:

```json
{
  "blocks": [
    {
      "markdown": "Nothing queued.",
      "type": "text"
    }
  ],
  "id": "s",
  "title": "Waiting lanes",
  "type": "screen"
}
```

### `lint/tone-unknown`

Incorrect:

```json
{
  "blocks": [
    {
      "badge": {
        "text": "Budgetary",
        "tone": "orange"
      },
      "id": "q1",
      "subtitle": "Office fit-out",
      "title": "Q-1042",
      "type": "row"
    }
  ],
  "id": "s",
  "title": "Quotes",
  "type": "screen"
}
```

Correct:

```json
{
  "blocks": [
    {
      "badge": {
        "text": "Budgetary",
        "tone": "warn"
      },
      "id": "q1",
      "subtitle": "Office fit-out",
      "title": "Q-1042",
      "type": "row"
    }
  ],
  "id": "s",
  "title": "Quotes",
  "type": "screen"
}
```

### `render/tree`

Incorrect:

```json
{
  "blocks": [
    {
      "id": "g",
      "title": "Load",
      "type": "dial"
    }
  ],
  "id": "s",
  "title": "Bad",
  "type": "screen"
}
```

Correct:

```json
{
  "blocks": [
    {
      "id": "g",
      "title": "Load",
      "type": "card"
    }
  ],
  "id": "s",
  "title": "Bad",
  "type": "screen"
}
```

### `render/truncated`

Incorrect:

```json
{
  "blocks": [
    {
      "id": "a",
      "markdown": "A note that is long enough to fill more than one line of the screen at 390 px wide",
      "type": "text"
    }
  ],
  "id": "s",
  "title": "Bad",
  "type": "screen"
}
```
```css
.b-text{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
```

Correct:

```json
{
  "blocks": [
    {
      "id": "a",
      "markdown": "A note that is long enough to fill more than one line of the screen at 390 px wide",
      "type": "text"
    }
  ],
  "id": "s",
  "title": "Bad",
  "type": "screen"
}
```

### `lint/untitled`

Incorrect:

```json
{
  "blocks": [
    {
      "markdown": "Nothing queued.",
      "type": "text"
    }
  ],
  "id": "s",
  "type": "screen"
}
```

Correct:

```json
{
  "blocks": [
    {
      "markdown": "Nothing queued.",
      "type": "text"
    }
  ],
  "id": "s",
  "title": "Queue",
  "type": "screen"
}
```

No pair: `guard/baseline-grew`, `guard/baseline-stale`, `guard/capability-undeclared`, `contract/lost-confirm`, `contract/missing-action`, `contract/missing-data`, `contract/missing-field`, `explore/error-screen`, `render/frame-budget`, `guard/handlers-unlisted`, `css/no-restyle`, `guard/seed-missing`, `explore/sent-differs`, skill/stale, `guard/state-fixtures`, `theme/stale`, `theme/unpinned`, `explore/unanswered`, `explore/unstable`, `guard/unused-ignore`. Each judges a baseline, an app's answerer, the time a draw takes, the app's theme pin or its handler list, not a screen.
