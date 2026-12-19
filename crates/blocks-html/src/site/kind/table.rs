use serde::Serialize;
use serde_json::{Map, Number, Value};

use super::fallback;
use blocks_core::{
    Align, Cell, CellBadge, CellValue, Column, ColumnKind, ColumnLayout, GroupHead, PhonePart, SortDir, Table, TableDensity,
    TablePart, TablePhone, TableRow, Total,
};
use crate::site::write::{esc, W};

type PinEdges<'a> = (Option<&'a str>, Option<&'a str>);

fn word<T: Serialize>(t: &T) -> String {
    serde_json::to_value(t)
        .ok()
        .and_then(|v| v.as_str().map(String::from))
        .unwrap_or_default()
}

fn pin_cls(c: &Column, edges: PinEdges<'_>) -> &'static str {
    match c.pin {
        Some(Align::Start) if edges.0 == Some(c.id.as_str()) => " pin-s pin-s-edge",
        Some(Align::Start) => " pin-s",
        Some(Align::End) if edges.1 == Some(c.id.as_str()) => " pin-e pin-e-edge",
        Some(Align::End) => " pin-e",
        _ => "",
    }
}

fn is_edge(c: &Column, edges: PinEdges<'_>) -> bool {
    edges.0 == Some(c.id.as_str()) || edges.1 == Some(c.id.as_str())
}

fn class(c: &Column, role: &PhonePart, blank: bool, edges: PinEdges<'_>) -> String {
    let side = if c.end() { "end" } else { "start" };
    let mut out = format!("{side} k-{} p-{}", word(&c.kind), word(role));
    out.push_str(if c.width.is_some() { " w" } else { "" });
    out.push_str(pin_cls(c, edges));
    out.push_str(if c.highlight == Some(true) { " hl" } else { "" });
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

fn value(w: &mut W<'_>, t: &Table, b: &Value, r: &TableRow, c: &Column, v: Option<&Cell>, text: &str) {
    match v.map(Cell::plain) {
        Some(CellValue::Act(a)) if c.kind == ColumnKind::Act => {
            if let Ok(av) = serde_json::to_value(&*a) {
                let tone = a.tone.as_ref().map(word).unwrap_or_default();
                let style_cls = a.style.as_ref().map(word).unwrap_or_default();
                let cls = ["tba", style_cls.as_str(), tone.as_str()]
                    .into_iter()
                    .filter(|s| !s.is_empty())
                    .collect::<Vec<_>>()
                    .join(" ");
                let custom = crate::site::write::tone_style("--tc", &tone, None);
                let at: Vec<(&str, &str)> = custom.iter().map(|s| ("style", s.as_str())).collect();
                w.act(&av, &cls, b.get("id"), &at);
            }
        }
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

fn opener(w: &mut W<'_>, t: &Table, b: &Value, r: &TableRow, c: Option<&Column>, label: &str) {
    let Some(d) = r.detail_of(c.map(|c| c.id.as_str())) else { return };
    let what = c.map_or_else(|| t.name(r), |c| format!("{} of {}", c.label, t.name(r)));
    let name = format!("{} {what}", if d.is_open() { "Close" } else { "Open" });
    let at = [("aria-label", name.as_str()), ("aria-expanded", if d.is_open() { "true" } else { "false" })];
    let cls = if c.is_some() { "tbxp" } else { "tbfd" };
    w.submit(label, cls, b.get("id"), "fold", &d.flip(&r.id), &at);
}

fn details(w: &mut W<'_>, r: &TableRow, span: usize) {
    for d in r.opened() {
        let id = format!("{}/{}", r.id, d.column.as_deref().unwrap_or_default());
        w.open("tr", "tbdt", &[("data-id", id.as_str())]);
        w.open("td", "", &[("colspan", span.to_string().as_str())]);
        if let Ok(Value::Array(bs)) = serde_json::to_value(&d.blocks) {
            super::kids(w, &bs);
        }
        w.raw("</td></tr>");
    }
}

fn cell(w: &mut W<'_>, t: &Table, b: &Value, r: &TableRow, c: &Column, role: &PhonePart, edges: PinEdges<'_>) {
    let v = r.cells.get(&c.id);
    let text = v.map(|v| c.shown(v, w.thai)).unwrap_or_default();
    if r.detail_of(Some(&c.id)).is_some() {
        w.open("td", &class(c, role, v.is_none(), edges), &[("data-l", c.label.as_str())]);
        opener(w, t, b, r, Some(c), &text);
        return w.close("td");
    }
    let style = width(c);
    let mut attrs = vec![("data-l", c.label.as_str())];
    attrs.extend(style.as_deref().map(|s| ("style", s)));
    attrs.extend(c.width.and(v).map(|_| ("title", text.as_str())));
    let est = if r.is_estimated(&c.id) { " est" } else { "" };
    w.open("td", &format!("{}{est}", class(c, role, v.is_none(), edges)), &attrs);
    let wrap = c.width.is_some() && is_edge(c, edges);
    if let Some(badge_val) = v.and_then(Cell::badge) {
        w.open("span", "tbv", &[]);
        w.open("span", "tbtx", &[]);
        value(w, t, b, r, c, v, &text);
        w.close("span");
        badge(w, badge_val);
        w.close("span");
    } else if wrap {
        w.open("span", "tbtr", &[]);
        value(w, t, b, r, c, v, &text);
        w.close("span");
    } else {
        value(w, t, b, r, c, v, &text);
    }
    if let Some(sub) = v.and_then(Cell::sub) {
        w.el("span", "tbsub", sub);
    }
    w.close("td");
}

fn fold(w: &mut W<'_>, t: &Table, b: &Value, r: &TableRow) {
    if let Some(open) = r.fold.as_ref().map(|f| f.open) {
        let v = Map::from_iter([("row".into(), Value::String(r.id.clone())), ("open".into(), Value::Bool(!open))]);
        let name = format!("{} {}", if open { "Collapse" } else { "Expand" }, t.name(r));
        let at = [("aria-label", name.as_str()), ("aria-expanded", if open { "true" } else { "false" })];
        w.submit(if open { "▾" } else { "▸" }, "tbfd", b.get("id"), "fold", &v, &at);
    }
}

fn group_head(w: &mut W<'_>, t: &Table, b: &Value, r: &TableRow, h: &GroupHead, span: usize, n: usize) {
    let span = span.to_string();
    w.open("td", "start p-title tbgh", &[("colspan", span.as_str())]);
    fold(w, t, b, r);
    w.el("span", "tbgl", &h.label);
    if let Some(m) = h.meta.as_deref() {
        w.el("span", "tbgm", m);
    }
    w.el("span", "tbgn", &n.to_string());
    w.close("td");
}

fn foot(w: &mut W<'_>, cols: &[&Column], roles: &[PhonePart], rows: &[&TableRow], edges: PinEdges<'_>) {
    if !cols.iter().any(|c| c.total.is_some()) {
        return;
    }
    let first_pin = cols.first().map_or("", |c| pin_cls(c, edges));
    w.raw("<tfoot><tr>");
    w.open("th", &format!("p-title{first_pin}"), &[("scope", "row")]);
    w.text(w.locale.word("total"));
    w.close("th");
    for (c, role) in cols.iter().zip(roles).skip(1) {
        let role = if *role == PhonePart::Title {
            &PhonePart::Meta
        } else {
            role
        };
        let total = c.total(rows);
        w.open("td", &class(c, role, total.is_none(), edges), &[("data-l", &c.label)]);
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
        ..ColumnLayout::default()
    }
}

fn group(w: &mut W<'_>, t: &Table, b: &Value, rows: &[TableRow], at: usize, edges: PinEdges<'_>) {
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
    let n = rows.iter().skip(at + 1).take_while(|x| !x.is_group()).count();
    if let Some(h) = &r.head {
        group_head(w, t, b, r, h, cols.len(), n);
        return w.close("tr");
    }
    for (i, (c, role)) in cols.iter().zip(&roles).enumerate() {
        if i > 0 && r.cells.contains_key(&c.id) {
            cell(w, t, b, r, c, role, edges);
            continue;
        }
        let sub = Table::subtotal(c, rows, at).filter(|_| c.total != Some(Total::Count) && i > 0);
        let blank = i > 0 && sub.is_none();
        w.open("td", &class(c, role, blank, edges), &[("data-l", &c.label)]);
        if i == 0 {
            fold(w, t, b, r);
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

fn band_pin(run: &[&Column], edges: PinEdges<'_>) -> &'static str {
    let same = run
        .first()
        .and_then(|first| run.iter().all(|c| c.pin == first.pin).then_some(first.pin.as_ref()?));
    match same {
        Some(Align::Start) if run.iter().any(|c| edges.0 == Some(c.id.as_str())) => " pin-s pin-s-edge",
        Some(Align::Start) => " pin-s",
        Some(Align::End) if run.iter().any(|c| edges.1 == Some(c.id.as_str())) => " pin-e pin-e-edge",
        Some(Align::End) => " pin-e",
        _ => "",
    }
}

fn head(w: &mut W<'_>, t: &Table, cols: &[&Column], edges: PinEdges<'_>) {
    w.raw("<thead>");
    let bands = Table::banded(t.bands.as_deref().unwrap_or_default(), cols);
    if !bands.is_empty() {
        w.raw("<tr class=\"tbbd\">");
        let mut at = 0usize;
        for (label, span) in &bands {
            let run: Vec<&Column> = cols.iter().skip(at).take(*span).copied().collect();
            at = at.saturating_add(*span);
            let band_class = format!("{}{}", if label.is_some() { "band" } else { "" }, band_pin(&run, edges));
            let span_s = span.to_string();
            w.open("th", &band_class, &[("scope", "colgroup"), ("colspan", &span_s)]);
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
        w.open("th", &class(c, &PhonePart::Meta, false, edges), &attrs);
        w.el("span", "", &c.label);
        if let Some(u) = c.unit() {
            w.el("span", "tbu", &u);
        }
        w.el("i", "", on.map_or("", |d| if d { "↓" } else { "↑" }));
        w.close("th");
    }
    w.raw("</tr></thead><tbody>");
}

fn body(w: &mut W<'_>, t: &Table, b: &Value, rows: &[TableRow], cols: &[&Column], roles: &[PhonePart], edges: PinEdges<'_>) {
    let mut shut = false;
    for (at, r) in rows.iter().enumerate() {
        if r.is_group() {
            shut = r.is_shut();
            group(w, t, b, rows, at, edges);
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
        for (i, (c, role)) in cols.iter().zip(roles).enumerate() {
            if let Some(own) = r.detail_of(None).filter(|_| i == 0) {
                let open = own.is_open();
                w.open("td", &class(c, role, false, edges), &[("data-l", c.label.as_str())]);
                opener(w, t, b, r, None, if open { "▾" } else { "▸" });
                w.text(&r.cells.get(&c.id).map(|v| c.shown(v, w.thai)).unwrap_or_default());
                w.close("td");
                continue;
            }
            cell(w, t, b, r, c, role, edges);
        }
        w.close("tr");
        details(w, r, cols.len());
    }
}

fn filter_rows(t: &Table, rows: Vec<TableRow>, active: &[blocks_core::FilterClause], query: &str, thai: bool) -> Vec<TableRow> {
    if active.is_empty() && query.trim().is_empty() {
        return rows;
    }
    let mut out = vec![];
    let mut pending: Option<TableRow> = None;
    for r in rows {
        if r.is_group() {
            pending = Some(r);
            continue;
        }
        if t.matches(&r, active, query, thai) {
            if let Some(g) = pending.take() {
                out.push(g);
            }
            out.push(r);
        }
    }
    out
}

fn title_bar(w: &mut W<'_>, t: &Table, filtered: bool, shown_n: usize, total_n: usize) {
    w.open("div", "tbh", &[]);
    if let Some(title) = &t.title {
        w.el("b", "tbt", title);
    }
    if t.shows(&TablePart::Count) {
        let count = if filtered {
            w.locale
                .word("rowsOf")
                .replace("{n}", &shown_n.to_string())
                .replace("{m}", &total_n.to_string())
        } else {
            w.locale
                .word(if total_n == 1 { "row1" } else { "rowsN" })
                .replace("{n}", &total_n.to_string())
        };
        w.el("span", "tbn", &count);
    }
    w.close("div");
}

fn empty_row(w: &mut W<'_>, b: &Value, span: usize, filtered: bool) {
    let span = span.to_string();
    w.raw("<tr>");
    w.open("td", "", &[("colspan", &span)]);
    if filtered {
        w.el("p", "empty", "No rows match the active filters.");
    } else if let Some(e) = b.get("empty").filter(|e| e.is_string() || e.is_object()) {
        super::list::empty_val(w, e, b.get("id"));
    } else {
        w.el("p", "empty", "No rows yet.");
    }
    w.raw("</td></tr>");
}

pub(super) fn draw(w: &mut W<'_>, b: &Value) {
    let Ok(t) = serde_json::from_value::<Table>(b.clone()) else {
        return fallback(w, b);
    };
    let active = t.filters.as_ref().and_then(|f| f.active.as_deref()).unwrap_or(&[]);
    let query = t.filters.as_ref().and_then(|f| f.query.as_deref()).unwrap_or_default();
    let action = t.filters.as_ref().and_then(|f| f.action.as_deref()).filter(|a| !a.is_empty());
    let total_n = t.rows.iter().filter(|r| !r.is_group()).count();
    let sorted = filter_rows(&t, t.sorted(), active, query, w.thai);
    let shown_rows: Vec<&TableRow> = sorted.iter().filter(|r| !r.is_group()).collect();
    let shown_n = shown_rows.len();
    let filtered = !active.is_empty() || !query.trim().is_empty();
    let ed = t.edit.is_some() || t.reorder.is_some();
    let mut at: Vec<(&str, &str)> = vec![];
    if t.phone == Some(TablePhone::Grid) {
        at.push(("data-phone", "grid"));
    }
    if blocks_core::windowed(t.virtualize, t.rows.len()) {
        at.push(("data-virtual", "true"));
    }
    match t.density {
        Some(TableDensity::Compact) => at.push(("data-density", "compact")),
        Some(TableDensity::Comfortable) => at.push(("data-density", "comfortable")),
        _ => {}
    }
    w.open_block("div", if ed { "tbl as-surface ed" } else { "tbl as-surface" }, b, &at);
    if t.title.is_some() || ((total_n > 0 || filtered) && t.shows(&TablePart::Count)) {
        title_bar(w, &t, filtered, shown_n, total_n);
    }
    let fields = t.filter_fields();
    super::filter::draw_table_strip(
        w,
        &super::filter::Strip {
            block_id: b.get("id"),
            action,
            fields: &fields,
            active,
            query,
        },
    );
    w.raw("<div class=\"tb-frame\"><div class=\"tbw\"><table>");
    w.el("caption", "", t.title.as_deref().unwrap_or("Table"));
    let cols: Vec<&Column> = t.laid(&sent(&t));
    let roles = Table::roles(&cols);
    let edges = Table::pin_edges(&cols);
    head(w, &t, &cols, edges);
    body(w, &t, b, &sorted, &cols, &roles, edges);
    if shown_rows.is_empty() {
        empty_row(w, b, cols.len(), filtered);
    }
    w.raw("</tbody>");
    if !shown_rows.is_empty() {
        foot(w, &cols, &roles, &shown_rows, edges);
    }
    w.raw("</table></div><i class=\"tb-fade s\" aria-hidden=\"true\"></i><i class=\"tb-fade e\" aria-hidden=\"true\"></i><i class=\"tb-fade t\" aria-hidden=\"true\"></i><i class=\"tb-fade b\" aria-hidden=\"true\"></i></div></div>");
}
