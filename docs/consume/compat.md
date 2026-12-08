# Consuming blocks: compatibility

The `compat` pipeline (`scripts/compat.sh`) runs at each PR head. It takes the last tag of this `SCHEMA_VERSION`
and of the one before, and runs that tag's crate and TS protocol tests on today's `fixtures/protocol`, one case per
row of the versioning table (`docs/schema.md`): `unknown-kind`, `unknown-field`, `unknown-word`, `unknown-op`,
`version-before`, `version-app`, `version-server`. A version with no tag yet is skipped.

## 3.0

3.0 is wire version 3 (`docs/architecture/kinds-merge/`). Six kinds fold into four:

- `chart` takes `plot`, `boxplot` and `heat`: `chart: "plot"`, `"box"` and `"heat"`.
- `text` takes `prose`: `parts` and `streaming`.
- `nav` takes `sidebar`: a side nav by default, a bar with `variant`.
- `choice` takes `chips`: `name` and `multi`, an optional `action`.
- `steps` keeps only the stepper: progress bars are rows with a `bar`.
- `images` and `media` stay two kinds.

An old name still reads and draws through 3.x, and `blocks check` warns with what to write (`lint/old-kind`); 4.0
retires them. A client that asks for version 2 gets each block under its 2.x name.

Rust callers change one line in four places: `Choice::new` loses its `action` argument; `Chart::new` is
`Named::new`; `Sidebar`, `Prose` and `Chips` are `Nav`, `Text` and `Choice`; the old `Nav::new` takes a label and
groups.

A single pick under a `name` (a `choice` that was `chips`) is sent as a string, not a list, on every renderer; an
empty multi pick is an empty list. An app on the web, React or the desktop that read a single `chips` pick as a list
reads a string at 3.0.
