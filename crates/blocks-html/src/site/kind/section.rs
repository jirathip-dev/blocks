use serde_json::{Map, Value};

use super::{backdrop, kids};
use crate::site::write::{get, list, W};

mod device;

pub(super) fn draw(w: &mut W<'_>, b: &Value) {
    if get(b, "look") == Some("trace") {
        return draw_trace(w, b);
    }
    if let Some(f @ ("window" | "phone")) = get(b, "frame") {
        return device::draw(w, b, f == "window");
    }
    let mut attrs: Vec<_> = get(b, "id").map(|i| ("id", i)).into_iter().collect();
    let style = b.get("column").map(column_style);
    attrs.extend(style.as_deref().map(|s| ("style", s)));
    let cols = blocks_core::SectionColumns::on(b.get("columns"));
    let board = b.get("move").is_some_and(Value::is_object);
    let class = class(b, board, cols);
    let fold = b.get("fold").and_then(|f| f.get("open")).and_then(Value::as_bool);
    let shut = fold == Some(false);
    w.open_block("section", &if shut { class.into() } else { backdrop::class(b, class) }, b, &attrs);
    if !shut {
        backdrop::draw(w, b);
    }
    let bar = list(b, "bar");
    if !bar.is_empty() {
        w.open("div", "sbar", &[]);
        for a in bar.iter().filter(|a| a.is_object()) {
            super::screen::pressed(w, a, "scr-rnd", true);
        }
        w.close("div");
    }
    draw_header(w, b, fold);
    if fold == Some(false) {
        return w.close("section");
    }
    if board {
        draw_lanes(w, b);
        return w.close("section");
    }
    if cols {
        let tabs = column_tabs(b);
        if !tabs.is_empty() {
            let name = get(b, "header").or_else(|| get(b, "id")).unwrap_or_default();
            w.open("div", "col-tabs", &[("role", "group"), ("aria-label", name)]);
            for (child, on) in &tabs {
                let v = Map::from_iter([("tab".into(), child.get("id").cloned().unwrap_or_default())]);
                let label = get(child, "header").unwrap_or_default();
                w.submit(label, "", b.get("id"), "fold", &v, &[("aria-pressed", if *on { "true" } else { "false" })]);
            }
            w.close("div");
        }
        let off = tabs.iter().filter(|(_, on)| !on).filter_map(|(c, _)| get(c, "id").map(str::to_owned));
        let was = std::mem::replace(&mut w.off, off.collect());
        w.open("div", "cols", &[]);
        kids(w, list(b, "blocks"));
        w.close("div");
        w.off = was;
    } else {
        kids(w, list(b, "blocks"));
    }
    draw_foot(w, b);
    w.close("section");
}

fn class(b: &Value, board: bool, cols: bool) -> &'static str {
    match (board, cols, get(b, "frame") == Some("inset")) {
        (true, _, true) => "sec board inset",
        (true, _, false) => "sec board",
        (false, true, true) => "sec cl inset",
        (false, true, false) => "sec cl",
        (false, false, true) => "sec inset",
        (false, false, false) => "sec",
    }
}

fn draw_lanes(w: &mut W<'_>, b: &Value) {
    let with_id = |v: &&Value, t: &str| get(v, "type") == Some(t) && get(v, "id").is_some();
    w.open("div", "lanes", &[]);
    for l in list(b, "blocks").iter().filter(|v| with_id(v, "section")) {
        let id = get(l, "id").unwrap_or_default();
        let header = get(l, "header").unwrap_or(id);
        let blocks = list(l, "blocks");
        let lists: Vec<&Value> = blocks.iter().filter(|v| get(v, "type") == Some("list")).collect();
        let cards: Vec<Value> = blocks
            .iter()
            .flat_map(|v| if get(v, "type") == Some("list") { list(v, "rows").iter().collect() } else { vec![v] })
            .filter(|v| with_id(v, "card"))
            .cloned()
            .collect();
        let empty = lists.iter().find_map(|k| k.get("empty").filter(|e| !e.is_null()));
        let empty = empty.and_then(|e| e.as_str().or_else(|| get(e, "title"))).unwrap_or("No cards");
        let n = cards.len();
        let counted = format!("{n} {}", if n == 1 { "card" } else { "cards" });
        w.open("div", "lane", &[("data-lane", id), ("data-block", "section"), ("data-id", id), ("role", "region"), ("aria-label", header)]);
        w.open("h4", "lh", &[]);
        w.el("span", "", header);
        w.open("span", "ln", &[("aria-label", &counted)]);
        w.text(&n.to_string());
        w.close("span");
        w.close("h4");
        let body = lists.iter().find_map(|k| get(k, "id"));
        let at: Vec<(&str, &str)> = body.map_or_else(Vec::new, |k| vec![("data-block", "list"), ("data-id", k), ("role", "group"), ("aria-label", k)]);
        w.open("div", "lc", &at);
        if cards.is_empty() {
            w.el("p", "empty", empty);
        } else {
            kids(w, &cards);
        }
        w.close("div");
        w.close("div");
    }
    w.close("div");
}

