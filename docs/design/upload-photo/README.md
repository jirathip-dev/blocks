# Upload photo (#526)

Decision: an upload field with `style: photo` is drawn as one "Take photo" button. A tap opens the camera, or a photo picker where there is no camera; once taken, the button shows the photo with retake and remove. Upload fields without this style look and work as before.

## Images

| Image | What it shows |
|---|---|
| `empty-1440.png`, `empty-390.png` | The field before a photo is taken |
| `taken-1440.png`, `taken-390.png` | The field showing the taken photo with retake and remove |

## Renders

`526-upload-photo/` at 8260a4d on the `design` branch.
