use blocks_core::{
    Act, Block, Figure, List, Nav, NavCrumb, NavGroup, NavItem, NavLink, NavVariant, Part, Row, Screen, ScreenWidth,
    Section, Shown, Span, Tap, Text, Tone, Toned, Toolbar, ToolbarItem, ToolbarPriority,
};

use crate::looks::NAMES;

pub const REPO: &str = "https://github.com/jirathip-dev/blocks";

macro_rules! b {
    ($k:ident($e:expr)) => {
        blocks_core::Block::$k(Box::new($e))
    };
}
pub(crate) use b;

pub struct Page {
    pub file: String,
    pub title: String,
    pub description: String,
    pub screen: Screen,
    pub js: &'static str,
    pub md: Option<String>,
}

const LINKS: [(&str, &str); 4] = [
    ("Patterns", "pattern-ops.html"),
    ("Gallery", "gallery.html"),
    ("Playground", "playground.html"),
    ("Docs", "docs.html"),
];

pub(crate) const DOCS: [(&str, &str, &str); 9] = [
    ("Styles", "styles.html", "the nine looks and the tokens each one sets"),
    (
        "Look code",
        "look-code.html",
        "a whole look in one line, to share or keep",
    ),
    (
        "Numbers",
        "numbers.html",
        "first paint, update cost and the budgets CI holds",
    ),
    (
        "Behaviours",
        "behaviours.html",
        "fields that show, hide and check with no server",
    ),
    ("Islands", "islands.html", "an app's own component beside its fallback"),
    ("Streams", "streams.html", "a screen that grows as its data arrives"),
    (
        "Layout",
        "layout.html",
        "one screen placed on a phone and a wide screen",
    ),
    ("Examples", "examples.html", "colour schemes and design packs to wear"),
    ("llms.txt", "llms.txt", "every kind as markdown, for an agent"),
];

fn shelf(file: &str) -> &'static str {
    match file {
        "index.html" => "",
        "gallery.html" => "Gallery",
        "playground.html" => "Playground",
        f if f.starts_with("kind-") => "Gallery",
        f if f.starts_with("pattern-") => "Patterns",
        _ => "Docs",
    }
}

fn item(id: &str, label: &str, tap: Tap) -> ToolbarItem {
    ToolbarItem {
        id: Some(id.into()),
        label: label.into(),
        tap: Some(tap),
        priority: Some(ToolbarPriority::Low),
        ..ToolbarItem::default()
    }
}

fn top(file: &str) -> Block {
    let at = shelf(file);
    let links: Vec<ToolbarItem> = LINKS
        .iter()
        .map(|(l, h)| ToolbarItem {
            pressed: (*l == at).then_some(true),
            ..item(&format!("nav-{}", l.to_lowercase()), l, open(h))
        })
        .collect();
    let wear = |name: &str, label: &str| Act {
        label: label.into(),
        tap: Some(Tap {
            sheet: Some(format!("look:{name}")),
            ..Tap::default()
        }),
        ..Act::default()
    };
    let looks = NAMES
        .iter()
        .map(|(n, l)| wear(n, l))
        .chain([wear("shared", "Shared look from a link")])
        .collect();
    let look = ToolbarItem {
        id: Some("look".into()),
        label: format!("Look: {} ▾", NAMES.first().map_or("Default", |n| n.1)),
        menu: Some(looks),
        ..ToolbarItem::default()
    };
    let brand = ToolbarItem {
        priority: None,
        ..item("brand", "blocks", open("index.html"))
    };
    b!(Toolbar(
        Toolbar::new("Site")
            .id("site-top")
            .start(vec![brand])
            .center(links)
            .end(vec![item("nav-github", "GitHub", url(REPO)), look])
    ))
}

pub(crate) fn link_bar(label: &str, links: Vec<NavItem>) -> Nav {
    let groups = vec![NavGroup {
        title: None,
        links,
        wide: None,
    }];
    Nav::new(label, groups).id(label).variant(NavVariant::Bar)
}

/// A bar's brand: its `label` linking to `href`.
pub fn brand(label: &str, href: &str) -> NavLink {
    NavLink {
        label: label.into(),
        href: href.into(),
        ..NavLink::default()
    }
}

