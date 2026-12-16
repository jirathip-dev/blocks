use std::collections::BTreeMap;

use blocks_core::{
    Accept, Act, Bar, Block, Built, Button, ButtonStyle, Card, CardKind, CascaderField, CascaderOption, Choice,
    ChoiceOption, ColourField, Composer, ComposerChip, DateField, DatePresetToken, Diagram, Diff, Editor, Face,
    FaceName, Fallback, Field, FieldValue, Form, Hero, HeroLayout, Hunk, Image, Images, Island, IslandSize, Keyboard,
    Label, Lane, LaneState, LineError, List, Mark, MarkKind, Media, Modal, NavItem, Node, NumberField, Other, Pages,
    Part, PickerField, Queued, Row, Run, ScanField, Scene, Screen, SearchField, Secret, SecretField, Section,
    SectionFrame, Shown, SignatureField, SliderField, Span, Stage, Stat, Steps, Submit, Tap, Text, TextField,
    TickField, Tile, TimeField, ToggleField, Tone, Toned, UploadField, Web,
};
use blocks_html::site::fragment;
use serde_json::{Number, Value};

use crate::play;
use crate::ui::{
    b, bold, brand, heading, link_bar, link_row, listing, marked, open, page, para, row, section, span, text, Page,
};

const GROUPS: [(&str, &[&str]); 5] = [
    (
        "Content",
        &[
            "screen",
            "section",
            "card",
            "carousel",
            "text",
            "prose",
            "hero",
            "nav",
            "sidebar",
            "media",
            "images",
            "pages",
            "diagram",
            "hover_card",
            "alert",
            "skeleton",
        ],
    ),
    (
        "Data",
        &[
            "list",
            "row",
            "tree",
            "stat",
            "chart",
            "heat",
            "plot",
            "boxplot",
            "glance",
            "gauge",
            "table",
            "steps",
            "chips",
            "timeline",
            "pagination",
        ],
    ),
    (
        "Input",
        &[
            "button", "choice", "form", "lines", "composer", "tokens", "command", "filter", "toolbar", "keyrow", "run",
            "import",
        ],
    ),
    ("Overlays", &["modal", "sheet", "toast"]),
    ("Agent", &["message", "face", "tool"]),
];

const OVERLAYS: [&str; 3] = ["modal", "sheet", "toast"];

fn faces() -> Vec<Block> {
    let face = |id: &str, name: &str, face: FaceName, state: LaneState| {
        b!(Face(Face::new(name).id(id).face(face).state(state)))
    };
    vec![
        face("face-kook", "kook", FaceName::Kook, LaneState::Idle),
        face("face-owo", "owo", FaceName::Owo, LaneState::Working),
        face("face-zap", "zap", FaceName::Zap, LaneState::Done),
        face("face-tin", "tin", FaceName::Tin, LaneState::Needs),
        face("face-bit", "bit", FaceName::Bit, LaneState::Fail),
        face("face-dj", "dj", FaceName::Dj, LaneState::Idle),
        face("face-moss", "moss", FaceName::Moss, LaneState::Working),
        face("face-cat", "cat", FaceName::Cat, LaneState::Done),
    ]
}

fn place(x: f64, y: f64) -> Vec<Number> {
    [x, y].into_iter().filter_map(Number::from_f64).collect()
}

fn markup() -> Vec<Mark> {
    let mark = |id: &str, kind: MarkKind, at: Vec<Number>| Mark {
        id: id.into(),
        kind,
        at,
        ..Mark::default()
    };
    vec![
        Mark {
            to: Some(place(0.86, 0.95)),
            tone: Some(Tone::Warn),
            ..mark("best", MarkKind::Highlight, place(0.72, 0.1))
        },
        Mark {
            to: Some(place(0.7, 0.3)),
            ..mark("why", MarkKind::Arrow, place(0.45, 0.2))
        },
        Mark {
            text: Some("Launch week".into()),
            ..mark("note", MarkKind::Text, place(0.2, 0.12))
        },
        Mark {
            text: Some("1".into()),
            tone: Some(Tone::Info),
            ..mark("dip", MarkKind::Pin, place(0.36, 0.72))
        },
    ]
}

