## Summary

Decision: the four pieces are options on the kinds that already exist, not new containers. `screen` gets `chrome` with a glass corner button and a bottom search pill. A start-side section gets a top bar and a pinned footer, and its current row is drawn as a pill. A chat's header becomes a centred glass pill that opens an end-side inspector column, or a sheet on a phone. The call pill is a chat part under the header, and tapping it opens the existing modal in sheet form.
Screens: the titleless home with its corner button and search pill, the wide split with the start bar, footer and inspector open, and the chat with the call pill, its reduced-motion still and the call settings sheet. Each is drawn at 1440 and 390.
Open questions: (1) On a phone, should #955's pull-down search replace the bottom search pill? This design keeps the pill as a `chrome.search` option and lets the app pick pull-down instead. (2) End and End call post their action with no confirm, as #921 asks, so they are drawn plain rather than `destructive`. A destructive style would need an exemption from the guard rule that requires a confirm. (3) Real glass is #924, which has not landed, so these shots wear plain `clean`.

## Images

| Image | What it shows |
|---|---|
| `home-titleless-light-1440.png`, `home-titleless-light-390.png` | #948. The screen has no title and no bar. Its only chrome is the corner button at the top right (Settings, gear icon). The chat list fills the screen, and the search pill floats over the bottom above the safe area. Tapping the pill focuses the screen's `search` field and posts its act. |
| `split-inspector-light-1440.png` | #950 and #951 at wide widths. The start column has a top bar of round glass icon actions (Search, New chat) beside the window controls, with no title. The selected chat (Scout) is a soft rounded pill, and the footer is pinned with a profile button (Ana Marlow) on the left and a round quick-create button on the right. The main column has the centred floating header pill (avatar and name), and the content fades under it. The end column is the open inspector: a header with a leading Close and a trailing More, a hero avatar and title, tabs, and a Shared card. The main column narrows to make room for it. |
| `split-inspector-light-390.png` | The same screen at phone width. The start column folds into its drawer (☰ Chats) as start columns do today. The inspector leaves the page and opens as a sheet when the header pill is tapped (shown here as the `scout` drawer button). |
| `chat-call-light-1440.png`, `chat-call-light-390.png` | #921. The first card is the call pill pinned under the chat header: the bird or avatar slot, the audio waveform, the `mm:ss` timer and an inline End. The second card is the same pill under reduced motion, with a steady dot in place of the waveform. The call settings sheet is open over the chat: a side sheet at 1440 and a bottom sheet at 390, holding Microphone (On or Muted), Audio output, Noise isolation and End call. |

## Reuse

- **Corner button and search pill (#948):** a new optional `chrome: { corner: Act, search: SearchField }` on `screen`. `corner` is the existing `Act` with an `icon` from the built-in line icons (`gear`, `search`, `plus` and the rest), and `search` is the existing `search` field with its act. It does not use a bar: a screen with `chrome` and no `title`, `back` or `actions` draws no top bar (#919).
- **Start bar and footer (#950):** a start section (`side: "start"`) gets optional `bar: Act[]` (icon-only round actions) and `foot: { profile: Act, quick: Act }`. Selection is the existing `Row.current`. Folding is the start column's existing `drawer`.
- **Header pill and inspector (#951):** a new optional `pill: { avatars, title, tap }` on `screen` (the same avatar strings `card.avatars` takes) toggles the end section (`side: "end"`) with `drawer` set. The inspector's own blocks are the existing `hero`, `choice` (tabs), `list` and buttons, so no new kinds are needed.
- **Call pill (#921):** a new optional `call` on `screen`, the chat's header, holding `{ avatar: Figure, since, tap, end }`. The bird slot is `Figure.avatar` (an app view in SwiftUI, a still image elsewhere). `tap` opens a standard `modal` with `phone: "sheet"`, and `end` is an `Act`.
- **Glass:** the theme's existing `surface` axis (`glass`, #924). There is no new token.
- **Motion:** the look's existing `--enter` duration and easing tokens, and the reduced-motion switch.

## Rules impl follows

- **Sizes:** the corner button and the bar's round actions are 36 pt circles with a `--hit` (44 px) tap target. The search pill, the header pill and the call pill have a full radius, and the call pill is 44 px tall. The header pill is centred on the main column, not on the window.
- **Names:** every icon-only control is named in the app's words (Settings, Search, New chat, Quick create, Close, More). The header pill is named "Scout, show details" or "hide details", following the inspector's state. The call pill's name is "Call with Scout, 02:14, call settings", and End is its own button named "End call". Pill tap and End post distinct actions, both are in the tab order, and both are reachable by VoiceOver.
- **Floating:** the corner button, search pill, header pill and call pill float over the content, and the list or chat scrolls under them with a fade at that edge. They never push the content down, and the content gets padding equal to their height so the last row stays reachable.
- **Inspector:** it is a column, not a modal. Opening it narrows the main column and closing it gives the width back, and focus moves into it on open and back to the pill on close. Below the phone width, the same tap opens it as a bottom sheet.
- **Phone search:** where #955's pull-down search is used, the app leaves `chrome.search` out and the corner button stays. The two never draw together.
- **Motion:** only `transform` and `opacity` move. The waveform's bars scale on Y. Under reduced motion the waveform is a steady dot, the pills and the inspector do not slide (they fade only), and the timer still counts.
- **Every renderer:** live web (`web/src`), the static site (pills drawn in their state, timer as given), SwiftUI (`.glassEffect` where `surface` is glass, the inspector as a trailing column or `.sheet`) and desktop (`blocks-desktop`, text through bidi and words). The fixtures at 390 and 1440 are: titleless home, split with the inspector shut and open, call pill active, call settings sheet open, and the reduced-motion still. Each has the long-text and empty stress cases.

## Stand-ins

Each one is marked "⚠ STAND-IN" in the images. Every missing piece is already filed: this wave (#979) builds them, and no new issues were needed.

- **Glass corner button and floating bottom search pill:** these are drawn as a screen action (top bar) and a search form at the bottom of the list. They are built by #948.
- **Start-column top bar, selected-row pill and pinned footer:** these are drawn as plain buttons, a note, and buttons in a labelled section. They are built by #950.
- **Centred floating header pill and inspector header buttons:** these are drawn as a full-width card and plain buttons. They are built by #951.
- **Floating voice call pill and its waveform:** these are drawn as cards with an `ok` dot and an End button. They are built by #921.
- **Glass itself:** `surface: glass` adds no rules yet. That is #924.
- **Motion frames:** a shot cannot pin a frame of motion, so the motion is specified in text above.

## blocks check

The check ran from this folder with the repo's own CLI over `screens/`, through `blocks check --all --render`, and ended with this line:

`3 screens checked: 0 new errors, 0 known, 0 ignored, 3 warnings. PASS`

The warnings are `lint/untitled` on `home` and `split`, which are titleless on purpose (#919), and `guard/handlers-unlisted`, because a design folder has no handler list.

## Files

- **Screens:** `screens/home-titleless.json`, `screens/split-inspector.json` and `screens/chat-call.json`, one per image.
- **Look:** `clean.css`, written from `site/looks.json` `clean` by `css()`. It stays on the plain `clean` style because #924 has not landed.
- **How they were drawn:** the shot harness (`web/shot/cli.ts`, WebKit) from `web/dist`, light scheme, at 1440 × 900 and 390 × 844, following `.drover/design.md`. There is no hand-written CSS.

## Renders

`979-glass-chrome/` at 80ab7bc