fn docs_bar(id: &str) -> Block {
    let links = DOCS
        .iter()
        .map(|(l, h, _)| NavItem {
            label: (*l).into(),
            href: Some((*h).into()),
            ..NavItem::default()
        })
        .collect();
    b!(Nav(link_bar(id, links)))
}

fn trail(title: &str) -> Block {
    let crumb = |label: &str, tap: Option<Tap>| NavCrumb {
        label: label.into(),
        tap,
        ..NavCrumb::default()
    };
    b!(Nav(Nav::new("Where you are", vec![])
        .id("trail")
        .variant(NavVariant::Trail)
        .items(vec![
            crumb("Docs", Some(open("docs.html"))),
            crumb(title, None)
        ])))
}

/// The Docs hub: a row for each page `DOCS` names.
pub fn docs() -> Page {
    let rows: Vec<Block> = DOCS
        .iter()
        .map(|(l, h, about)| link_row(&format!("to-{}", h.split('.').next().unwrap_or(h)), l, about, "", h))
        .collect();
    page(
        "docs",
        "docs.html",
        "Docs",
        "The deep-dive pages: looks, numbers, behaviours, islands, streams, layout, examples and llms.txt.",
        vec![b!(List(List::new(rows).id("docs-pages")))],
    )
}

pub fn page(id: &str, file: &str, title: &str, description: &str, body: Vec<Block>) -> Page {
    let note = text(
        "foot-note",
        "Every page here is a blocks `Screen`: no hand-written HTML. Source on GitHub.",
    );
    let foot = section("foot", "Docs", vec![docs_bar("foot-nav"), note]);
    let deep = shelf(file) == "Docs" && file != "docs.html";
    let blocks = [
        vec![top(file)],
        deep.then(|| trail(title)).into_iter().collect(),
        body,
        vec![foot],
    ]
    .concat();
    Page {
        file: file.into(),
        title: title.into(),
        description: description.into(),
        screen: Screen::new()
            .id(id)
            .title(title)
            .bar(false)
            .follow(false)
            .width(if matches!(file, "index.html" | "styles.html" | "docs.html") {
                ScreenWidth::Medium
            } else {
                ScreenWidth::Wide
            })
            .blocks(blocks),
        js: "blocks.js",
        md: None,
    }
}

pub fn text(id: &str, markdown: &str) -> Block {
    b!(Text(Text::new().id(id).markdown(markdown)))
}

pub fn section(id: &str, header: &str, blocks: Vec<Block>) -> Block {
    let s = Section::new(blocks).id(id);
    b!(Section(if header.is_empty() { s } else { s.header(header) }))
}

pub fn row(id: &str, title: &str, subtitle: &str, value: &str) -> Row {
    let r = Row::new(title).id(id);
    let r = if subtitle.is_empty() {
        r
    } else {
        r.subtitle(Toned::Text(subtitle.into()))
    };
    if value.is_empty() {
        r
    } else {
        r.value(Shown::Text(value.into()))
    }
}

pub fn marked(id: &str, title: &str, subtitle: &str, value: &str, state: Tone) -> Block {
    let f = Figure {
        state: Some(state),
        ..Figure::default()
    };
    b!(Row(row(id, title, subtitle, value).figure(f)))
}

pub fn link_row(id: &str, title: &str, subtitle: &str, value: &str, href: &str) -> Block {
    b!(Row(row(id, title, subtitle, value).tap(open(href))))
}

pub fn open(href: &str) -> Tap {
    Tap {
        open: Some(href.into()),
        ..Tap::default()
    }
}

pub fn url(href: &str) -> Tap {
    Tap {
        url: Some(href.into()),
        ..Tap::default()
    }
}

pub fn span(text: &str) -> Span {
    Span {
        text: text.into(),
        ..Span::default()
    }
}

pub fn bold(text: &str) -> Span {
    Span {
        bold: Some(true),
        ..span(text)
    }
}

pub fn code(text: &str) -> Span {
    Span {
        code: Some(true),
        ..span(text)
    }
}

pub fn heading(text: &str) -> Part {
    Part::Heading {
        level: 2,
        spans: vec![span(text)],
    }
}

pub fn para(spans: Vec<Span>) -> Part {
    Part::Para { spans }
}

pub fn listing(lang: &str, text: &str) -> Part {
    Part::Code {
        lang: Some(lang.into()),
        text: text.into(),
        fold: None,
        highlight: None,
        first: None,
        line: None,
        mark: None,
    }
}