pub fn about(kind: &str) -> &'static str {
    match kind {
        "screen" => "A whole screen: its title and its blocks.",
        "section" => "A titled group of blocks, or a product's real screen in a laptop window or a phone.",
        "modal" => "A box over a screen: a dialog dragged by its header, a fixed confirm, or a tool window that resizes and folds to a pill.",
        "sheet" => "The modal kind under its older name: it reads as a dialog.",
        "card" => "A card with a title, a line and its actions.",
        "carousel" => "A strip of cards, stats or charts that scrolls sideways and snaps to each, with dots or a counter under it.",
        "text" => "Markdown, a tree of headings, paragraphs, lists, quotes and code, or one plain styled line.",
        "prose" => "The text kind's parts under their older name: write `text` with `parts`.",
        "hero" => "A page's opening: a title, a line, a picture, its actions.",
        "nav" => "Navigation: a side nav, an icon rail that opens on hover or pin and a drawer on a phone, one bar of links, or with the trail variant a breadcrumb whose middle levels fold into a … menu.",
        "sidebar" => "The nav kind's side nav under its older name: write `nav`.",
        "media" => "A picture or a video of a known size.",
        "images" => "A strip of images.",
        "pages" => "A document as the app's pictures of its pages: paged and zoomed, with its PDF.",
        "message" => "One message of a chat: who said it, its text as it streams in, its tool calls and files.",
        "hover_card" => "A trigger that opens a small preview card on a hover, a keyboard focus or a tap.",
        "tool" => "One tool call of an agent: its name, a summary, its state and a body that opens.",
        "diagram" => "A diagram from its source, with counts on its nodes.",
        "list" => "A list of rows, with the feed style entries in time order down one rail, or with the pairs style one entity's label/value details in one to three hairlined columns.",
        "row" => "One row: a title, a line, a value.",
        "stat" => "Figures: one tile, or a list of tiles.",
        "steps" => "A stepper with its current step, progress bars, or with the ticks style a strip of status ticks: an uptime bar, a run history or a compact stage strip.",
        "chart" => "Bars, stacked bars, a line, a combo or a donut, with its legend and table; with the word `plot`, lines over a number or time axis that stream in; with `box`, one box per category; with `heat`, a grid of cells coloured by value.",
        "heat" => "The chart kind's heat map under its older name: write `chart` with `chart: \"heat\"`.",
        "plot" => "The chart kind's plot under its older name: write `chart` with `chart: \"plot\"`.",
        "boxplot" => "The chart kind's box plot under its older name: write `chart` with `chart: \"box\"`.",
        "pagination" => "A pager: prev and next, seven page slots with gaps, a range readout and an optional page-size picker.",
        "gauge" => "One value from 0 to 100 on a face, with its number, named marks and small gauges beside it.",
        "glance" => "What an island and a widget show of one thing: a head and five forms, drawn by SwiftUI.",
        _ => about_more(kind),
    }
}

fn about_more(kind: &str) -> &'static str {
    match kind {
        "chips" => "The choice kind's chips under their older name: write `choice` with its `name`.",
        "button" => "A button that posts its action.",
        "choice" => "Options to pick: a question's buttons with a free answer, a grid of pictures, cards with an icon, subtitle and badge, chips kept under a name, or suggested follow-up prompts.",
        "form" => "Fields and a submit.",
        "composer" => "A message box, its pickers and its send action.",
        "tokens" => "A To: bar: picked recipients as tokens with a remove, and a filtered pick list of rows under it.",
        "filter" => "A structured facet filter bar with active chips, a two-step picker, and Clear all.",
        "toolbar" => "A slim bar of search, filter, view-switch and action items in start, center and end slots with one overflow menu, or with `style: \"status\"` a quiet bottom strip of live values.",
        "run" => "A command someone approves to run.",
        "config" => "Settings as fields.",
        "secret" => "A secret's input; its value is never sent back.",
        "diff" => "A file's diff.",
        "editor" => "A text editor and its errors.",
        "lines" => "Rows of fields with add and remove, totals and a balance check.",
        "web" => "A web view of a fixed height.",
        "scene" => "Workers at work, each in its state.",
        "island" => "An app's own component, its props in and events out.",
        "face" => "An ASCII face as an avatar: one of eight, each in its own colour, with a loop for idle, working, done, needs you and failed.",
        "keyrow" => "Terminal keys over a phone's keyboard: esc, tab, ctrl, the arrows, / | ~ and -; ctrl latches for the next key. It hides on a wide screen.",
        "terminal" => "A live terminal: rows of coloured text and a cursor in, keys, text and resizes out.",
        "table" => "Typed columns: sort, filter, totals, row select and export; rows on a phone.",
        "toast" => "A short line after an action, in a tone, with an optional undo.",
        "alert" => "A persistent inline banner in a tone, with a title, a markdown body, a dismiss and up to three actions: stale data, a degraded service, a load error with Retry.",
        _ => more(kind),
    }
}

fn more(kind: &str) -> &'static str {
    match kind {
        "skeleton" => "A loading placeholder shaped like what is coming: a line, text, a rect, a circle, a card, a list or a table, its shimmer still under Reduce Motion.",
        "command" => "A ⌘K palette: a search field over grouped commands with icons and shortcut keys, filtered as you type and run from the keyboard.",
        "tree" => "Nested nodes with guide lines that open and close in place, by pointer or arrow keys.",
        "timeline" => "Rows of bars on a day axis: move a bar or pull an edge, by pointer, keys or VoiceOver.",
        "import" => {
            "A spreadsheet import the app's server reads: upload, the column match and row errors, then one confirm."
        }
        _ => "",
    }
}

