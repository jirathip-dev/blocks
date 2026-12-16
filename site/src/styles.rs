use blocks_core::theme::{LookCode, SchemeName};
use blocks_core::{
    Block, ButtonStyle, Card, Choice, ChoiceOption, List, Section, SectionFrame, Tap, Text, Toast, Tone,
};
use blocks_html::site::Look;
use serde_json::Value;

use crate::ui::{b, code, heading, link_row, listing, marked, page, para, row, section, span, text, Page};

type Named = (&'static str, &'static str, Look);

fn plain(v: Option<&Value>) -> String {
    match v {
        Some(Value::String(s)) => s.clone(),
        Some(v) => v.to_string(),
        None => String::new(),
    }
}

fn labels(all: Option<&Value>) -> String {
    let all: Vec<String> = all
        .and_then(Value::as_object)
        .into_iter()
        .flatten()
        .map(|(role, l)| {
            let at = |k: &str| plain(l.get(k));
            format!("{role}: {}…{} {}", at("prefix"), at("suffix"), at("case"))
        })
        .collect();
    if all.is_empty() {
        "as is".into()
    } else {
        all.join(" · ")
    }
}

fn value(axis: &str, l: &Look) -> String {
    let s = serde_json::to_value(&l.style).unwrap_or_default();
    match axis {
        "colour" => format!(
            "accent {} · {}",
            l.schemes.light.tokens.l.as_str(),
            l.schemes.dark.tokens.l.as_str()
        ),
        "space" | "radius" => format!("× {}", plain(s.get(axis))),
        "motion" => format!("× {} · {}", plain(s.get("motion")), plain(s.get("easing"))),
        "labels" => labels(s.get("labels")),
        _ => plain(s.get(axis)),
    }
}

const SPECIMEN: &str = "specimen.html";

fn button(id: &str, label: &str, style: ButtonStyle) -> Block {
    let tap = Tap {
        sheet: Some(SPECIMEN.into()),
        ..Tap::default()
    };
    b!(Button(blocks_core::Button::new(label).id(id).style(style).tap(tap)))
}

/// The toast a style specimen's button raises over /styles/: it shows the look and sends nothing.
pub fn specimen() -> Page {
    let note = Toast::new("A specimen: it wears the look and sends nothing");
    page(
        "specimen",
        SPECIMEN,
        "A specimen",
        "What a tap on a style specimen does.",
        vec![b!(Toast(note.id("specimen-note")))],
    )
}

fn code_of(name: &str, l: &Look) -> String {
    LookCode::new(l.style.clone(), SchemeName::new(name).ok())
        .map(|c| c.to_string())
        .unwrap_or_default()
}

fn codes(looks: &[Named]) -> Block {
    let rows: Vec<Block> = looks
        .iter()
        .map(|(n, label, l)| {
            let c = code_of(n, l);
            link_row(
                &format!("code-{n}"),
                label,
                "worn now",
                "",
                &format!("styles.html?look={c}"),
            )
        })
        .collect();
    section("code", "The nine looks", vec![b!(List(List::new(rows).id("four")))])
}

const TOKENS: [(&str, &str); 10] = [
    ("--bg", "page"),
    ("--card", "surface"),
    ("--edge", "outline"),
    ("--fg", "text"),
    ("--mute", "quiet text"),
    ("--l", "accent"),
    ("--g", "done"),
    ("--a", "waiting"),
    ("--r", "fail"),
    ("--c", "info"),
];

fn swatches(looks: &[Named]) -> Vec<Block> {
    let at = |s: &blocks_core::theme::Scheme, t: &str| {
        s.tokens
            .all()
            .into_iter()
            .find(|(k, _)| *k == t)
            .map(|(_, v)| v.as_str().to_string())
            .unwrap_or_default()
    };
    let lists = looks.iter().map(|(n, _, l)| {
        let rows: Vec<Block> = TOKENS
            .iter()
            .map(|(t, role)| {
                let v = format!("{} · {}", at(&l.schemes.light, t), at(&l.schemes.dark, t));
                b!(Row(row(&format!("sw-{n}{t}"), t, role, &v)))
            })
            .collect();
        b!(List(List::new(rows).id(format!("sw-{n}"))))
    });
    [text(
        "sw-standin",
        "**⚠ STAND-IN** · swatch: each row will lead with a chip filled with the token once blocks#1237 lands; until then, its light · dark value",
    )]
    .into_iter()
    .chain(lists)
    .collect()
}

