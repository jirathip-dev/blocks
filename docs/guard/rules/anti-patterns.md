---
description: concrete DO vs DON'T pairs for production failures caught by guard and review
---

# Anti-Patterns (DO vs DON'T)

Each pair below comes from real regressions caught in production or review. Where a machine can catch it, the enforcing guard rule is linked by ID (see `rules.md` for full rule rows and auto-tested fixtures).

---

## 1. Dumping >12 dynamic items into a sidebar `NavGroup` (`nav/group-too-long`)

Sidebars are for stable top-level destinations, not unbounded lists of repositories, projects, customers, or threads. More than 12 direct links in one group breaks scanability on desktop and overflows the phone More sheet.

**DON'T**

```json
{
  "type": "nav",
  "id": "side",
  "label": "Workspace",
  "groups": [
    {
      "title": "Repositories",
      "links": [
        { "label": "repo-01", "icon": "folder", "href": "#r/1" },
        { "label": "repo-02", "icon": "folder", "href": "#r/2" }
      ]
    }
  ]
}
```
*(Repeated for 15–50 dynamic repos.)*

**DO** — keep `nav` to stable sections (<= 12 links per group) and put large dynamic collections in a searchable `picker` field or a dedicated index screen.

```json
{
  "type": "nav",
  "id": "side",
  "label": "Workspace",
  "groups": [
    {
      "title": "Workspace",
      "links": [
        { "label": "Overview", "icon": "home", "href": "#home" },
        { "label": "Repositories", "icon": "folder", "href": "#repos" },
        { "label": "Settings", "icon": "gear", "href": "#settings" }
      ]
    }
  ]
}
```

---

## 2. >10-option `choice` chip walls (`chips/too-many`)

Multi-row walls of filter or tag chips push content below the fold on both desktop and phones.

**DON'T**

```json
{
  "type": "choice",
  "id": "tags",
  "name": "tag",
  "options": [
    { "label": "api", "value": "api" },
    { "label": "auth", "value": "auth" }
  ]
}
```
*(11+ chip options wrapping across 3–5 rows.)*

**DO** — switch to a `form` containing a searchable `picker` (`search: true`, `multi: true` when selecting several).

```json
{
  "type": "form",
  "id": "tag-filter",
  "inline": true,
  "live": true,
  "action": "filter",
  "fields": [
    {
      "type": "picker",
      "name": "tag",
      "label": "Tags",
      "search": true,
      "multi": true,
      "options": ["api", "auth", "billing", "cli", "desktop", "guard", "mobile", "perf", "schema", "swift", "theme", "web"]
    }
  ]
}
```

---

## 3. Iconless nav rails (`nav/missing-icon`)

When a sidebar `nav` link omits both `icon` and `image`, the collapsed desktop rail and phone bottom tab bar fall back to single-letter initials that look broken and unreadable.

**DON'T**

```json
{
  "type": "nav",
  "id": "side",
  "label": "Main",
  "groups": [
    {
      "links": [
        { "label": "Inbox", "href": "#inbox" },
        { "label": "Settings", "href": "#settings" }
      ]
    }
  ]
}
```

**DO** — supply a built-in Blocks `icon` name (checked by `lint/icon-unknown`) or `image` on `brand`, every group link, and every `footer` link.

```json
{
  "type": "nav",
  "id": "side",
  "label": "Main",
  "groups": [
    {
      "links": [
        { "label": "Inbox", "icon": "inbox", "href": "#inbox" },
        { "label": "Settings", "icon": "gear", "href": "#settings" }
      ]
    }
  ]
}
```

---

## 4. Orphan `Snapshot` / page chrome in sidebars (`shell/side-chrome`)

Sidebar screens exist solely for navigation. Dropping snapshot widgets, status cards, KPI tiles, or lists next to a sidebar `nav` clutters the rail and breaks responsive phone drawers.

**DON'T**

```json
{
  "type": "screen",
  "id": "shell-side",
  "title": "Navigation",
  "blocks": [
    { "type": "nav", "id": "side", "label": "Main", "groups": [{ "links": [{ "label": "Home", "icon": "home", "href": "#home" }] }] },
    { "type": "card", "id": "snapshot", "title": "Snapshot", "blocks": [{ "type": "stat", "id": "s1", "label": "Open", "value": 4 }] }
  ]
}
```

**DO** — keep only `nav` (and an optional search-only `form` with no submit button) in the sidebar screen; place snapshot/status blocks in the main screen or `screen.status`.

```json
{
  "type": "screen",
  "id": "shell-side",
  "title": "Navigation",
  "blocks": [
    {
      "type": "nav",
      "id": "side",
      "label": "Main",
      "groups": [
        { "links": [{ "label": "Home", "icon": "home", "href": "#home" }] }
      ]
    }
  ]
}
```

---

## 5. Custom CSS overriding `.row` / `.card` / `.md` / `.b-*` (`css/no-restyle`, `css/private-selector`, `css/raw-colour`)

Overriding internal renderer selectors or hardcoding colours or pixel radii breaks theme switching, dark mode, accessibility contrast, and cross-renderer parity (SwiftUI and desktop do not read app CSS). Inline waivers in screen JSON (`guard/no-inline-waiver`) are rejected — record any required waiver only in `.blocks/baseline/<screen>.json` with a non-empty `reason`.

**DON'T**

```css
.row { padding: 4px 8px; background: #1e1e24; }
.card { border-radius: 14px; border: 1px solid #333; }
.md p { font-size: 13px; color: #999; }
.b-internal-wrapper { display: grid; }
```