fn kind_of(b: &Block) -> String {
    let v = serde_json::to_value(b).unwrap_or_default();
    v.get("type").and_then(Value::as_str).unwrap_or_default().into()
}

fn button(id: &str, label: &str, style: ButtonStyle) -> Block {
    b!(Button(Button::new(label).id(id).style(style).action(id)))
}

fn chip(v: &str) -> ChoiceOption {
    ChoiceOption {
        value: v.into(),
        label: v.into(),
        ..ChoiceOption::default()
    }
}

fn field(name: &str, label: &str, value: FieldValue) -> Field {
    TextField::new(name).label(label).value(value).into()
}

fn toggle(name: &str, label: &str, on: bool) -> Field {
    ToggleField::new(name).label(label).value(FieldValue::Flag(on)).into()
}

fn picker(name: &str, label: &str, options: &[&str]) -> Field {
    let mut p = PickerField::new(name)
        .label(label)
        .options(options.iter().map(|o| (*o).to_string()).collect::<Vec<_>>());
    p.value = options.first().map(|o| FieldValue::Text((*o).into()));
    p.into()
}

fn sample_svg(alt: &str) -> Image {
    Image {
        src: "media/sample.svg".into(),
        alt: Some(alt.into()),
        caption: None,
        badge: None,
    }
}

fn holders() -> Vec<Block> {
    let screen = Screen::new().id("today").title("Today").blocks(vec![
        text("today-hint", "3 builds ran, 1 needs you."),
        marked("today-deploy", "Deploy", "waiting on review", "", Tone::Needs),
    ]);
    let sheet = Modal::new(
        "Add a check",
        vec![
            text("add-note", "Pick what runs on each push."),
            b!(Choice(
                Choice::new(vec![chip("lint"), chip("test"), chip("bench")])
                    .name("runs")
                    .id("add-runs")
                    .multi(true)
                    .selected(vec!["lint".to_string(), "test".to_string()])
            )),
            button("add-check", "add", ButtonStyle::Primary),
        ],
    )
    .id("add");
    let card = Card::new()
        .id("ship-notes")
        .kind(CardKind::Ask)
        .title("Ship the 0.4 notes?")
        .subtitle("asked 12 minutes ago · release")
        .badge(Label {
            text: "needs you".into(),
            tone: Some(Tone::Needs),
            ..Label::default()
        })
        .buttons(vec![
            button("ship", "ship", ButtonStyle::Primary),
            button("hold", "hold", ButtonStyle::Plain),
            button("discard", "discard", ButtonStyle::Destructive),
        ]);
    vec![
        b!(Screen(screen)),
        section(
            "due",
            "Due soon · 2",
            vec![
                b!(Row(row("due-cert", "Renew the cert", "expires Friday", "3d"))),
                b!(Row(row("due-keys", "Rotate keys", "monthly", "5d"))),
            ],
        ),
        b!(Sheet(sheet)),
        b!(Card(card)),
    ]
}

fn flock() -> Hero {
    let go = |label: &str, at: &str| Act {
        label: label.into(),
        tap: Some(open(&format!("gallery.html#{at}"))),
        ..Act::default()
    };
    Hero::new("Cooee")
        .id("flock")
        .layout(HeroLayout::Center)
        .logo("media/flock.svg")
        .wordmark("media/cooee-wordmark.svg")
        .subtitle("Talk to your crew, right where the work happens.")
        .actions(vec![go("Get Cooee", "kind-hero"), go("How it works", "kind-nav")])
}

fn words() -> Vec<Block> {
    let prose = Text::new()
        .parts(vec![
            heading("Release notes"),
            para(vec![span("The diff is now "), bold("typed"), span(" end to end.")]),
            Part::List {
                ordered: false,
                depth: None,
                start: None,
                items: vec![
                    vec![span("rows keep their place")],
                    vec![span("forms check as you type")],
                ],
            },
            Part::Quote {
                spans: vec![span("One shape, three renderers.")],
            },
            listing("rust", "Row::new(\"build\").value(Shown::Text(\"2m\".into()))"),
        ])
        .id("notes");
    let chart = Media::new("media/sample.svg", "a bar chart", 640_u32, 360_u32);
    let hero = Hero::new("Weekly report")
        .id("report")
        .subtitle("What moved, what waits, what broke.")
        .media(chart.clone())
        .actions(vec![Act {
            label: "open".into(),
            tap: Some(open("gallery.html#kind-hero")),
            ..Act::default()
        }]);
    let link = |label: &str| NavItem {
        label: label.into(),
        href: Some("gallery.html#kind-nav".into()),
        current: (label == "docs").then_some(true),
        ..NavItem::default()
    };
    let nav = link_bar("acme-nav", vec![link("docs"), link("guides"), link("changelog")])
        .brand(brand("Acme", "gallery.html#kind-nav"));
    let shots = ["home", "list", "form", "dark"].map(sample_svg).to_vec();
    vec![
        b!(Text(Text::new().id("green").markdown(
            "**Builds are green.** The last one took `2m 14s`, see https://github.com/jirathip-dev/blocks"
        ))),
        b!(Prose(prose)),
        b!(Hero(hero)),
        b!(Hero(flock())),
        b!(Nav(nav)),
        b!(Media(
            chart
                .id("downloads")
                .caption("Downloads by week, 8 weeks, marked up")
                .marks(markup())
        )),
        b!(Images(Images::new(shots).id("shots"))),
        b!(Diagram(release())),
    ]
}

