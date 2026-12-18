# `composer`

A message box: its send action, its chips and the messages queued; each send, queue or steer carries `values.nonce`, a fresh random id a retry repeats. `look: "pill"` draws a glass pill of +, the field, `acts.mic` and `acts.call`, call turning into send once text is typed, and + opening `add`'s menu; `dictating` replaces the pill while the mic listens. `caret` tints the field's text caret a categorical series colour, as a thread's avatar is; left out, the caret keeps the theme's.

The Rust type `Composer`; in TS, `composer(fields: Composer)` from `web/src/gen/builders.ts`.

## Fields

| field | type | |
|---|---|---|
| `action` | `string` | required |
| `acts` | `Record<string, string>` | optional |
| `add` | `Act` | optional |
| `caret` | `SeriesColour` | optional |
| `chips` | `ComposerChip[]` | optional |
| `dictating` | `Dictating` | optional |
| `id` | `string` | optional |
| `label` | `string` | optional |
| `look` | `ComposerLook` | optional |
| `placeholder` | `string` | optional |
| `queued` | `Queued[]` | optional |
| `show` | `Expr` | optional |
| `values` | `Record<string, unknown>` | optional |
| `working` | `Working` | optional |

## A sample

```json
{
  "type": "composer",
  "id": "say",
  "action": "say",
  "placeholder": "message the team"
}
```

## The tree it draws

```json
{
  "kind": "composer",
  "id": "say",
  "variant": null,
  "drawn": "native",
  "role": "group",
  "name": "message the team",
  "children": []
}
```
