# blocks-core

The core contract of [blocks](https://github.com/jirathip-dev/blocks): typed UI blocks, their row diff and ops, the
device stream protocol and the theme rules, without the HTML renderer or the guard.

```sh
cargo add blocks-core
```

Apps usually depend on `blocks`, which re-exports this crate. How an app pins and upgrades blocks:
[docs/consume.md](https://github.com/jirathip-dev/blocks/blob/main/docs/consume.md).