**DO** — express look through the pinned theme (`style` axes + palette tokens). When an app stylesheet must adjust an app-owned layout, target only documented contract hooks (`.b-<kind>`, `.b-<kind>__<part>`, `.as-<finish>`, `[data-variant]`, `[data-tone]`) and theme CSS variables (`var(--s2)`, `var(--fg)`, `var(--card)`).

```css
.b-card[data-tone="warn"] {
  gap: var(--s3);
}
```

---

## 6. Duplicate modal `×` + `Close` (`lint/label-twice`, `lint/actions-many`)

Every `modal` already renders dismiss affordances (`close` / `cancel` + Escape + backdrop tap + swipe). Adding an extra `Close` button in `modal.actions` or inside `modal.blocks` creates duplicate dismiss controls with competing semantics.

**DON'T**

```json
{
  "type": "modal",
  "id": "inspect-run",
  "title": "Run log",
  "close": "Close",
  "actions": [{ "label": "Close", "action": "close" }],
  "blocks": [
    { "type": "text", "id": "log", "markdown": "Finished in 12s." },
    { "type": "button", "id": "close-btn", "label": "Close", "action": "close" }
  ]
}
```

**DO** — use `modal.close` (for inspection modals) or `modal.cancel` + `modal.done` (for edit/confirm modals), and reserve `modal.actions` for secondary non-dismiss actions.

```json
{
  "type": "modal",
  "id": "inspect-run",
  "title": "Run log",
  "close": "Close",
  "blocks": [
    { "type": "text", "id": "log", "markdown": "Finished in 12s." }
  ]
}
```

---

## 7. Static HTML design mockups instead of real Blocks JSON

Hand-coded `.html` / `.css` mockups drift immediately from Blocks' real kinds, layout constraints, pinned theme, and guard rules — forcing `impl` lanes to guess mappings and introducing slop.

**DON'T**

- Author bespoke `docs/design/<feature>/mockup.html` with inline `<style>` and fake DOM structure.
- Screenshot a custom HTML page that bypasses Blocks' renderer and guard probes.

**DO**

- Author real Blocks `Screen` JSON (and `layout.json` when shell navigation changes) using the workflow in `templates/design.md`.
- Render screenshots with `blocks check --shot <fixture>` at `1440x900` and `390x844` under the repo's pinned theme, and pass `blocks check --render` with **0 findings** before submitting for owner approval.
- Treat the approved Blocks JSON fixtures as the literal contract `impl` builds against.

---

## 8. Card-in-card soup and stacked single-row cards (`card/nested`)

Nesting a `card` inside another `card`, or stacking 3+ single-row `card` boxes inside one container, creates visual border soup where a hairlined `list` or flat `row` hierarchy belongs. Use `section` with `frame: "inset"` when cards must sit inside a framed group.

---

## 9. Over-pillified rows, cards, and headers (`chrome/over-pillified`)

More than 3 badges/pills on a single `row` or `card`, or more than 6 in one header or `section`, turns status chrome into noise. Keep at most 1–3 high-signal pills per item and promote secondary labels into plain metadata or table columns.

---

## 10. Generic AI marketing copy and repeated card kickers (`copy/ai-slop`)

Filler phrases (`"Welcome to..."`, `"Effortlessly..."`, `"Supercharge..."`, `"Seamless..."`, `"Unlock..."`, `"Empower..."`, `"All-in-one..."`, `"Get started today"`, `"Everything you need"`) and repeated eyebrow kickers across sibling cards obscure real domain state. Write concrete operational copy.

---

## 11. Unanchored KPI walls and operational hero banners (`layout/hero-slop`)

Placing more than 6 `stat` blocks or tiles in one ungrouped wall, or stacking eyebrow + `hero` + `stat` boilerplate above an operational screen, pushes primary work below the fold. Group stats into named sections of at most 6 metrics and omit marketing heroes on operational screens.

---

## 12. CSS anti-slop side-tabs, raw blur, and gray-on-color (`css/anti-slop`)

Avoid `border-left` / `border-inline-start` accent stripes on rounded cards, raw `backdrop-filter: blur(...)` outside Blocks' overlay tokens (`var(--glass-blur)`), and muted gray foreground text (`var(--mute)`) layered directly over tinted or colored surfaces. Run `blocks check --hook` at edit time for instant static feedback.

---

## 13. Escaped fixed overlays, misaligned sibling gutters, code bleed, and bloated mobile sticky chrome (`render/fixed-escape`, `render/sibling-alignment`, `render/code-overflow`, `render/sticky-budget`)

Rendering fixed-position overlays (`modal`, `.md`, `.sd`, `.tsts`) inside static sections or preview containers lets them escape their box and cover unrelated page content (`render/fixed-escape`). Per-block horizontal margin or width overrides drift peer sections/cards out of alignment (`render/sibling-alignment`), overriding `.pcode` / `.pcode > pre` containment lets long code lines bleed past their card (`render/code-overflow`), and stacking multi-row sticky headers above 18% of a 390 px viewport hides content while scrolling (`render/sticky-budget`).

**DON'T**

- Embed a live `modal` or `position: fixed` overlay inside a `section`, `card`, or static gallery/preview container.
- Add ad-hoc horizontal margins on individual `section`/`card` blocks, override `.pcode` `overflow` to `visible`, or stack multiple sticky nav/filter rows on mobile.

**DO**

- Mount overlays (`modal`, `toast`, sidebar `nav`) at their top-level screen/overlay slots and use regular inline flow blocks (`card` / `text`) for static previews.
- Let peer `section` and `card` containers inherit the screen's uniform gutters, keep `.pcode` contained with horizontally scrolling `<pre>`, and keep mobile sticky headers to one compact row (<= 18% of viewport height).
