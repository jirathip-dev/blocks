# `carousel`

A horizontal snap-scrolling strip of child blocks (cards, stats, charts, media): `item_width` sizes each slide (default `"medium"`), `peek` shows the edge of the next one, edges fade while more lies past them, ‹ › buttons and the arrow, Home and End keys step through it on a wide screen and a swipe on a phone, and `indicators` draws dots (a counter past eight slides) or a `k / n` counter under it; with no blocks it shows `empty`.

The Rust type `Carousel`; in TS, `carousel(fields: Carousel)` from `web/src/gen/builders.ts`.

## Fields

| field | type | |
|---|---|---|
| `blocks` | `Block[]` | required |
| `empty` | `string` | optional |
| `id` | `string` | optional |
| `indicators` | `CarouselIndicator` | optional |
| `item_width` | `CarouselWidth` | optional |
| `label` | `string` | optional |
| `peek` | `boolean` | optional |
| `show` | `Expr` | optional |

## A sample

```json
{
  "type": "carousel",
  "id": "regions",
  "label": "Regional deployments",
  "blocks": [
    {
      "type": "card",
      "id": "eu-west",
      "title": "eu-west-1",
      "meta": "Canary healthy",
      "blocks": [
        {
          "type": "stat",
          "id": "eu-west-figures",
          "items": [
            {
              "label": "p99",
              "value": "84 ms",
              "tone": "ok"
            },
            {
              "label": "errors",
              "value": "0.02%"
            }
          ]
        }
      ]
    },
    {
      "type": "card",
      "id": "us-east",
      "title": "us-east-1",
      "meta": "Draining pool",
      "blocks": [
        {
          "type": "stat",
          "id": "us-east-figures",
          "items": [
            {
              "label": "p99",
              "value": "142 ms",
              "tone": "warn"
            },
            {
              "label": "errors",
              "value": "0.02%"
            }
          ]
        }
      ]
    },
    {
      "type": "card",
      "id": "ap-south",
      "title": "ap-southeast-1",
      "meta": "Queued",
      "blocks": [
        {
          "type": "stat",
          "id": "ap-south-figures",
          "items": [
            {
              "label": "p99",
              "value": "96 ms",
              "tone": "ok"
            },
            {
              "label": "errors",
              "value": "0.02%"
            }
          ]
        }
      ]
    },
    {
      "type": "text",
      "id": "carousel-note",
      "markdown": "Each region rolls out after the one before it."
    }
  ],
  "peek": true
}
```

## The tree it draws

```json
{
  "kind": "carousel",
  "id": "regions",
  "variant": null,
  "drawn": "native",
  "role": "region",
  "name": "Regional deployments",
  "children": [
    {
      "kind": "card",
      "id": "eu-west",
      "variant": null,
      "drawn": "native",
      "role": "group",
      "name": "eu-west-1",
      "children": [
        {
          "kind": "stat",
          "id": "eu-west-figures",
          "variant": null,
          "drawn": "native",
          "role": "group",
          "name": "eu-west-figures",
          "children": []
        }
      ]
    },
    {
      "kind": "card",
      "id": "us-east",
      "variant": null,
      "drawn": "native",
      "role": "group",
      "name": "us-east-1",
      "children": [
        {
          "kind": "stat",
          "id": "us-east-figures",
          "variant": null,
          "drawn": "native",
          "role": "group",
          "name": "us-east-figures",
          "children": []
        }
      ]
    },
    {
      "kind": "card",
      "id": "ap-south",
      "variant": null,
      "drawn": "native",
      "role": "group",
      "name": "ap-southeast-1",
      "children": [
        {
          "kind": "stat",
          "id": "ap-south-figures",
          "variant": null,
          "drawn": "native",
          "role": "group",
          "name": "ap-south-figures",
          "children": []
        }
      ]
    },
    {
      "kind": "text",
      "id": "carousel-note",
      "variant": null,
      "drawn": "native",
      "role": "group",
      "name": "carousel-note",
      "children": []
    }
  ]
}
```
