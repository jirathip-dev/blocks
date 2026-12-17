# Example: `ok-choice-question`

A screen with no guard finding: start a new screen from it.

```json
{
  "blocks": [
    {
      "action": "month",
      "id": "month",
      "name": "month",
      "options": [
        {
          "label": "Sep · open",
          "value": "a"
        },
        {
          "label": "Oct · review",
          "value": "b"
        },
        {
          "label": "Nov · open",
          "value": "c"
        }
      ],
      "question": "Month",
      "selected": "b",
      "type": "choice"
    },
    {
      "id": "figures",
      "items": [
        {
          "label": "Sold",
          "value": "1,000"
        },
        {
          "label": "Paid",
          "value": "0"
        }
      ],
      "type": "stat"
    }
  ],
  "id": "s",
  "title": "S",
  "type": "screen"
}
```
