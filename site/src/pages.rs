use blocks_core::{Act, Block, Hero, List, Media, Shown, Stat, Text, Tile};
use serde_json::Value;

use crate::ui::{b, link_row, listing, open, page, row, section, text, Page};

fn tile(value: &str, unit: &str, label: &str) -> Tile {
    Tile {
        id: None,
        label: label.into(),
        value: Shown::Text(value.into()),
        unit: (!unit.is_empty()).then(|| unit.into()),
        tone: None,
        spark: None,
        figure: None,
    }
}

fn stats(id: &str, items: Vec<Tile>) -> Block {
    b!(Stat(Stat::new().id(id).items(items)))
}

fn script_kb(bench: Option<&Value>) -> Option<String> {
    let n = bench?.pointer("/results/script_gzip_bytes/median")?.as_f64()?;
    Some(format!("{:.1}", n / 1024.0))
}

fn rows(id: &str, header: &str, items: &[(&str, &str, &str, &str)]) -> Block {
    let rows: Vec<Block> = items
        .iter()
        .map(|(k, t, sub, v)| b!(Row(row(&format!("{id}-{k}"), t, sub, v))))
        .collect();
    section(id, header, vec![b!(List(List::new(rows).id(format!("{id}-list"))))])
}

pub(crate) const POSITIONING: &str = "An AI-native, cross-platform UI framework. Write one typed Rust Screen; the web (DOM and React), SwiftUI and a static page draw it the same, and blocks-server streams only what changed.";

pub fn home(rules: usize) -> Page {
    let tiles = Media::new(
        "media/tiles.svg",
        "tiles of a screen settling into place",
        640_u32,
        400_u32,
    )
    .caption("This page is one too.");
    let act = |label: &str, tap| Act {
        label: label.into(),
        tap: Some(tap),
        ..Act::default()
    };
    let hero = Hero::new("blocks")
        .id("hero")
        .subtitle(POSITIONING)
        .media(tiles)
        .actions(vec![
            act("Open the gallery", open("gallery.html")),
            act("Try the playground", open("playground.html")),
            act("Read the docs", open("docs.html")),
        ]);
    let guards = format!("{}+ render and anti-slop guards", rules / 10 * 10);
    let targets = rows(
        "targets",
        "One screen, every target",
        &[
            ("web", "Web", "DOM and React, over the static HTML", "blocks.js"),
            ("swift", "SwiftUI", "native views from the same tree", "Swift package"),
            (
                "static",
                "Static page",
                "plain HTML that works with JS off",
                "no script",
            ),
            ("server", "blocks-server", "a screen once, then patches", "SSE"),
        ],
    );
    let gates = rows(
        "gates",
        "Guards an agent cannot skip",
        &[
            ("check", "blocks check", &guards, "--render"),
            (
                "inventory",
                "blocks inventory",
                "nothing a screen showed goes missing",
                "--contract",
            ),
            (
                "mcp",
                "blocks mcp, scaffold",
                "an agent drafts screens through tools",
                "MCP",
            ),
            ("skill", "skill/blocks", "Design Read and Delivery Gate", "skill"),
        ],
    );
    let patterns = section(
        "patterns",
        "Patterns",
        vec![b!(List(
            List::new(vec![
                link_row(
                    "p-ops",
                    "Ops dashboard",
                    "KPIs, filters, table, inspector",
                    "pattern",
                    "pattern-ops.html"
                ),
                link_row(
                    "p-agent",
                    "Agent console",
                    "chat, agent trace, diff, composer",
                    "pattern",
                    "pattern-agent.html"
                ),
            ])
            .id("patterns-list")
        ))],
    );
    let rust = Text::new()
        .parts(vec![listing(
            "rust",
            "Screen::new().id(\"home\").blocks(vec![\n  Block::Toolbar(Box::new(site_top)),\n  Block::Hero(Box::new(Hero::new(\"blocks\").subtitle(POSITIONING))),\n  Block::Section(Box::new(targets)),\n  Block::Section(Box::new(gates)),\n])",
        )])
        .id("code");
    let home = page(
        "home",
        "index.html",
        "blocks",
        POSITIONING,
        vec![
            b!(Hero(hero)),
            targets,
            gates,
            patterns,
            section("this-page", "This page, in Rust", vec![b!(Text(rust))]),
        ],
    );
    Page { js: "hero.js", ..home }
}