fn release() -> Diagram {
    let source = "[*] --> queued\nqueued --> building\nbuilding --> review\nbuilding --> failed\nfailed --> building\nreview --> merged";
    let counts: BTreeMap<String, Number> = [
        ("queued", 4),
        ("building", 2),
        ("review", 1),
        ("failed", 0),
        ("merged", 12),
    ]
    .map(|(k, n)| (k.to_string(), Number::from(n)))
    .into_iter()
    .collect();
    let node = |state: Tone| Node {
        state: Some(state),
        ..Node::default()
    };
    let nodes: BTreeMap<String, Node> = [
        ("building", node(Tone::Working)),
        ("review", node(Tone::Needs)),
        ("failed", node(Tone::Fail)),
    ]
    .map(|(k, n)| (k.to_string(), n))
    .into_iter()
    .collect();
    Diagram::new(source)
        .id("release")
        .title("Release flow")
        .counts(counts)
        .nodes(blocks_core::Nodes::Map(nodes))
}

fn stage(id: &str, label: &str, sub: Option<&str>, tap: bool) -> Stage {
    Stage {
        id: id.into(),
        label: label.into(),
        sub: sub.map(Into::into),
        tap: tap.then(|| Tap {
            action: Some(format!("open-{id}")),
            ..Tap::default()
        }),
    }
}

fn bar(label: &str, value: u8, tone: Option<Tone>, sub: &str) -> Block {
    let bar = Bar {
        label: format!("{label} progress"),
        value,
        tone,
        sub: None,
    };
    let row = Row::new(label)
        .subtitle(Toned::Text(sub.into()))
        .value(Shown::Text(format!("{value}%")));
    Block::Row(Box::new(row.bar(bar)))
}

fn planner() -> Block {
    b!(Section(
        Section::new(vec![
            bar("Boiler service", 100, Some(Tone::Ok), "done Mon"),
            bar("Roof gutters", 40, None, "2 of 5 blocks"),
            bar("Fire door closers", 15, Some(Tone::Bad), "overdue since Fri"),
        ])
        .id("planner")
        .header("Planned maintenance")
    ))
}

fn figures() -> Vec<Block> {
    let tile = |label: &str, value: u64, unit: Option<&str>, tone: Option<Tone>| Tile {
        id: None,
        label: label.into(),
        value: Shown::Number(value.into()),
        unit: unit.map(Into::into),
        tone,
        spark: None,
        figure: None,
    };
    let rows = vec![
        marked("b-build", "Build", "green, 2 minutes ago", "2m", Tone::Done),
        marked("b-deploy", "Deploy", "waiting on review", "", Tone::Needs),
        marked("b-lint", "Lint", "3 warnings", "40s", Tone::Fail),
        marked("b-docs", "Docs", "published", "1m", Tone::Done),
        marked("b-bench", "Bench", "within budget", "6m", Tone::Done),
    ];
    vec![
        b!(List(List::new(rows).id("builds"))),
        marked(
            "build-212",
            "Build #212",
            "green · main · 2 minutes ago",
            "2m 14s",
            Tone::Done,
        ),
        b!(Stat(Stat::new().id("week").items(vec![
            tile("open", 3, None, None),
            tile("p50", 12, Some("ms"), None),
            tile("failing", 2, None, Some(Tone::Warn)),
        ]))),
    ]
    .into_iter()
    .chain(plans())
    .chain(
        blocks_core::samples()
            .into_iter()
            .filter(|(k, _)| *k == "chart")
            .map(|(_, b)| b),
    )
    .collect()
}

fn plans() -> [Block; 3] {
    [
        b!(Steps(
            Steps::new()
                .id("stop")
                .title("Stop 3 of 8 · Marlow Bakery")
                .steps(vec![
                    stage("stop", "Stop", Some("arrived 09:42"), true),
                    stage("lines", "Lines", Some("4 of 6 checked"), false),
                    stage("proof", "Proof", None, false),
                ])
                .current("lines")
        )),
        planner(),
        b!(Choice(
            Choice::new(vec![chip("low"), chip("medium"), chip("high"), chip("max")])
                .name("level")
                .id("level")
                .selected("medium")
        )),
    ]
}

