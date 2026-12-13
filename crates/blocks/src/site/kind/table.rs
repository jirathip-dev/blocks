use serde::Serialize;
use serde_json::{Map, Number, Value};

use super::fallback;
use crate::kind::{
    Align, Cell, CellBadge, CellValue, Column, ColumnKind, ColumnLayout, PhonePart, SortDir, Table, TablePart,
    TablePhone, TableRow, Total,
};
use crate::site::write::{esc, W};

fn word<T: Serialize>(t: &T) -> String {
    serde_json::to_value(t)
        .ok()
        .and_then(|v| v.as_str().map(String::from))
        .unwrap_or_default()
}

fn class(c: &Column, role: &PhonePart, blank: bool) -> String {
    let side = if c.end() { "end" } else { "start" };
    let mut out = format!("{side} k-{} p-{}", word(&c.kind), word(role));
    out.push_str(if c.width.is_some() { " w" } else { "" });
    out.push_str(match c.pin {
        Some(Align::Start) => " pin-s",
        Some(Align::End) => " pin-e",
        _ => "",
    });
    out.push_str(if blank { " nil" } else { "" });
    out
}

fn tr(r: &TableRow, base: &str) -> String {
    let tone = r.tone.as_ref().map(|t| format!(" tn tn-{}", word(t)));
    format!("{base}{}", tone.unwrap_or_default()).trim().into()
}

fn width(c: &Column) -> Option<String> {
    c.width.map(|w| format!("--w:{w}ch"))
}

fn spark(ps: &[Number]) -> String {
    let vs: Vec<f64> = ps.iter().filter_map(Number::as_f64).collect();
    let lo = vs.iter().copied().fold(f64::INFINITY, f64::min);
    let hi = vs.iter().copied().fold(f64::NEG_INFINITY, f64::max);
    let last = f64::from(u32::try_from(vs.len().saturating_sub(1)).unwrap_or(u32::MAX));
    let place = |(v, i): (&f64, u32)| {
        let x = if last > 0.0 { f64::from(i) / last } else { 0.5 };
        let y = if hi > lo { (hi - v) / (hi - lo) } else { 0.5 };
        format!("{:.1},{:.1}", x * 100.0, y * 24.0)
    };
    vs.iter().zip(0u32..).map(place).collect::<Vec<_>>().join(" ")
}

fn badge(w: &mut W<'_>, b: &CellBadge) {
    let tone = b.tone.as_ref().map_or_else(String::new, word);
    let cls = if tone.is_empty() {
        String::from("tag tbdg")
    } else {
        format!("tag {tone} tbdg")
    };
    let style = crate::site::write::tone_style("--tc", &tone, None);
    let mut attrs = vec![];
    if let Some(s) = style.as_deref() {
        attrs.push(("style", s));
    }
    if let Some(h) = b.hint.as_deref().filter(|s| !s.is_empty()) {
        attrs.push(("title", h));
        attrs.push(("aria-description", h));
    }
    w.open("span", &cls, &attrs);
    w.text(&b.text);
    w.close("span");
}

fn value(w: &mut W<'_>, t: &Table, r: &TableRow, c: &Column, v: Option<&Cell>, text: &str) {
    match v.map(Cell::plain) {
        Some(CellValue::Label(l)) => {
            let tone = l.tone.as_ref().map(word).unwrap_or_default();
            let style = crate::site::write::tone_style("--tc", &tone, None);
            let at: Vec<(&str, &str)> = style.iter().map(|s| ("style", s.as_str())).collect();
            w.open("span", &format!("tag {tone}"), &at);
            w.text(text);
            w.close("span");
        }
        Some(CellValue::Number(n)) if c.kind == ColumnKind::Bar => {
            let full = (n.as_f64().unwrap_or_default() / t.bar_max(c)).clamp(0.0, 1.0) * 100.0;
            let tone = c.tone.as_ref().map(word).unwrap_or_default();
            let style = crate::site::write::tone_style("--tc", &tone, None);
            let at: Vec<(&str, &str)> = style.iter().map(|s| ("style", s.as_str())).collect();
            w.open("span", &format!("tbb {tone}"), &at);
            w.raw(&format!("<i style=\"width:{full:.1}%\"></i></span>"));
            w.text(text);
        }
        Some(CellValue::Points(ps)) if c.kind == ColumnKind::Spark && !ps.is_empty() => {
            let tone = c.tone.as_ref().map(word).unwrap_or_default();
            let style = crate::site::write::tone_style("--tc", &tone, None)
                .map_or_else(String::new, |s| format!(" style=\"{s}\""));
            w.raw(&format!(
                "<svg class=\"tbsp {tone}\" viewBox=\"0 0 100 24\" preserveAspectRatio=\"none\" role=\"img\" aria-label=\"{}\"{style}><polyline points=\"{}\"/></svg>",
                esc(text),
                spark(&ps)
            ));
        }
        Some(CellValue::Bool(on)) if c.kind == ColumnKind::Check => {
            let name = format!("{}, {}", c.label, t.name(r));
            let mut attrs = vec![("type", "checkbox"), ("aria-label", name.as_str()), ("disabled", "")];
            attrs.extend(on.then_some(("checked", "")));
            w.open("input", "tbck", &attrs);
        }
        _ => w.text(text),
    }
}

