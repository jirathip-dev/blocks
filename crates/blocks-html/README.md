# blocks-html

The static HTML renderer of [blocks](https://github.com/jirathip-dev/blocks) (`site`) and the web bundle's JS, CSS and
font as embedded files (`web`), on top of `blocks-core`.

```sh
cargo add blocks-html
```

Apps usually depend on `blocks`, which re-exports this crate as `blocks::site` and `blocks::web`. How an app pins and
upgrades blocks: [docs/consume.md](https://github.com/jirathip-dev/blocks/blob/main/docs/consume.md).