fn input() -> Vec<Block> {
    let option = |value: &str, label: &str| ChoiceOption {
        value: value.into(),
        label: label.into(),
        ..ChoiceOption::default()
    };
    let choice = Choice::new(vec![
        option("friday", "Ship on Friday"),
        option("now", "Ship now"),
        option("later", "Hold for 0.5"),
    ])
    .action("when")
    .id("when")
    .question("When do the 0.4 notes ship?")
    .recommended("friday")
    .other(Other {
        placeholder: Some("other…".into()),
        r#for: None,
    });
    let icon = |value: &str, label: &str| ChoiceOption {
        src: Some(format!("media/{value}.svg")),
        ..option(value, label)
    };
    let icons = Choice::new(vec![
        icon("sample", "Chart"),
        icon("page", "Page"),
        icon("tiles", "Tiles"),
        icon("hero-paper", "Paper"),
    ])
    .action("set-icon")
    .id("icon")
    .question("App icon")
    .selected("page");
    let form = Form::new(vec![
        field("name", "Name", FieldValue::Text("Ada Lovelace".into())),
        field("email", "Email", FieldValue::Text("ada@example.com".into())),
        picker("plan", "Plan", &["team", "solo", "school"]),
        toggle("updates", "Updates", true),
    ])
    .id("signup")
    .submit(Submit {
        label: "sign up".into(),
        action: "sign-up".into(),
        ..Submit::default()
    });
    let pick = |name: &str, all: &[&str]| ComposerChip {
        name: name.into(),
        cur: all.first().map(|s| (*s).to_string()),
        all: all.iter().map(|s| (*s).to_string()).collect(),
        icon: None,
    };
    let composer = Composer::new("say")
        .id("say")
        .label("send")
        .placeholder("message the team")
        .chips(vec![
            pick("model", &["fast", "deep"]),
            pick("effort", &["medium", "high"]),
        ])
        .queued(vec![Queued {
            q: 1,
            text: "rerun the bench on main".into(),
        }]);
    let run = Run::new("approve", "cargo test --workspace --release", "4f2a9c1")
        .id("tests")
        .dir("crates")
        .touches("the test target only");
    vec![
        button("save", "save", ButtonStyle::Primary),
        button("preview", "preview", ButtonStyle::Plain),
        button("delete", "delete", ButtonStyle::Destructive),
        b!(Choice(choice)),
        b!(Choice(icons)),
        b!(Form(form)),
        b!(Composer(composer)),
        b!(Run(run)),
    ]
}

fn others() -> Vec<Block> {
    let settings = Form::new(vec![
        picker("region", "Region", &["eu-west", "us-east"]),
        field("retries", "Retries", FieldValue::Number(3.into())),
        toggle("notify", "Notify", false),
        SliderField::new("size", 80, 130)
            .label("Text size")
            .step(5)
            .unit("%")
            .value(110)
            .into(),
    ])
    .id("settings")
    .action("save-settings");
    let hunk = Hunk {
        at: "@@ -12,3 +12,4 @@".into(),
        old: Some(12),
        new: Some(12),
        lines: vec![
            " fn total(rows: &[Row]) -> u64 {".into(),
            "-    rows.len()".into(),
            "+    let n = rows.len();".into(),
            "+    n.try_into().unwrap_or(u64::MAX)".into(),
            " }".into(),
        ],
    };
    let lane = |id: &str, title: &str, stage: &str, state: LaneState| Lane {
        id: id.into(),
        title: title.into(),
        stage: Some(stage.into()),
        state,
        ..Lane::default()
    };
    let island = Island::new(
        "x-chart",
        Fallback {
            title: "Downloads by week".into(),
            subtitle: Some("the chart needs JS; 1,204 last week".into()),
            tap: None,
        },
    )
    .id("chart")
    .events(vec!["pick".to_string()])
    .size(IslandSize {
        aspect: Some("16:7".into()),
        ..IslandSize::default()
    });
    vec![
        b!(Config(settings)),
        b!(Secret(
            Secret::new("token", "save-token")
                .id("token")
                .label("API token")
                .placeholder("paste a token")
                .set(true)
        )),
        b!(Diff(Diff::new("src/lib.rs", vec![hunk]).id("change").summary("+2 −1"))),
        b!(Editor(
            Editor::new("notes", "# Notes\n\nShip on Friday.\nCheck the bench\n", "save-notes")
                .id("editor")
                .errors(vec![LineError {
                    line: 4,
                    message: "a line ends with no full stop".into(),
                }])
        )),
        b!(Web(Web::new("media/sample.svg", 240_u32).id("doc"))),
        b!(Scene(Scene::new().id("crew").label("Workers").lanes(vec![
            lane("w1", "build", "compile", LaneState::Working),
            lane("w2", "review", "read the diff", LaneState::Needs),
            lane("w3", "docs", "publish", LaneState::Done),
            lane("w4", "bench", "wait", LaneState::Idle),
        ]))),
        b!(Island(island)),
    ]
}

