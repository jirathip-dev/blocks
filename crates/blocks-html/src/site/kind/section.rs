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
    let cols = b.get("columns") == Some(&Value::Bool(true));
    let inset = get(b, "frame") == Some("inset");
    let class = match (cols, inset) {
        (true, true) => "sec cl inset",
        (true, false) => "sec cl",
        (false, true) => "sec inset",
        (false, false) => "sec",
    };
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
    if cols {
        w.open("div", "cols", &[]);
        kids(w, list(b, "blocks"));
        w.close("div");
    } else {
        kids(w, list(b, "blocks"));
    }
    draw_foot(w, b);
    w.close("section");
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