fn cell(w: &mut W<'_>, t: &Table, r: &TableRow, c: &Column, role: &PhonePart) {
    let v = r.cells.get(&c.id);
    let text = v.map(|v| c.shown(v, w.thai)).unwrap_or_default();
    let style = width(c);
    let mut attrs = vec![("data-l", c.label.as_str())];
    attrs.extend(style.as_deref().map(|s| ("style", s)));
    attrs.extend(c.width.and(v).map(|_| ("title", text.as_str())));
    let est = if r.is_estimated(&c.id) { " est" } else { "" };
    w.open("td", &format!("{}{est}", class(c, role, v.is_none())), &attrs);
    if let Some(b) = v.and_then(Cell::badge) {
        w.open("span", "tbv", &[]);
        w.open("span", "tbtx", &[]);
        value(w, t, r, c, v, &text);
        w.close("span");
        badge(w, b);
        w.close("span");
    } else {
        value(w, t, r, c, v, &text);
    }
    w.close("td");
}

fn foot(w: &mut W<'_>, cols: &[&Column], roles: &[PhonePart], rows: &[&TableRow]) {
    if !cols.iter().any(|c| c.total.is_some()) {
        return;
    }
    w.raw("<tfoot><tr><th class=\"p-title\" scope=\"row\">");
    w.text(w.locale.word("total"));
    w.raw("</th>");
    for (c, role) in cols.iter().zip(roles).skip(1) {
        let role = if *role == PhonePart::Title {
            &PhonePart::Meta
        } else {
            role
        };
        let total = c.total(rows);
        w.open("td", &class(c, role, total.is_none()), &[("data-l", &c.label)]);
        if let Some((agg, v)) = total {
            if !agg.is_empty() {
                w.el("span", "agg", agg);
                w.raw(" ");
            }
            w.text(&v);
        }
        w.close("td");
    }
    w.raw("</tr></tfoot>");
}

fn sent(t: &Table) -> ColumnLayout {
    let hidden = t.columns.iter().filter(|c| c.hide == Some(true));
    ColumnLayout {
        hidden: hidden.map(|c| c.id.clone()).collect(),
        order: vec![],
    }
}

fn group(w: &mut W<'_>, t: &Table, b: &Value, rows: &[TableRow], at: usize) {
    let Some(r) = rows.get(at) else { return };
    let cols: Vec<&Column> = t.laid(&sent(t));
    let roles = Table::roles(&cols);
    let rstyle = r
        .tone
        .as_ref()
        .map(word)
        .and_then(|s| crate::site::write::tone_style("--t", &s, None));
    let mut rat = vec![("data-id", r.id.as_str())];
    rat.extend(rstyle.as_deref().map(|s| ("style", s)));
    w.open("tr", &tr(r, "grp"), &rat);
    for (i, (c, role)) in cols.iter().zip(&roles).enumerate() {
        if i > 0 && r.cells.contains_key(&c.id) {
            cell(w, t, r, c, role);
            continue;
        }
        let sub = Table::subtotal(c, rows, at).filter(|_| c.total != Some(Total::Count) && i > 0);
        let blank = i > 0 && sub.is_none();
        w.open("td", &class(c, role, blank), &[("data-l", &c.label)]);
        if i == 0 {
            if let Some(open) = r.fold.as_ref().map(|f| f.open) {
                let v = Map::from_iter([("row".into(), Value::String(r.id.clone())), ("open".into(), Value::Bool(!open))]);
                let name = format!("{} {}", if open { "Collapse" } else { "Expand" }, t.name(r));
                let at = [("aria-label", name.as_str()), ("aria-expanded", if open { "true" } else { "false" })];
                w.submit(if open { "▾" } else { "▸" }, "tbfd", b.get("id"), "fold", &v, &at);
            }
            let n = rows.iter().skip(at + 1).take_while(|x| !x.is_group()).count();
            let v = r.cells.get(&c.id);
            w.text(&v.map(|v| c.shown(v, w.thai)).unwrap_or_default());
            if let Some(b) = v.and_then(Cell::badge) {
                badge(w, b);
            }
            w.el("span", "tbgn", &n.to_string());
        }
        w.text(&sub.map(|(_, v)| v).unwrap_or_default());
        w.close("td");
    }
    w.close("tr");
}