fn document() -> Block {
    let page = |n: u32, alt: &str| blocks_core::PageImage {
        src: "media/page.svg".into(),
        alt: format!("{alt}, page {n}"),
        width: 620,
        height: 877,
    };
    b!(Pages(
        Pages::new(vec![page(1, "Priced items"), page(2, "Terms"), page(3, "Acceptance")])
            .id("quote")
            .title("Quotation Q-0418")
            .note("Drawn by the app's server; zoom and paging send nothing.")
    ))
}

/// Every core kind's sample, one or more blocks each, in `Block::KINDS` order.
pub fn samples() -> Vec<(String, Vec<Block>)> {
    let picked = |kind: &str| {
        blocks_core::samples()
            .into_iter()
            .filter(|(k, _)| *k == kind)
            .map(|(_, b)| b)
            .collect::<Vec<_>>()
    };
    let all = [
        holders(),
        words(),
        figures(),
        input(),
        picked("lines"),
        others(),
        picked("table"),
        picked("toast"),
        vec![document()],
        [
            "timeline", "import", "message", "tokens", "filter", "toolbar", "tool", "modal", "sidebar", "heat", "plot",
            "chips", "boxplot", "glance", "gauge", "terminal", "tree", "command", "carousel",
        ]
        .into_iter()
        .flat_map(picked)
        .collect(),
        faces(),
        picked("keyrow"),
        picked("alert"),
        picked("skeleton"),
        blocks_core::samples()
            .into_iter()
            .filter_map(|(_, b)| match &b {
                Block::Steps(s) if s.ticks() => Some(b),
                Block::Nav(n) if n.trail() => Some(b),
                Block::Choice(c) if c.cards() || c.follow_up() => Some(b),
                Block::Section(s) if matches!(s.frame, Some(SectionFrame::Window | SectionFrame::Phone)) => Some(b),
                _ => None,
            })
            .collect(),
        picked("pagination"),
        picked("hover_card"),
        vec![paperwork()],
    ]
    .concat();
    Block::KINDS
        .iter()
        .map(|k| {
            let of: Vec<Block> = all.iter().filter(|b| kind_of(b) == *k).cloned().collect();
            ((*k).to_string(), of)
        })
        .collect()
}

/// Whether the static renderer draws this kind only through its fallback.
pub fn fallback_only(sample: &[Block]) -> bool {
    sample.iter().all(|b| {
        let html = fragment(&Built::new(serde_json::to_value(b).unwrap_or_default()), "");
        html.split('>').next().is_some_and(|tag| tag.contains("data-fallback"))
    })
}

fn groups(all: &[(String, Vec<Block>)]) -> Vec<(String, Vec<String>)> {
    let fb: Vec<&str> = all
        .iter()
        .filter(|(_, s)| fallback_only(s))
        .map(|(k, _)| k.as_str())
        .collect();
    let placed: Vec<&str> = GROUPS.iter().flat_map(|(_, ks)| ks.iter().copied()).collect();
    let keep = |ks: Vec<&str>| ks.into_iter().filter(|k| !fb.contains(k)).map(String::from).collect();
    let mut out: Vec<(String, Vec<String>)> = GROUPS
        .iter()
        .map(|(g, ks)| ((*g).to_string(), keep(ks.to_vec())))
        .collect();
    let rest = all
        .iter()
        .map(|(k, _)| k.as_str())
        .filter(|k| !placed.contains(k))
        .collect();
    out.push(("Other kinds".into(), keep(rest)));
    out.push((
        "Fallback only, no HTML view yet".into(),
        fb.into_iter().map(String::from).collect(),
    ));
    out.retain(|(_, ks)| !ks.is_empty());
    out
}

fn marker(kind: &str) -> Block {
    b!(Text(
        Text::new()
            .id(format!("fb-{kind}"))
            .markdown("No HTML view yet: this is its fallback")
            .tone(Tone::Warn)
    ))
}

fn slug(group: &str) -> String {
    format!(
        "group-{}",
        group.split_whitespace().next().unwrap_or(group).to_lowercase()
    )
}

fn lane(kind: &str, sample: &[Block], fb: bool) -> Block {
    let mut blocks = vec![text(&format!("about-{kind}"), about(kind))];
    blocks.extend(fb.then(|| marker(kind)));
    if OVERLAYS.contains(&kind) {
        let open_it = blocks_core::Button::new(format!("Open the {kind}"))
            .id(format!("open-{kind}"))
            .style(ButtonStyle::Primary)
            .tap(Tap {
                sheet: Some(format!("kind-{kind}.html")),
                ..Tap::default()
            });
        blocks.push(b!(Button(open_it)));
    } else {
        blocks.extend(sample.iter().cloned());
    }
    let page_link = blocks_core::Button::new(format!("The {kind} page"))
        .id(format!("go-{kind}"))
        .tap(open(&format!("kind-{kind}.html")));
    blocks.push(b!(Button(page_link)));
    section(&format!("kind-{kind}"), kind, blocks)
}

