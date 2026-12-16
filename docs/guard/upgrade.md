---
description: each release's breaking changes, with a pattern that finds the old usage and what to write
---

# Upgrading blocks: the breaking changes

One entry per release that breaks an app, oldest first. Each heading names the release (semver) and the wire's
`SCHEMA_VERSION` it ships. Under it, each breaking change: an extended regex (`grep -rnE '<pattern>'`) that finds
the old usage in Rust, TS, Swift and screen JSON, then what to write instead. Apply the entries after your current
pin, oldest to newest, as `upgrading-blocks.md` says.

## 2.x → 3.0.0 · `SCHEMA_VERSION` 2 → 3

Seven kinds merged into the kind that took them. The old names still read and draw in 3.x (`lint/old-kind`
warns on most of them) and are gone in a later `SCHEMA_VERSION`; write the new kind now. Fields keep their names.

### `prose` → `text`

- Rust: `Block::Prose\(` → `Block::Text(`
- TS: `\bprose\(|type: *["']prose["']` → `text(` / `type: "text"`, the same `parts`
- Swift: `\.prose\(` → `.text(`
- JSON: `"type": *"prose"` → `"type": "text"`

### `sidebar` → `nav`

- Rust: `Block::Sidebar\(` → `Block::Nav(`
- TS: `\bsidebar\(|type: *["']sidebar["']` → `nav(` / `type: "nav"`
- Swift: `\.sidebar\(` → `.nav(`
- JSON: `"type": *"sidebar"` → `"type": "nav"`

### `sheet` → `modal`

- Rust: `Block::Sheet\(` → `Block::Modal(`
- TS: `\bsheet\(|type: *["']sheet["']` → `modal(` / `type: "modal"`
- Swift: `Block\.sheet\b|\.sheet\( *Modal\(` → `.modal(Modal(` (SwiftUI's `.sheet(isPresented:)` is not a hit)
- JSON: `"type": *"sheet"` → `"type": "modal"`

### `boxplot` → `chart` with `chart: "box"`

- Rust: `Block::Boxplot\(` → `Block::Chart(Box::new(Chart::Box(…)))`
- TS: `\bboxplot\(|type: *["']boxplot["']` → `chart({ chart: "box", … })` / `type: "chart", chart: "box"`
- Swift: `\.boxplot\(` → `.chart(.box(…))`
- JSON: `"type": *"boxplot"` → `"type": "chart", "chart": "box"`

### `heat` → `chart` with `chart: "heat"`

- Rust: `Block::Heat\(` → `Block::Chart(Box::new(Chart::Heat(…)))`
- TS: `\bheat\(|type: *["']heat["']` → `chart({ chart: "heat", … })` / `type: "chart", chart: "heat"`
- Swift: `Block\.heat\b|(^|[^(])\.heat\( *Heat\(` → `.chart(.heat(…))`
- JSON: `"type": *"heat"` → `"type": "chart", "chart": "heat"`

### `plot` → `chart` with `chart: "plot"`

- Rust: `Block::Plot\(` → `Block::Chart(Box::new(Chart::Plot(…)))`
- TS: `\bplot\(|type: *["']plot["']` → `chart({ chart: "plot", … })` / `type: "chart", chart: "plot"`
- Swift: `Block\.plot\b|(^|[^(])\.plot\( *Plot\(` → `.chart(.plot(…))`
- JSON: `"type": *"plot"` → `"type": "chart", "chart": "plot"`

### `chips` → `choice` with its `name`

- Rust: `Block::Chips\(` → `Block::Choice(`
- TS: `\bchips\(|type: *["']chips["']` → `choice(` / `type: "choice"`, keeping `name`
- Swift: `\.chips\(` → `.choice(`
- JSON: `"type": *"chips"` → `"type": "choice"`, keeping `name`
