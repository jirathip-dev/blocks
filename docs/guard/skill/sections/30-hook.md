## PostToolUse hook

Wire `blocks check --hook` as a `PostToolUse` hook in agent workspaces (`.claude/settings.json`) to run fast static guard checks on every edited screen fixture (`.json`) or stylesheet (`.css` / `.html`) and emit 1-line nudges with rule doc pointers:

```json
{
  "hooks": {
    "PostToolUse": [
      {
        "matcher": "Edit|Write|MultiEdit",
        "hooks": [
          {
            "type": "command",
            "command": "blocks check --hook"
          }
        ]
      }
    ]
  }
}
```