pub const SWATCHES: [&str; 10] = [
    "--bg", "--card", "--edge", "--fg", "--mute", "--l", "--g", "--a", "--r", "--c",
];

const BUDGETS: [(&str, &str, &str); 6] = [
    ("150", "µs", "diff a 200-row screen"),
    ("150", "µs", "apply its ops"),
    ("3", "ms", "serialize a 500 KB screen"),
    ("5", "ms", "parse a 500 KB screen"),
    ("10", "ms", "write a 500 KB screen as HTML"),
    ("300", "µs", "check a 200-node layout"),
];

fn measured(bench: &Value) -> Option<Vec<Block>> {
    let r = bench.get("results")?;
    let stat = |k: &str| -> Option<(f64, f64, f64)> {
        let s = r.get(k)?;
        Some((
            s.get("median")?.as_f64()?,
            s.get("min")?.as_f64()?,
            s.get("max")?.as_f64()?,
        ))
    };
    let ms = |k: &str, label: &str| -> Option<Tile> {
        let (m, lo, hi) = stat(&format!("{k}_ms"))?;
        let sent = stat(&format!("{k}_bytes")).map_or(String::new(), |(b, _, _)| format!(" · {b:.0} B sent"));
        Some(tile(&format!("{m}"), "ms", &format!("{label} · {lo}–{hi} ms{sent}")))
    };
    let m = bench.get("machine")?;
    let s = |v: &Value, k: &str| {
        v.get(k)
            .map(|x| x.as_str().map_or_else(|| x.to_string(), String::from))
            .unwrap_or_default()
    };
    let webkit = bench
        .pointer("/versions/webkit")
        .and_then(Value::as_str)
        .unwrap_or_default();
    let intro = format!(
        "Measured by `just bench` in headless WebKit on a 200-row screen: the median of {} runs, min–max beside it. {}, {} cores, WebKit {}, {}.",
        s(bench, "runs"),
        s(m, "cpu"),
        s(m, "cores"),
        webkit,
        s(bench, "date")
    );
    let (mem, lo, hi) = stat("memory_after_updates_mb")?;
    let updates = s(bench, "updates_for_memory");
    Some(vec![
        text("intro", &intro),
        section(
            "paint",
            "First paint, 200 rows",
            vec![stats(
                "paint-figures",
                vec![ms("first_paint_cold", "cold")?, ms("first_paint_warm", "warm")?],
            )],
        ),
        section(
            "update",
            "One update, to the screen",
            vec![stats(
                "update-figures",
                vec![
                    ms("update_one", "one row changed")?,
                    ms("update_insert", "one row inserted")?,
                    ms("update_twenty", "20 rows changed")?,
                ],
            )],
        ),
        section(
            "weight",
            "Weight",
            vec![stats(
                "weight-figures",
                vec![
                    tile(&script_kb(Some(bench))?, "KB", "script, gzipped: blocks.js, level 9"),
                    tile(
                        &format!("{mem:.0}"),
                        "MB",
                        &format!(
                            "browser process memory (WebContent RSS) after {updates} updates · {lo:.0}–{hi:.0} MB"
                        ),
                    ),
                ],
            )],
        ),
    ])
}

pub fn numbers(bench: Option<&Value>) -> Page {
    let mut body = bench.and_then(measured).unwrap_or_else(|| {
        vec![text(
            "intro",
            "The browser bench has not run yet: `just bench` writes its numbers. Until then, the budgets alone.",
        )]
    });
    let budgets = BUDGETS
        .iter()
        .map(|(v, u, l)| tile(&format!("≤ {v}"), u, &format!("{l} · budget")))
        .collect();
    body.push(section(
        "budgets",
        "Budgets CI holds · just perf, release",
        vec![
            text(
                "budget-note",
                "CI fails a change that takes longer than these. Measured times join them in a later change.",
            ),
            stats("budget-figures", budgets),
        ],
    ));
    page(
        "numbers",
        "numbers.html",
        "Numbers",
        "blocks' own measurements, and the budgets CI holds it to.",
        body,
    )
}
