## Summary

Decision (revised after q2187): the showcase site wears the approved grey tile look, turned up: a wide two-column hero with a 64 px title and a slower, deeper build-up on the home page; every page is one blocks screen (link bar, page title, tiles on the dot grid); the gallery draws all 27 core kinds (one count, home and gallery) from fuller samples the site builds with the typed API, and the build works out from the renderer which kinds have no HTML view yet (7 today) and marks them *this is its fallback*; every page's buttons are #53's grey-edged boxes and its chips and tags square with a grey edge; schemes show the default pair and the site's own Paper side by side with JS off, and the look sheet switches the whole site with JS on; numbers show the browser bench from `docs/bench-blocks.json`, its memory figure labelled as the browser process (WebContent RSS) after 1,000 updates, and CI's six perf budgets.
Screens: home, gallery, one kind's page (stat), schemes (plus the look sheet open), numbers, behaviours, islands; each at 1440 and 390 wide, home and gallery also dark.
Open questions: none. The owner settled the last round's three: one page per kind stays beside the gallery, Paper stays light only, and measured perf times beside the budgets come in a later issue.

## Images

| Image | What it shows |
|---|---|
| `home-1440.png`, `home-390.png` | Home: a link bar tile (brand, the five pages, github), then a hero (title, one line, a picture of tiles, actions *see the kinds*, *github*, *docs* as links), four figure tiles, *what blocks is* in prose beside the Rust that builds the page, and a *Look around* list linking every page. At 390 the hero stacks and the links wrap under the brand |
| `home-dark-1440.png`, `home-dark-390.png` | The same in the default dark scheme, from the device setting |
| `gallery-1440.png`, `gallery-390.png` (and `-dark`) | Gallery: one jump link per kind, then five groups (layout, words and pictures, lists and figures, input, fallback only). Each kind is a tile: its name (a link to its page), one line, and a fuller sample inside a dashed box: a list of five rows with state markers, a diagram with five states and their counts, a form with four fields, a choice with three options, its default line and an *other* box, a composer with a queued message, its send button and two pickers, a card with a tag and three buttons, and so on. The kinds with no HTML view (worked out at build time: today config, diff, editor, island, scene, secret, web) carry an ochre marker, *No HTML view yet: this is its fallback*, and show a meaningful fallback row. Three across at 1440, one at 390 |
| `kind-stat-1440.png`, `kind-stat-390.png` | One kind's page: drawn (the sample, then several tiles with a unit and a tone), the sample JSON with its Rust line, the fallback a renderer without the kind draws, its style hooks, and previous and next kind links |
| `schemes-1440.png`, `schemes-390.png` | Schemes, JS off: three panels side by side (stacked at 390), each the same swatches, rows, figures and buttons in Default light, Default dark and Paper, then *Bring your own* and Paper's JSON. A *look* button sits above the panels |
| `schemes-sheet-1440.png`, `schemes-sheet-390.png` | JS on: the shell's look sheet open, listing *the app's own* (follows the device), Default light, Default dark and Paper; Paper is picked and the whole page wears it |
| `numbers-1440.png`, `numbers-390.png` | Numbers: where and how it was measured (machine, WebKit, date, runs), then figure tiles for first paint (cold, warm), one update (changed, inserted, 20 changed; time and bytes), weight (script gzipped; memory, labelled *browser process memory (WebContent RSS) after 1,000 updates*), and the six budgets CI holds, each marked *budget*. No other framework is named |
| `behaviours-1440.png`, `behaviours-390.png` | Follow-up issue: a form with a failing email check (brick marker and message), a toggle that shows *How often*, a disabled *sign up*, and the state and view it gives. Beside it, the rules and where they run (web, SwiftUI, static page with JS off) |
| `islands-1440.png`, `islands-390.png` | Follow-up issue: an island before it loads (its fallback row in its reserved 16:7 box) and mounted (a bar chart with one bar picked, and the line its `pick` event changed), its contract (name, props in, events out, size) and its Rust |

## Decisions

- **Every page is a blocks screen.** Link bar (`nav`), page title (the screen's title), then blocks. The site's CSS styles only the hooks (`.b-*`, `data-block`, `data-id`) on top of `blocks.css` and the default tokens; the mockups load `web/src/blocks.css` and `../neutral-default/tokens.css` as they are.
- **The tile look, turned up.** Each top-level block is a white square tile with a 1 px edge on the dot grid, 2 px seams within a group; section labels sit on the page. Text is 15 px instead of 13. The home hero's title is 64 px (40 at 390). The home page's build-up is slower and deeper than the default: each tile rises 24 px over 520 ms, starts 90 ms apart, and the last starts by 720 ms. The other pages keep the default build-up. Reduced motion: none.
- **Links, not forms.** The hero's actions are acts with a URL, so they render as `a.btn` and work with JS off. No page posts anything: Pages has no server.
- **The gallery draws fuller samples (q2187).** Each kind's sample is defined in the site with the typed API and drawn by the real HTML renderer; the mockup writes the markup the renderer gives for it. A kind's own page (`kind-stat`) still shows its `fixtures/blocks` sample. The kind list comes from the kinds the crate knows, and the fallback-only group is every kind the renderer draws through its fallback, so neither is a fixed list: the count on home and the gallery is that one number (27). The sample pictures stand in as `media/sample.svg`.
- **Shared controls as #53.** Buttons are square boxes with a 1 px grey edge (primary filled with ink, destructive with brick text, disabled greyed), never brackets; chips and tags are square with a grey edge, the picked chip filled with ink. The site's CSS sets this on the button, chip and tag hooks, so it holds on every page.
- **Paper, the site's own scheme.** Warm greys and an ink-blue accent; the state colours of the default, with brick and ochre a touch darker for the warmer page. Measured contrast on page and card: text 14.7 and 16.3, muted 6.6 and 7.3, accent 9.0 and 10.0, brick 4.9 and 5.4. It must pass `theme::gate` in CI; impl adjusts a value if it does not.
- **Sub-path and head.** Every link is relative, so the site works under `/blocks/`. Each page sets its title, description, `og:*` and `twitter:card` tags.

## Files

`build.mjs` writes the pages from its own samples, `fixtures/html` (for the kind page and to find the fallback-only kinds), `fixtures/blocks` and `docs/bench-blocks.json`; `render.sh` runs it and renders the PNGs with Playwright's cached headless Chromium (settled, reduced motion). `site.css` is the site's own stylesheet over the hooks; impl ports it. `media/` holds the hero picture and the sample picture. These files are mockups only: the real site is a Rust generator writing each page with `site::page`.

## Renders

`49-showcase/` at 8260a4d on the `design` branch.
