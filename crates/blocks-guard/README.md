# blocks-guard

The guard of [blocks](https://github.com/jirathip-dev/blocks): the lint over a screen (`guard`), the kind catalog
(`catalog`), the screen model (`model`) and, behind the `testing` feature, the test helpers (`testing`), on top of
`blocks-core`.

```sh
cargo add blocks-guard
```

Apps usually depend on `blocks`, which re-exports this crate as `blocks::guard`, `blocks::catalog`, `blocks::model` and
`blocks::testing`. How an app pins and upgrades blocks:
[docs/consume.md](https://github.com/jirathip-dev/blocks/blob/main/docs/consume.md).
