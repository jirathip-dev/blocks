## MCP server

Run `blocks mcp` (from `cargo install blocks-cli`) to expose this binary's live catalog, JSON schemas, theme axes and tokens, guard rules, screen checker and pattern search over stdio JSON-RPC 2.0 with zero network access.

Claude Code:

```sh
claude mcp add blocks -- blocks mcp
```

Cursor (`.cursor/mcp.json`) or ACP / shed:

```json
{
  "mcpServers": {
    "blocks": {
      "command": "blocks",
      "args": ["mcp"]
    }
  }
}
```

Codex (`~/.codex/config.toml`):

```toml
[mcp_servers.blocks]
command = "blocks"
args = ["mcp"]
```
