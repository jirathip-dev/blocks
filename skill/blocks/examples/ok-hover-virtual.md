# Example: `ok-hover-virtual`

A screen with no guard finding: start a new screen from it.

```json
{
  "blocks": [
    {
      "blocks": [
        {
          "actions": [
            {
              "action": "review",
              "label": "Review"
            }
          ],
          "badge": {
            "text": "Open",
            "tone": "ok"
          },
          "blocks": [
            {
              "id": "pr-1148-sum",
              "markdown": "Adds a preview card and windowed list and table rows.",
              "type": "text"
            }
          ],
          "figure": {
            "stack": [
              "Mira"
            ]
          },
          "id": "pr-1148-card",
          "subtitle": "Mira · 2 hours ago",
          "title": "PR #1148",
          "trigger": {
            "id": "pr-1148",
            "subtitle": "HoverCard and virtual rows",
            "title": "PR #1148",
            "type": "row"
          },
          "type": "hover_card"
        },
        {
          "actions": [
            {
              "action": "review",
              "label": "Review"
            }
          ],
          "badge": {
            "text": "Open",
            "tone": "ok"
          },
          "blocks": [
            {
              "id": "pr-1150-sum",
              "markdown": "Adds a preview card and windowed list and table rows.",
              "type": "text"
            }
          ],
          "figure": {
            "stack": [
              "Kit"
            ]
          },
          "id": "pr-1150-card",
          "subtitle": "Kit · yesterday",
          "title": "PR #1150",
          "trigger": {
            "id": "pr-1150",
            "subtitle": "HoverCard and virtual rows",
            "tap": {
              "action": "open",
              "values": {
                "id": "1150"
              }
            },
            "title": "PR #1150",
            "type": "row"
          },
          "type": "hover_card"
        }
      ],
      "header": "Pull requests",
      "id": "prs",
      "type": "section"
    },
    {
      "blocks": [
        {
          "id": "log",
          "rows": [
            {
              "id": "e0",
              "subtitle": "deploy held for review",
              "tap": {
                "action": "open",
                "values": {
                  "id": "e0"
                }
              },
              "title": "Event 0",
              "type": "row"
            },
            {
              "id": "e1",
              "subtitle": "deploy ok",
              "tap": {
                "action": "open",
                "values": {
                  "id": "e1"
                }
              },
              "title": "Event 1",
              "type": "row"
            },
            {
              "id": "e2",
              "subtitle": "deploy ok",
              "tap": {
                "action": "open",
                "values": {
                  "id": "e2"
                }
              },
              "title": "Event 2",
              "type": "row"
            },
            {
              "id": "e3",
              "subtitle": "deploy ok",
              "tap": {
                "action": "open",
                "values": {
                  "id": "e3"
                }
              },
              "title": "Event 3",
              "type": "row"
            },
            {
              "id": "e4",
              "subtitle": "deploy ok",
              "tap": {
                "action": "open",
                "values": {
                  "id": "e4"
                }
              },
              "title": "Event 4",
              "type": "row"
            },
            {
              "id": "e5",
              "subtitle": "deploy held for review",
              "tap": {
                "action": "open",
                "values": {
                  "id": "e5"
                }
              },
              "title": "Event 5",
              "type": "row"
            },
            {
              "id": "e6",
              "subtitle": "deploy ok",
              "tap": {
                "action": "open",
                "values": {
                  "id": "e6"
                }
              },
              "title": "Event 6",
              "type": "row"
            },
            {
              "id": "e7",
              "subtitle": "deploy ok",
              "tap": {
                "action": "open",
                "values": {
                  "id": "e7"
                }
              },
              "title": "Event 7",
              "type": "row"
            },
            {
              "id": "e8",
              "subtitle": "deploy ok",
              "tap": {
                "action": "open",
                "values": {
                  "id": "e8"
                }
              },
              "title": "Event 8",
              "type": "row"
            },
            {
              "id": "e9",
              "subtitle": "deploy ok",
              "tap": {
                "action": "open",
                "values": {
                  "id": "e9"
                }
              },
              "title": "Event 9",
              "type": "row"
            }
          ],
          "type": "list",
          "virtualize": true
        }
      ],
      "header": "Events",
      "id": "events",
      "type": "section"
    },
    {
      "blocks": [
        {
          "columns": [
            {
              "id": "ref",
              "kind": "text",
              "label": "Ref",
              "pin": "start"
            },
            {
              "id": "who",
              "kind": "text",
              "label": "Account"
            },
            {
              "digits": 0,
              "id": "amt",
              "kind": "number",
              "label": "Amount",
              "total": "sum"
            },
            {
              "id": "state",
              "kind": "text",
              "label": "State",
              "pin": "end"
            }
          ],
          "id": "ledger",
          "rows": [
            {
              "cells": {
                "amt": 1,
                "ref": "T-0",
                "state": "held",
                "who": "Account 0"
              },
              "id": "t0"
            },
            {
              "cells": {
                "amt": 2,
                "ref": "T-1",
                "state": "open",
                "who": "Account 1"
              },
              "id": "t1"
            },
            {
              "cells": {
                "amt": 3,
                "ref": "T-2",
                "state": "held",
                "who": "Account 2"
              },
              "id": "t2"
            },
            {
              "cells": {
                "amt": 4,
                "ref": "T-3",
                "state": "open",
                "who": "Account 3"
              },
              "id": "t3"
            },
            {
              "cells": {
                "amt": 5,
                "ref": "T-4",
                "state": "held",
                "who": "Account 4"
              },
              "id": "t4"
            },
            {
              "cells": {
                "amt": 6,
                "ref": "T-5",
                "state": "open",
                "who": "Account 5"
              },
              "id": "t5"
            },
            {
              "cells": {
                "amt": 7,
                "ref": "T-6",
                "state": "held",
                "who": "Account 6"
              },
              "id": "t6"
            },
            {
              "cells": {
                "amt": 8,
                "ref": "T-7",
                "state": "open",
                "who": "Account 7"
              },
              "id": "t7"
            },
            {
              "cells": {
                "amt": 9,
                "ref": "T-8",
                "state": "held",
                "who": "Account 8"
              },
              "id": "t8"
            },
            {
              "cells": {
                "amt": 10,
                "ref": "T-9",
                "state": "open",
                "who": "Account 9"
              },
              "id": "t9"
            }
          ],
          "title": "Ledger",
          "type": "table",
          "virtualize": true
        }
      ],
      "header": "Ledger",
      "id": "ledger-s",
      "type": "section"
    }
  ],
  "id": "s",
  "title": "Reviews",
  "type": "screen"
}
```