/// The gallery: every core kind's sample, grouped; the fallback-only group as the renderer has it; overlays open on a tap.
pub fn gallery(all: &[(String, Vec<Block>)]) -> Page {
    let groups = groups(all);
    let intro = text(
        "intro",
        &format!(
            "All {} core kinds, each drawn by the real HTML renderer from a sample this site builds with the typed API. Overlays (modal, sheet, toast) stay closed here: tap **Open** to see one over this page, and close it to come back. The kinds the renderer has no HTML view for yet draw the fallback every block carries, and say so.",
            all.len(),
        ),
    );
    let pick = |value: &str, label: String, href: String| ChoiceOption {
        value: value.into(),
        label,
        tap: Some(open(&href)),
        ..ChoiceOption::default()
    };
    let jump = Choice::new(
        std::iter::once(pick("all", format!("All {}", all.len()), "gallery.html".into()))
            .chain(
                groups
                    .iter()
                    .map(|(g, _)| pick(&slug(g), g.clone(), format!("#{}", slug(g)))),
            )
            .collect::<Vec<_>>(),
    )
    .id("jump")
    .action("jump")
    .selected("all");
    let egui = link_row(
        "egui",
        "The egui demo",
        "the same samples, drawn by the egui renderer on a canvas",
        "",
        &format!("{}egui/", crate::BASE),
    );
    let mut body = vec![intro, b!(Choice(jump))];
    for (g, ks) in &groups {
        let lanes: Vec<Block> = ks
            .iter()
            .filter_map(|k| all.iter().find(|(x, _)| x == k))
            .map(|(k, s)| lane(k, s, fallback_only(s)))
            .collect();
        body.push(b!(Section(
            Section::new(lanes).id(slug(g)).header(format!("{g} · {}", ks.len()))
        )));
    }
    body.push(section(
        "egui-demo",
        "",
        vec![b!(List(List::new(vec![egui]).id("egui-list")))],
    ));
    page(
        "gallery",
        "gallery.html",
        "Gallery",
        "Every core kind of blocks, drawn by its HTML renderer from a sample.",
        body,
    )
}

fn fallback_of(kind: &str, sample: &[Block]) -> Vec<Block> {
    let screen = Built::of(&Screen::new().blocks(sample.to_vec()));
    let first = screen.value().pointer("/blocks/0/fallback").cloned();
    match first.and_then(|f| serde_json::from_value::<Fallback>(f).ok()) {
        Some(f) => vec![
            text(
                "fb-note",
                &format!("What a renderer without `{kind}` draws: a row from the fallback the block carries."),
            ),
            section(
                "fb-drawn",
                "",
                vec![b!(Row(Row::new(f.title)
                    .id("fb-row")
                    .subtitle(blocks_core::Toned::Text(f.subtitle.unwrap_or_default()))))],
            ),
        ],
        None => vec![text(
            "fb-note",
            &format!("Every renderer draws `{kind}` itself: it carries no fallback."),
        )],
    }
}

/// One kind's page: its sample drawn, its Rust and JSON, its fallback, its style hooks and the kinds either side.
pub fn kind_page(all: &[(String, Vec<Block>)], at: usize, fields: &str) -> Option<Page> {
    let (kind, sample) = all.get(at)?;
    let md = crate::llms::kind(kind, sample, fields);
    let copy = Tap {
        copy: Some(md.clone()),
        ..Tap::default()
    };
    let json = play::json(&play::screen(kind, sample));
    let prev = all.get(at.checked_sub(1).unwrap_or(all.len() - 1))?;
    let next = all.get((at + 1) % all.len())?;
    let id = sample.first().and_then(Block::id).unwrap_or_default();
    let hooks = vec![
        b!(Row(row("hook-class", &format!(".b-{kind}"), "the block", ""))),
        b!(Row(row(
            "hook-kind",
            &format!("[data-block={kind}]"),
            "every block of the kind",
            ""
        ))),
        b!(Row(row("hook-id", &format!("[data-id={id}]"), "this one block", ""))),
    ];
    let link = |label: &str, href: String, current: bool| NavItem {
        label: label.into(),
        href: Some(href),
        current: current.then_some(true),
        ..NavItem::default()
    };
    let around = link_bar(
        "around",
        vec![
            link(&format!("← {}", prev.0), format!("kind-{}.html", prev.0), false),
            link("gallery", format!("gallery.html#kind-{kind}"), false),
            link(&format!("{} →", next.0), format!("kind-{}.html", next.0), false),
        ],
    );
    let tabs = link_bar(
        "tabs",
        vec![
            link("Rust", "#rust".into(), true),
            link("JSON", "#json".into(), false),
            link("edit in the playground →", format!("playground.html#k={kind}"), false),
        ],
    );
    let rust: Vec<Part> = play::cuts(sample)
        .iter()
        .flat_map(|c| {
            let at = format!("{}:{}–{}", c.file, c.from, c.to);
            [
                para(vec![Span {
                    link: Some(play::source_url(c)),
                    ..span(&at)
                }]),
                listing("rust", &c.code),
            ]
        })
        .collect();
    let mut drawn = vec![section("spec", "", sample.clone())];
    if fallback_only(sample) {
        drawn.insert(0, marker(kind));
    }
    let body = vec![
        text("about", about(kind)),
        b!(Button(Button::new("Copy page").id("copy-page").tap(copy))),
        section(
            "pair-sample",
            "",
            vec![
                section("drawn", "Drawn", drawn),
                section(
                    "sample",
                    "The sample",
                    vec![
                        b!(Nav(tabs)),
                        b!(Text(Text::new().parts(rust).id("rust"))),
                        b!(Text(Text::new().parts(vec![listing("json", &json)]).id("json"))),
                    ],
                ),
            ],
        ),
        section(
            "pair-hooks",
            "",
            vec![
                section("fallback", "Its fallback", fallback_of(kind, sample)),
                section("hooks", "Style hooks", vec![b!(List(List::new(hooks).id("hook-list")))]),
            ],
        ),
        b!(Nav(around)),
    ];
    let description = format!("{kind}: {} Drawn by blocks' HTML renderer.", about(kind));
    Some(page("gallery", &format!("kind-{kind}.html"), kind, &description, body)).map(|p| Page {
        screen: p.screen.id(format!("kind-{kind}")),
        js: "play.js",
        md: Some(md),
        ..p
    })
}