fn chips(id: &str) -> Block {
    let chip = |v: &str| ChoiceOption {
        value: v.into(),
        label: v.into(),
        ..ChoiceOption::default()
    };
    b!(Choice(
        Choice::new(vec![chip("open"), chip("closed")])
            .name(id)
            .id(id)
            .selected("open")
    ))
}

fn rows(id: &str) -> Block {
    let all = [
        ("api", "build 812", "2 min"),
        ("web", "build 811", "9 min"),
        ("docs", "build 810", "1 h"),
    ];
    let rows = all
        .map(|(t, s, v)| b!(Row(row(&format!("{id}-{t}"), t, s, v))))
        .to_vec();
    b!(List(List::new(rows).id(id)))
}

fn sample(axis: &str, looks: &[Named]) -> Vec<Block> {
    let id = |s: &str| format!("{axis}-{s}");
    match axis {
        "colour" => swatches(looks),
        "type" => vec![b!(Text(
            Text::new().parts(vec![
                heading("Build log, Tuesday"),
                para(vec![span("Three builds ran; one waits on you. 1,284 ms.")])
            ])
            .id(id("prose"))
        ))],
        "space" => vec![rows(&id("rows"))],
        "radius" => vec![
            button(&id("save"), "save", ButtonStyle::Primary),
            button(&id("cancel"), "cancel", ButtonStyle::Plain),
            chips(&id("chips")),
        ],
        "motion" => vec![text(
            &id("rule"),
            "Each enter and settle runs its duration times **motion**, on the look's easing curve, and moves only `transform` and `opacity`. At 0, and under reduced motion, nothing moves.",
        )],
        "surface" => vec![b!(Card(
            Card::new()
                .id(id("card"))
                .title("Deploy to staging")
                .subtitle("waiting on review")
        ))],
        "fills" => vec![button(&id("approve"), "approve", ButtonStyle::Primary), chips(&id("chips"))],
        "marks" => vec![b!(List(
            List::new(vec![
                marked(&id("done"), "build 812", "", "", Tone::Done),
                marked(&id("needs"), "build 811", "", "", Tone::Needs),
                marked(&id("fail"), "build 810", "", "", Tone::Fail),
            ])
            .id(id("rows"))
        ))],
        "sections" => vec![section(&id("today"), "Today", vec![rows(&id("rows"))])],
        "page" | "current" | "frames" | "corners" | "sizes" => vec![
            b!(Card(
                Card::new()
                    .id(id("card"))
                    .title("Deploy to staging")
                    .subtitle("waiting on review")
            )),
            rows(&id("rows")),
        ],
        _ => vec![
            section(&id("recent"), "Recent", vec![button(&id("retry"), "retry", ButtonStyle::Plain)]),
            chips(&id("chips")),
        ],
    }
}

const AXES: [(&str, &str, &str); 15] = [
    ("colour", "Colour", "The 19 colour tokens, once for light and once for dark; the device picks which. Each pair passes `theme::gate`."),
    ("type", "Type", "The font design every label is set in."),
    ("space", "Space", "A multiplier of the paddings and gaps."),
    ("radius", "Radius", "A multiplier of the corner radius; 0 is square."),
    ("motion", "Motion", "A multiplier of every duration, and the curve it runs on; 0 is none."),
    ("surface", "Surface", "How a card's surface is drawn."),
    ("fills", "Fills", "How a tinted part is filled: the primary action, the picked chip."),
    ("marks", "Marks", "Whether a state mark is a symbol or its word."),
    ("sections", "Sections", "How a section's header shows: a title, or quiet."),
    ("page", "Page", "The page behind the blocks: the dot grid, or flat."),
    ("current", "Current", "How the selected sidebar row, tab and chip show: an accent bar or fill, or a soft grey fill."),
    ("frames", "Frames", "How surfaces stand apart: a 1 px line round each, or a fill with no line and rows split by one faint divider."),
    ("corners", "Corners", "One radius on every part, or nested: cards at the radius, rows and buttons at two thirds of it, chips and tabs as pills."),
    ("sizes", "Sizes", "The renderer's own text and control sizes, or readable: dense on a wide screen, larger text and 44 px targets on a phone."),
    ("labels", "Labels", "A case and up to 4 marks before or after a role's label."),
];

