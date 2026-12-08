# The guard: catalogs

A host that draws a screen it did not write, such as a model's reply, holds it to a catalog: a JSON file in the
host's repo naming the kinds allowed, the fields and actions per kind, a form's field types, the starts a link or a
loaded file may have, and the most blocks. `Catalog::read` refuses an unknown key, kind or field, a field no catalog
offers (`id`, `fallback`, `show`, `enabled`, `checks`, `set`), inputs on a kind that is no form, and a start that does
not end in `/` or `:`. `guard::lint_in(screen, catalog)` is `lint` plus these rules, on every block under the root;
with no catalog they see nothing.

The catalog rules each fire on one thing the catalog does not allow: `catalog/kind` (a kind), `catalog/field` (a
field), `catalog/action` (an action), `catalog/input` (a form field's type), `catalog/link` (a link's start),
`catalog/media` (a media source's start), `catalog/open` (a tap that opens a screen, a sheet or a thread) and
`catalog/size` (too many blocks). Each one's full row and fix is in [the rule table](../../skill/blocks/rules.md).

The bad fixtures are `fixtures/guard/bad/catalog/`, judged under `fixtures/guard/bad/catalog.json`.