fn controls() -> [Field; 3] {
    let boxes = NumberField::new("boxes")
        .label("Boxes")
        .value(4)
        .min(1)
        .max(40)
        .suffix("boxes");
    let depot = CascaderField::new(
        "depot",
        vec![CascaderOption::new("th", "Thailand").children(vec![
            CascaderOption::new("bkk", "Bangkok").children(vec![
                CascaderOption::new("lkb", "Lat Krabang"),
                CascaderOption::new("bna", "Bang Na"),
            ]),
            CascaderOption::new("cnx", "Chiang Mai").children(vec![CascaderOption::new("mrm", "Mae Rim")]),
        ])],
    )
    .label("Depot");
    let away = DateField::new("away").label("Days away").range(true).presets(vec![
        DatePresetToken::Last7Days.into(),
        DatePresetToken::ThisMonth.into(),
    ]);
    [away.into(), boxes.into(), depot.into()]
}

fn paperwork() -> Block {
    let photos = UploadField::new("photos")
        .label("Photos of the damage")
        .accept(vec![Accept::Image])
        .capture(true)
        .many(true)
        .mb(10u32);
    let note = ScanField::new("note").label("Delivery note").max(20u32);
    let sign = SignatureField::new("sign").label("Received by");
    let pin = SecretField::new("pin").label("Order PIN").placeholder("4 digits");
    let order = SearchField::new("order").label("Order").placeholder("Search orders");
    let hours = TickField::new("hours")
        .label("Ada Lovelace")
        .subtitle("Rigger")
        .on(true)
        .keyboard(Keyboard::Number)
        .value(FieldValue::Text("8".into()))
        .was("was 7.5 h");
    let day = DateField::new("day")
        .label("Delivered on")
        .max("2026-12-31")
        .today(true);
    let start = TimeField::new("start")
        .label("Shift start")
        .min("06:00")
        .max("22:00")
        .step(15u32);
    let tag = ColourField::new("tag").label("Tag colour");
    let [away, boxes, depot] = controls();
    b!(Form(
        Form::new(vec![
            order.into(),
            hours.into(),
            day.into(),
            start.into(),
            away,
            boxes,
            depot,
            tag.into(),
            photos.into(),
            note.into(),
            sign.into(),
            pin.into()
        ])
        .id("claim")
        .submit(Submit {
            label: "send claim".into(),
            action: "send-claim".into(),
            ..Submit::default()
        })
    ))
}

#[cfg(test)]
mod tests {
    use blocks_core::{Block, Field};
    use serde_json::Value;

    use super::{about, samples};

    #[test]
    fn every_core_kind_has_a_blurb_and_a_sample() {
        let all = samples();
        assert_eq!(all.len(), Block::KINDS.len());
        for (kind, sample) in &all {
            assert!(!about(kind).is_empty(), "{kind}: no blurb");
            assert!(!sample.is_empty(), "{kind}: no sample");
        }
    }

    fn field_types(v: &Value, out: &mut Vec<String>) {
        match v {
            Value::Object(o) => {
                for f in o.get("fields").and_then(Value::as_array).into_iter().flatten() {
                    out.extend(f.get("type").and_then(Value::as_str).map(String::from));
                }
                o.values().for_each(|x| field_types(x, out));
            }
            Value::Array(a) => a.iter().for_each(|x| field_types(x, out)),
            _ => {}
        }
    }

    #[test]
    fn every_field_type_is_in_a_sample() {
        let mut used = Vec::new();
        field_types(&serde_json::to_value(samples()).unwrap(), &mut used);
        for t in Field::TYPES {
            assert!(used.iter().any(|u| u == t), "field type {t}: in no sample");
        }
    }
}
