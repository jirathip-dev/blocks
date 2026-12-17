use serde_json::Value;

use super::fallback;
use crate::site::write::{get, W};
use blocks_core::{TermColour, TermRow, TermRun, Terminal};

fn paint(c: Option<&TermColour>, none: &str) -> String {
    c.map_or_else(
        || none.to_string(),
        |c| {
            let v = c.shade();
            if v.starts_with("--") {
                format!("var({v})")
            } else {
                v
            }
        },
    )
}

fn pen(r: &TermRun) -> String {
    let (fg, bg) = (paint(r.fg.as_ref(), "var(--fg)"), paint(r.bg.as_ref(), ""));
    let (color, back) = if r.inverse == Some(true) {
        (if bg.is_empty() { "var(--bg)".to_string() } else { bg }, fg)
    } else {
        (if r.fg.is_none() { String::new() } else { fg }, bg)
    };
    let width = r.cells.map(|n| format!("--w:{n}"));
    [
        (!color.is_empty()).then(|| format!("color:{color}")),
        (!back.is_empty()).then(|| format!("background:{back}")),
        width,
    ]
    .into_iter()
    .flatten()
    .collect::<Vec<_>>()
    .join(";")
}

fn face(r: &TermRun) -> String {
    [
        (r.bold == Some(true)).then_some("txb"),
        (r.italic == Some(true)).then_some("txi"),
        (r.underline == Some(true)).then_some("txu"),
        r.cells.is_some().then_some("txw"),
    ]
    .into_iter()
    .flatten()
    .collect::<Vec<_>>()
    .join(" ")
}

fn row(w: &mut W<'_>, r: &TermRow) {
    w.open("div", "txr", &[]);
    for run in &r.runs {
        let style = pen(run);
        let mut at: Vec<(&str, &str)> = vec![];
        if let Some(url) = run.link.as_deref() {
            at.extend([("href", url), ("target", "_blank"), ("rel", "noopener")]);
        }
        if !style.is_empty() {
            at.push(("style", &style));
        }
        let tag = if run.link.is_some() { "a" } else { "span" };
        w.open(tag, &face(run), &at);
        w.text(&run.text);
        w.close(tag);
    }
    w.close("div");
}

pub(super) fn draw(w: &mut W<'_>, b: &Value) {
    let Ok(t) = serde_json::from_value::<Terminal>(b.clone()) else {
        return fallback(w, b);
    };
    let history = t.history.as_deref().unwrap_or_default();
    w.open_block("div", if t.input.is_some() { "term" } else { "term ro" }, b, &[]);
    w.open("div", "txv", &[("style", &format!("--rows:{}", t.rows.len()))]);
    w.open("div", "txg", &[("style", &format!("--cols:{};--used-rows:{}", t.cols, history.len() + t.used_rows()))]);
    for r in history.iter().chain(&t.rows) {
        row(w, r);
    }
    let style = format!("--row:{};--col:{}", history.len() + usize::from(t.cursor.row), t.cursor.col);
    let cursor = b.get("cursor");
    let shape = cursor.and_then(|c| get(c, "shape")).filter(|s| *s != "block");
    let mut attrs = vec![("style", style.as_str())];
    attrs.extend(shape.map(|s| ("data-shape", s)));
    if t.cursor.hidden == Some(true) {
        attrs.push(("data-hidden", ""));
    }
    w.open("i", "txc", &attrs);
    w.close("i");
    w.close("div");
    w.close("div");
    if t.input.is_none() {
        w.el("div", "txo", "Read only");
    }
    w.close("div");
}
