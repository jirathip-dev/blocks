# The guard: a raw-UI ban, to copy

The guard sees only what is drawn from blocks. An app keeps hand-built UI out with its own `arch.toml` ban,
leaving its app blocks and islands as the one way out:

```toml
[[ban]]
pattern = "document.createElement"
paths = ["web/src/**"]
except = ["web/src/islands/**", "web/src/kinds/**"]
reason = "a screen is blocks: draw it through a kind, an app block or an island"
```