fn column_tabs(b: &Value) -> Vec<(&Value, bool)> {
    let blocks = list(b, "blocks");
    let filled = |v: &Value, k: &str| get(v, k).is_some_and(|s| !s.is_empty());
    let mut ids: Vec<&str> = blocks.iter().filter_map(|c| get(c, "id")).collect();
    ids.sort_unstable();
    ids.dedup();
    let fit = filled(b, "id")
        && blocks.len() > 1
        && ids.len() == blocks.len()
        && blocks.iter().all(|c| get(c, "type") == Some("section") && filled(c, "id") && filled(c, "header"));
    if !fit || get(b, "columns") != Some("tabs") {
        return Vec::new();
    }
    let at = blocks.iter().position(|c| get(c, "id").is_some_and(|i| Some(i) == get(b, "pane"))).unwrap_or(0);
    blocks.iter().enumerate().map(|(i, c)| (c, i == at)).collect()
}

fn draw_header(w: &mut W<'_>, b: &Value, fold: Option<bool>) {
    let Some(head) = get(b, "header").filter(|h| !h.is_empty()) else {
        return;
    };
    let k = match head.split(' ').next().unwrap_or_default() {
        "waiting" | "blocked" => "needs",
        "in" => "working",
        other => other,
    };
    let sh = match k {
        "needs" => "r",
        "working" => "g",
        _ => "",
    };
    match fold {
        Some(open) => {
            w.open("h3", &format!("sh {sh}"), &[]);
            let v = Map::from_iter([("open".into(), Value::Bool(!open))]);
            let at = [("aria-expanded", if open { "true" } else { "false" })];
            w.label = "as-header-label";
            w.submit(head, "sf", b.get("id"), "fold", &v, &at);
            w.close("h3");
        }
        None => w.el("h3", &format!("sh as-header-label {sh}"), head),
    }
}

fn draw_foot(w: &mut W<'_>, b: &Value) {
    if let Some(f) = get(b, "footer").filter(|f| !f.is_empty()) {
        w.el("p", "m foot", f);
    }
    if let Some(f) = b.get("foot").filter(|f| f.is_object()) {
        w.open("div", "sfoot", &[]);
        for (k, cls, round) in [("profile", "sfp", false), ("quick", "scr-rnd", true)] {
            if let Some(a) = f.get(k).filter(|a| a.is_object()) {
                super::screen::pressed(w, a, cls, round);
            }
        }
        w.close("div");
    }
}

fn column_style(c: &Value) -> String {
    let px = |k: &str| c.get(k).and_then(Value::as_u64);
    let mut out = match px("width") {
        Some(w) => format!("--cw:{w}px;--cg:0;"),
        None => format!("--cg:{};", px("fill").unwrap_or(1)),
    };
    if let Some(m) = px("min").or_else(|| px("width")) {
        out += &format!("--cm:{m}px;");
    }
    if let Some(m) = px("max") {
        out += &format!("--cx:{m}px;");
    }
    out
}

pub(super) struct RailHead<'a> {
    pub(super) open: bool,
    pub(super) full: &'a str,
    pub(super) state: &'a str,
    pub(super) glyph: &'a str,
    pub(super) lead: &'a str,
    pub(super) meta: &'a str,
}

pub(super) fn trace_rail_details(w: &mut W<'_>, h: &RailHead<'_>, blocks: &[Value], reset_sources: bool) {
    let det_attrs: &[(&str, &str)] = if h.open { &[("open", "")] } else { &[] };
    w.open("details", "", det_attrs);
    w.open("summary", "tr-head", &[("aria-label", h.full)]);
    w.open("i", "tr-g", &[("data-state", h.state), ("aria-hidden", "true")]);
    w.text(h.glyph);
    w.close("i");
    w.open("span", "tr-sum", &[]);
    w.text(h.lead);
    if !h.meta.is_empty() {
        w.el("span", "tr-meta", h.meta);
    }
    w.close("span");
    w.open("span", "tr-chev", &[("aria-hidden", "true")]);
    w.text("›");
    w.close("span");
    w.close("summary");
    w.open("div", "tr-list", &[]);
    if reset_sources {
        let saved = std::mem::replace(&mut w.source_idx, 0);
        kids(w, blocks);
        w.source_idx = saved;
    } else {
        kids(w, blocks);
    }
    w.close("div");
    w.close("details");
}

fn draw_trace(w: &mut W<'_>, b: &Value) {
    let mut attrs: Vec<_> = get(b, "id").map(|i| ("id", i)).into_iter().collect();
    let style = b.get("column").map(column_style);
    attrs.extend(style.as_deref().map(|s| ("style", s)));
    let blocks = list(b, "blocks");
    let summary = blocks_core::trace_summary_values(blocks, get(b, "header"), |_| None);
    let state_str = match summary.state {
        blocks_core::ToolState::Running => "running",
        blocks_core::ToolState::Failed => "failed",
        blocks_core::ToolState::Done | blocks_core::ToolState::Other(_) => "done",
    };
    let open = b.get("fold").and_then(|f| f.get("open")) == Some(&Value::Bool(true));
    w.open_block("section", "sec tr-sec", b, &attrs);
    trace_rail_details(
        w,
        &RailHead {
            open,
            full: &summary.full,
            state: state_str,
            glyph: summary.glyph,
            lead: &summary.lead,
            meta: summary.meta.as_deref().unwrap_or_default(),
        },
        blocks,
        true,
    );
    if let Some(f) = get(b, "footer").filter(|f| !f.is_empty()) {
        w.el("p", "m foot", f);
    }
    w.close("section");
}
