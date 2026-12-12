# `diagram`

A diagram: a state chart from its source, with counts and its nodes; with `layout: layers`, a graph of its nodes and `edges` in layers top to bottom, each cycle's edges marked.

The Rust type `Diagram`; in TS, `diagram(fields: Diagram)` from `web/src/gen/builders.ts`.

## Fields

| field | type | |
|---|---|---|
| `counts` | `Record<string, number>` | optional |
| `edges` | `DiagramEdge[]` | optional |
| `id` | `string` | optional |
| `layout` | `DiagramLayout` | optional |
| `nodes` | `Nodes` | optional |
| `selected` | `string` | optional |
| `show` | `Expr` | optional |
| `source` | `string` | required |
| `title` | `string` | optional |

## A sample

```json
{
  "type": "diagram",
  "id": "flow",
  "title": "Flow",
  "source": "[*] --> a\na --> b"
}
```

## The tree it draws

```json
{
  "kind": "diagram",
  "id": "flow",
  "variant": null,
  "drawn": "native",
  "role": "group",
  "name": "Flow",
  "children": []
}
```