fn axis(looks: &[Named], (key, title, what): (&str, &str, &str)) -> Vec<Block> {
    let values: Vec<Block> = looks
        .iter()
        .map(|(n, label, l)| {
            let v = value(key, l);
            let (sub, val) = if key == "labels" {
                (v.as_str(), "")
            } else {
                ("", v.as_str())
            };
            b!(Row(row(&format!("{key}-is-{n}"), label, sub, val)))
        })
        .collect();
    let (lifted, inline): (Vec<Block>, Vec<Block>) = sample(key, looks)
        .into_iter()
        .partition(|b| matches!(b, Block::Section(_)));
    let framed = inline.iter().any(|b| matches!(b, Block::Card(_)));
    let blocks = [
        vec![text(&format!("{key}-what"), what)],
        inline,
        vec![b!(List(List::new(values).id(format!("{key}-values"))))],
    ]
    .concat();
    let own = Section::new(blocks).id(format!("axis-{key}")).header(title);
    let own = b!(Section(if framed { own.frame(SectionFrame::Inset) } else { own }));
    [vec![own], lifted].concat()
}

/// The Styles page: each axis of a look, a sample of it in the look worn, and its value in all nine.
pub fn styles(looks: &[Named]) -> Page {
    let paper = looks.iter().find(|(n, _, _)| *n == "paper").map(|(_, _, l)| l);
    let json = serde_json::to_string_pretty(&paper).unwrap_or_default();
    let own = Text::new().parts(vec![
        heading("Bring your own"),
        para(vec![
            span("A look is a scheme pair and a "),
            code("Style"),
            span(", defined by the app; these nine are this site's own. "),
            code("theme::gate"),
            span(" checks each scheme's contrast and colour distance, and this site's build runs it on all eighteen. Paper, as the page is handed it:"),
        ]),
        listing("json", &json),
    ])
    .id("own");
    let body = [
        vec![text(
            "intro",
            "A look is a light and a dark scheme plus a `Style`. Pick one with **Look** at the top: every page changes in place and keeps it. Each sample below wears the look you picked. The look code page (under Docs) carries a whole look in one line.",
        )],
        vec![codes(looks)],
        AXES.iter().flat_map(|a| axis(looks, *a)).collect(),
        vec![b!(Text(own))],
    ]
    .concat();
    page(
        "styles",
        "styles.html",
        "Styles",
        "Nine looks, each a scheme pair and a style: every axis, a sample of it, and its value in each look.",
        body,
    )
}

const PARTS: [(&str, &str, &str); 4] = [
    ("version", "one character; this reader takes 1", "1"),
    (
        "style",
        "5 characters, 6 once a later axis is set, 0-9 a-z: the axes packed as one number",
        "0lspy",
    ),
    (
        "labels",
        "~ then the role labels, URL-safe; left out when none",
        "~BAMv…",
    ),
    ("scheme", ". then a name; left out for blocks' own pair", ".console"),
];

