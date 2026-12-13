# blocks-server

Server-side SSE streaming and action handling for `blocks` screens.

## Layers

- **Core (default features)**: runtime-free, framework-free coordinator (`Hub`, `Stream`, `StreamEncoder`, `ScreenSource`, `Caller`, `Config`) with open-screen tracking, 50 ms op batching, `Last-Event-ID` resume, 15 s heartbeats, continuous brotli or gzip compression, and JSON/form action handling.
- **`axum` feature**: optional ready-made router (`blocks_server::axum::router`) with `AsyncScreenSource`, `SyncSource`, and a drop-guarded background batching driver.

See `docs/architecture/blocks-server/` for the full protocol, types, and caller examples.