fn head(w: &mut W<'_>, t: &Table, cols: &[&Column]) {
    w.raw("<thead>");
    let bands = Table::banded(t.bands.as_deref().unwrap_or_default(), cols);
    if !bands.is_empty() {
        w.raw("<tr class=\"tbbd\">");
        for (label, span) in &bands {
            let span = span.to_string();
            w.open("th", if label.is_some() { "band" } else { "" }, &[("scope", "colgroup"), ("colspan", &span)]);
            w.text(label.as_deref().unwrap_or_default());
            w.close("th");
        }
        w.raw("</tr>");
    }
    w.raw("<tr>");
    for c in cols {
        let on = t.sort.as_ref().filter(|s| s.by == c.id).map(|s| s.dir == SortDir::Desc);
        let style = width(c);
        let fill = t.edit.as_ref().and_then(|_| t.fill_scope(c));
        let mut attrs = vec![("scope", "col")];
        attrs.extend(on.map(|d| ("aria-sort", if d { "descending" } else { "ascending" })));
        attrs.extend(fill.map(|f| ("data-fill", f)));
        attrs.extend(style.as_deref().map(|s| ("style", s)));
        w.open("th", &class(c, &PhonePart::Meta, false), &attrs);
        w.el("span", "", &c.label);
        if let Some(u) = c.unit() {
            w.el("span", "tbu", &u);
        }
        w.el("i", "", on.map_or("", |d| if d { "↓" } else { "↑" }));
        w.close("th");
    }
    w.raw("</tr></thead><tbody>");
}

fn body(w: &mut W<'_>, t: &Table, b: &Value, rows: &[TableRow], cols: &[&Column], roles: &[PhonePart]) {
    let mut shut = false;
    for (at, r) in rows.iter().enumerate() {
        if r.is_group() {
            shut = r.is_shut();
            group(w, t, b, rows, at);
            continue;
        }
        if shut {
            continue;
        }
        let rstyle = r
            .tone
            .as_ref()
            .map(word)
            .and_then(|s| crate::site::write::tone_style("--t", &s, None));
        let mut rat = vec![("data-id", r.id.as_str())];
        rat.extend(rstyle.as_deref().map(|s| ("style", s)));
        w.open("tr", &tr(r, if r.tap.is_some() { "tap" } else { "" }), &rat);
        for (c, role) in cols.iter().zip(roles) {
            cell(w, t, r, c, role);
        }
        w.close("tr");
    }
}

pub(super) fn draw(w: &mut W<'_>, b: &Value) {
    let Ok(t) = serde_json::from_value::<Table>(b.clone()) else {
        return fallback(w, b);
    };
    let n = t.rows.iter().filter(|r| !r.is_group()).count();
    let ed = t.edit.is_some() || t.reorder.is_some();
    let at: &[(&str, &str)] = if t.phone == Some(TablePhone::Grid) {
        &[("data-phone", "grid")]
    } else {
        &[]
    };
    w.open_block("div", if ed { "tbl as-surface ed" } else { "tbl as-surface" }, b, at);
    if t.title.is_some() || (n > 0 && t.shows(&TablePart::Count)) {
        w.open("div", "tbh", &[]);
        if let Some(title) = &t.title {
            w.el("b", "tbt", title);
        }
        if t.shows(&TablePart::Count) {
            let count = w
                .locale
                .word(if n == 1 { "row1" } else { "rowsN" })
                .replace("{n}", &n.to_string());
            w.el("span", "tbn", &count);
        }
        w.close("div");
    }
    w.raw("<div class=\"tbw\"><table>");
    w.el("caption", "", t.title.as_deref().unwrap_or("Table"));
    let cols: Vec<&Column> = t.laid(&sent(&t));
    let roles = Table::roles(&cols);
    head(w, &t, &cols);
    let rows = t.sorted();
    body(w, &t, b, &rows, &cols, &roles);
    let rows: Vec<&TableRow> = rows.iter().filter(|r| !r.is_group()).collect();
    if rows.is_empty() {
        let span = cols.len().to_string();
        w.raw("<tr>");
        w.open("td", "", &[("colspan", &span)]);
        if let Some(e) = b.get("empty").filter(|e| e.is_string() || e.is_object()) {
            super::list::empty_val(w, e, b.get("id"));
        } else {
            w.el("p", "empty", "No rows yet.");
        }
        w.raw("</td></tr>");
    }
    w.raw("</tbody>");
    if !rows.is_empty() {
        foot(w, &cols, &roles, &rows);
    }
    w.raw("</table></div></div>");
}
