use serde_json::Value;

use super::kids;
use super::prose::{code_lines, highlights, wrap_and_copy, wrap_input};
use blocks_core::{format_duration_ms, item_glyph, TraceItemState};
use crate::site::write::{get, go_tag, list, W};

fn glyph(state: &str) -> &'static str {
    match state {
        "running" => "↻",
        "done" => "✓",
        "failed" => "✕",
        _ => "•",
    }
}

pub(super) fn draw(w: &mut W<'_>, b: &Value) {
    let kind = get(b, "kind").unwrap_or("tool");
    match kind {
        "thought" => draw_thought(w, b),
        "source" => draw_source(w, b),
        "plan" => draw_plan(w, b),
        _ => draw_tool(w, b),
    }
}

fn draw_tool(w: &mut W<'_>, b: &Value) {
    let opens = get(b, "body").is_some() || b.get("blocks").is_some_and(Value::is_array);
    let busy: &[(&str, &str)] = if get(b, "state") == Some("running") {
        &[("aria-busy", "true")]
    } else {
        &[]
    };
    w.open_block("div", if opens { "tol has" } else { "tol" }, b, busy);
    if super::settle::open(w, b) {
        head_and_body(w, b, opens);
    }
    super::settle::close(w, b);
    w.close("div");
}

fn tool_summary_text(b: &Value) -> String {
    let base = get(b, "summary").unwrap_or_default();
    let dur = b.get("duration_ms").and_then(Value::as_u64).map(format_duration_ms);
    match (base.is_empty(), dur) {
        (true, Some(d)) => d,
        (false, Some(d)) => format!("{base} · {d}"),
        _ => base.to_string(),
    }
}

fn open_step_head(w: &mut W<'_>, b: &Value, g: &str, opens: bool, default_open: bool) {
    let name = get(b, "name").unwrap_or_default();
    if opens {
        let open_attr: &[(&str, &str)] = if default_open { &[("open", "")] } else { &[] };
        w.open("details", "", open_attr);
        w.open("summary", "toh", &[("aria-label", name)]);
    } else {
        w.open("div", "toh", &[]);
    }
    w.open("i", "tog", &[("aria-hidden", "true")]);
    w.text(g);
    w.close("i");
    w.el("span", "ton b-tool__name", name);
    w.el("span", "tos b-tool__summary", &tool_summary_text(b));
    if opens {
        w.el("span", "toc", "›");
        w.close("summary");
    } else {
        w.close("div");
    }
}

fn head_and_body(w: &mut W<'_>, b: &Value, opens: bool) {
    let body = get(b, "body");
    open_step_head(w, b, glyph(get(b, "state").unwrap_or_default()), opens, false);
    if opens {
        w.open("div", "tov", &[]);
        if let Some(body) = body {
            tool_body_box(w, b, body);
        }
        kids(w, list(b, "blocks"));
        w.close("div");
        w.close("details");
    }
}

fn tool_body_box(w: &mut W<'_>, b: &Value, body: &str) {
    let hl = highlights(b);
    w.open("div", "tob-box", &[]);
    let wrap_id = wrap_input(w, body);
    w.open("div", "tob-h", &[]);
    w.el("span", "tob-l", "output");
    wrap_and_copy(w, wrap_id.as_deref());
    w.close("div");
    w.open("pre", "tob b-tool__body", &[]);
    if hl.is_empty() {
        w.text(body);
    } else {
        code_lines(w, "", body, &hl, 1, (None, None));
    }
    w.close("pre");
    w.close("div");
}

fn draw_thought(w: &mut W<'_>, b: &Value) {
    let state = get(b, "state").unwrap_or_default();
    let busy: &[(&str, &str)] = if state == "running" {
        &[("aria-busy", "true")]
    } else {
        &[]
    };
    let body = get(b, "body").filter(|s| !s.is_empty());
    let has_blocks = !list(b, "blocks").is_empty();
    let opens = body.is_some() || has_blocks;
    w.open_block("div", if opens { "tol tr-thought has" } else { "tol tr-thought" }, b, busy);
    let g = match state {
        "running" => "↻",
        "failed" => "✕",
        _ => "◦",
    };
    open_step_head(w, b, g, opens, body.is_some() && !has_blocks);
    if opens {
        if let Some(body) = body {
            w.el("p", "tr-thought-body", body);
        }
        if has_blocks {
            w.open("div", "tov", &[]);
            kids(w, list(b, "blocks"));
            w.close("div");
        }
        w.close("details");
    }
    w.close("div");
}

fn draw_source(w: &mut W<'_>, b: &Value) {
    w.source_idx += 1;
    let idx = w.source_idx;
    let name = get(b, "name").unwrap_or_default();
    let summary = get(b, "summary").unwrap_or_default();
    let label = format!("Source {idx}: {name}");
    w.open_block("div", "tol tr-source", b, &[]);
    let has_tap = b.get("tap").is_some_and(Value::is_object);
    let go = w.tap(b.get("tap"), b.get("id"));
    let mut at: Vec<(&str, &str)> = vec![("aria-label", &label)];
    let tag = if has_tap {
        go_tag(&go, &mut at)
    } else {
        at.clear();
        "div"
    };
    w.open(tag, "tr-src-btn", &at);
    w.open("i", "tr-src-idx", &[("aria-hidden", "true")]);
    w.text(&idx.to_string());
    w.close("i");
    w.el("span", "tr-src-title b-tool__name", name);
    if !summary.is_empty() {
        w.el("span", "tr-src-meta b-tool__summary", summary);
    }
    if has_tap {
        w.open("span", "tr-src-ext", &[("aria-hidden", "true")]);
        w.text("↗");
        w.close("span");
    }
    w.close(tag);
    w.close("div");
}

fn draw_plan(w: &mut W<'_>, b: &Value) {
    let state = get(b, "state").unwrap_or_default();
    let busy: &[(&str, &str)] = if state == "running" {
        &[("aria-busy", "true")]
    } else {
        &[]
    };
    let name = get(b, "name").unwrap_or_default();
    let items = list(b, "items");
    let done = items
        .iter()
        .filter(|i| get(i, "state") == Some("done"))
        .count();
    let summary = if items.is_empty() {
        get(b, "summary").unwrap_or_default().to_string()
    } else {
        format!("{done}/{}", items.len())
    };
    let g = match state {
        "running" => "↻",
        "failed" => "✕",
        _ => "☑",
    };
    w.open_block("div", "tol tr-plan", b, busy);
    w.open("div", "toh", &[]);
    w.open("i", "tog", &[("aria-hidden", "true")]);
    w.text(g);
    w.close("i");
    w.el("span", "ton b-tool__name", name);
    w.el("span", "tos b-tool__summary", &summary);
    w.close("div");
    if !items.is_empty() {
        w.open("ul", "tr-plan-list", &[]);
        for item in items.iter().filter(|i| i.is_object()) {
            let st_str = get(item, "state").unwrap_or("todo");
            let st = match st_str {
                "running" => TraceItemState::Running,
                "done" => TraceItemState::Done,
                "failed" => TraceItemState::Failed,
                _ => TraceItemState::Todo,
            };
            w.open("li", "tr-plan-item", &[("data-state", st_str)]);
            w.open("i", "tr-plan-mark", &[("aria-hidden", "true")]);
            w.text(item_glyph(&st));
            w.close("i");
            w.el("span", "", get(item, "label").unwrap_or_default());
            w.close("li");
        }
        w.close("ul");
    }
    w.close("div");
}