const ORDER: [(&str, &str); 19] = [
    ("type", "default 0 · mono 1 · serif 2; inter 0 with its own digit"),
    ("space", "0, 0.25, 0.5 … 4 (17 steps)"),
    ("radius", "0, 0.25, 0.5 … 4 (17 steps)"),
    ("motion", "0, 0.25, 0.5 … 4 (17 steps)"),
    ("easing", "standard 0 · calm 1 · bouncy 2"),
    ("surface", "glass 0 · dashed 1 · solid 2"),
    ("fills", "tint 0 · outline 1 · solid 2"),
    ("buttons", "plain 0 · filled 1; pill 0 with its own digit"),
    ("marks", "symbols 0 · text 1"),
    ("sections", "title 0 · quiet 1"),
    ("figures", "default 0 · tabular 1"),
    ("spring", "no 0 · yes 1: easing spring, its easing digit 0"),
    ("inter", "no 0 · yes 1: type inter, its type digit 0"),
    ("page", "dots 0 · flat 1"),
    ("current", "bar 0 · fill 1"),
    ("frames", "line 0 · fill 1"),
    ("corners", "one 0 · nested 1"),
    ("sizes", "fit 0 · readable 1"),
    ("pill", "no 0 · yes 1: buttons pill, its buttons digit 0"),
];

/// The look code page: its parts, the axes in order, the labels and scheme rules, the nine's codes and app usage.
pub fn format(looks: &[Named]) -> Page {
    let parts: Vec<Block> = PARTS
        .iter()
        .map(|(t, s, v)| b!(Row(row(&format!("fp-{t}"), t, s, v))))
        .collect();
    let axes: Vec<Block> = ORDER
        .iter()
        .enumerate()
        .map(|(i, (t, v))| b!(Row(row(&format!("ax-{t}"), &format!("{}. {t}", i + 1), v, ""))))
        .collect();
    let four: Vec<Block> = looks
        .iter()
        .map(|(n, label, l)| b!(Row(row(&format!("ex-{n}"), label, "", &code_of(n, l)))))
        .collect();
    let usage = Text::new().parts(vec![
        listing("rust", "let look: LookCode = \"108bd0.paper\".parse()?;\nlook.style();   // a Style, every axis set\nlook.scheme();  // Some(\"paper\"): the app resolves it; None is theme::default()\nlook.to_string() == \"108bd0.paper\""),
        listing("ts", "mount({ root, layout, schemes, look: \"108bd0.paper\" });  // the app's own look\nlookCode.decode(\"108bd0.paper\");   // { style, scheme: \"paper\" }; throws on a bad code\nlookCode.encode(style, \"paper\");    // \"108bd0.paper\""),
    ])
    .id("f-usage");
    let body = vec![
        text("f-intro", "One code carries a whole look: the style on every axis, and the name of a scheme pair. It is short enough for a link, a chat line or an app's config."),
        section("f-code", "The code", vec![b!(List(List::new(parts).id("f-parts")))]),
        section("f-axes", "Style axes, in order", vec![
            text("f-axes-what", "Each axis is a digit of one number, the first the lowest; its first value is the default. A newer blocks adds an axis as a higher digit, so every old code reads the same. Space, radius and motion go in quarter steps; a style off a step has no code, and encoding it names the axis."),
            b!(List(List::new(axes).id("f-axis-list"))),
        ]),
        section("f-labels", "Labels", vec![text("f-labels-what", "For each decorated role, in the order kind, header, group, section, title, button, chip, back, said, picked: one byte of role × 3 + case (as-is, lower, upper), then the prefix and the suffix, each a length byte and its UTF-8, all as URL-safe base64.")]),
        section("f-scheme", "Scheme", vec![text("f-scheme-what", "The part after the dot only names a pair: a swag pack, or the app's own. blocks keeps no list of names and carries no colours. An app with no pair by that name wears the style on blocks' own pair and says so.")]),
        section("f-examples", "The nine", vec![b!(List(List::new(four).id("f-ex")))]),
        section("f-use", "In an app", vec![b!(Text(usage))]),
        text("f-wrong", "A code this reader cannot read (not a code, another version, made by a newer blocks, a bad labels part or scheme name) keeps the look you had and says why."),
    ];
    page(
        "look-code",
        "look-code.html",
        "Look code",
        "A whole blocks look in one short versioned code: its parts, the axes in order, labels, the scheme name and how an app reads it.",
        body,
    )
}
