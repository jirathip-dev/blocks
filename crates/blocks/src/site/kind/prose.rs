use serde_json::Value;

use crate::site::write::{get, kbd_list, kbds_html, link, list, on, shown, W};

fn cite(w: &mut W<'_>, n: u64, src: Option<&str>) {
    let (num, name) = (n.to_string(), format!("Source {n}"));
    let at = [("role", "doc-noteref"), ("aria-label", name.as_str())];
    let href = src.map(|id| format!("#{id}-{n}"));
    let tag = if href.is_some() { "a" } else { "span" };
    let link: Vec<(&str, &str)> = href.as_deref().map(|h| ("href", h)).into_iter().collect();
    w.open(tag, "pcite", &[link.as_slice(), &at].concat());
    w.text(&num);
    w.close(tag);
}

fn spans(w: &mut W<'_>, all: &[Value], src: Option<&str>) {
    for s in all.iter().filter(|s| s.is_object()) {
        if let Some(n) = s.get("cite").and_then(Value::as_u64) {
            cite(w, n, src);
            continue;
        }
        if let Some(on) = s.get("check").and_then(Value::as_bool) {
            let checked: &[(&str, &str)] = if on { &[("checked", "")] } else { &[] };
            w.open("input", "", &[[("type", "checkbox")].as_slice(), checked, &[("disabled", "")]].concat());
            continue;
        }
        let keys = kbd_list(s);
        if !keys.is_empty() {
            kbds_html(w, &keys, false, get(s, "text"));
            continue;
        }
        let image = link(s, "image");
        let link = link(s, "link");
        let marks: Vec<&str> = [("s", "strike"), ("b", "bold"), ("i", "italic"), ("code", "code")]
            .into_iter()
            .filter(|(_, k)| on(s, k))
            .map(|(t, _)| t)
            .collect();
        if let Some(href) = link {
            w.open("a", "", &[("href", href)]);
        }
        for t in &marks {
            w.open(t, "", &[]);
        }
        match image {
            Some(src) => w.open("img", "pimg", &[("src", src), ("alt", &shown(s.get("text"))), ("loading", "lazy")]),
            None => w.text(&shown(s.get("text"))),
        }
        for t in marks.iter().rev() {
            w.close(t);
        }
        if link.is_some() {
            w.close("a");
        }
    }
}

fn wrap(w: &mut W<'_>, tag: &str, all: &[Value], src: Option<&str>) {
    w.open(tag, "", &[]);
    spans(w, all, src);
    w.close(tag);
}

pub(super) fn highlights(v: &Value) -> std::collections::BTreeSet<usize> {
    let raw: Vec<u32> = v
        .get("highlight")
        .and_then(Value::as_array)
        .into_iter()
        .flatten()
        .filter_map(Value::as_u64)
        .filter_map(|n| u32::try_from(n).ok())
        .collect();
    crate::kind::highlight_set((!raw.is_empty()).then_some(raw.as_slice()))
}

pub(super) fn wrap_input(w: &mut W<'_>, text: &str) -> Option<String> {
    if crate::kind::max_line_chars(text) <= crate::kind::WRAP_CHAR_THRESHOLD {
        return None;
    }
    let id = format!("b-w{}", w.seq());
    w.open("input", "wrp-chk b-sr", &[("id", &id), ("type", "checkbox")]);
    Some(id)
}

pub(super) fn wrap_and_copy(w: &mut W<'_>, wrap_id: Option<&str>) {
    if let Some(id) = wrap_id {
        w.open("label", "wrp", &[("for", id), ("aria-label", "Wrap lines")]);
        w.open("span", "ctl-pill", &[]);
        w.open("span", "wrp-chk-mark", &[("aria-hidden", "true")]);
        w.text("✓ ");
        w.close("span");
        w.text("Wrap");
        w.close("span");
        w.close("label");
    }
    w.open("button", "cpy", &[("type", "button")]);
    w.el("span", "ctl-pill as-button-label", w.locale.word("copy"));
    w.close("button");
}

pub(super) fn code_lines(
    w: &mut W<'_>,
    cls: &str,
    text: &str,
    hl: &std::collections::BTreeSet<usize>,
    start_line: usize,
) {
    if hl.is_empty() {
        w.el("code", cls, text);
        return;
    }
    let code_cls = if cls.is_empty() {
        "clns".to_string()
    } else {
        format!("{cls} clns")
    };
    w.open("code", &code_cls, &[]);
    for (i, line) in text.split('\n').enumerate() {
        let on = hl.contains(&(start_line + i));
        w.el("span", if on { "cln hl" } else { "cln" }, line);
    }
    w.close("code");
}

fn pre(w: &mut W<'_>, lang: &str, text: &str, hl: &std::collections::BTreeSet<usize>, start_line: usize) {
    w.open("pre", "", &[]);
    code_lines(w, lang, text, hl, start_line);
    w.close("pre");
}

fn code_head(w: &mut W<'_>, lang: Option<&str>, wrap_id: Option<&str>) {
    w.open("div", "pcode-h", &[]);
    if let Some(l) = lang.filter(|s| !s.is_empty()) {
        w.el("span", "pcode-l", l);
    }
    wrap_and_copy(w, wrap_id);
    w.close("div");
}

fn code(w: &mut W<'_>, p: &Value, streaming: bool) {
    let raw_lang = get(p, "lang").filter(|s| !s.is_empty());
    let lang = raw_lang.map(|l| format!("lang-{l}")).unwrap_or_default();
    let text = shown(p.get("text"));
    let hl = highlights(p);
    let lines: Vec<&str> = text.split('\n').collect();
    let fold = p.get("fold").and_then(Value::as_u64).and_then(|n| u32::try_from(n).ok());
    let Some((head, rest)) = crate::Part::code_fold(fold, lines.len(), streaming)
        .and_then(|n| lines.split_at_checked(n))
        .filter(|(_, rest)| !rest.is_empty())
    else {
        w.open("div", "pcode", &[]);
        let wrap_id = wrap_input(w, &text);
        code_head(w, raw_lang, wrap_id.as_deref());
        pre(w, &lang, &text, &hl, 1);
        w.close("div");
        return;
    };
    w.open("div", "pcode pfolded", &[]);
    let wrap_id = wrap_input(w, &text);
    code_head(w, raw_lang, wrap_id.as_deref());
    if !head.is_empty() {
        pre(w, &lang, &head.join("\n"), &hl, 1);
    }
    w.open("details", "", &[]);
    w.el("summary", "pfold", &format!("Show all {} lines", lines.len()));
    pre(w, &lang, &rest.join("\n"), &hl, head.len() + 1);
    w.close("details");
    w.close("div");
}

fn items(w: &mut W<'_>, p: &Value, src: Option<&str>) {
    let tag = if on(p, "ordered") { "ol" } else { "ul" };
    let num = |k: &str| p.get(k).and_then(Value::as_u64).map(|n| n.to_string());
    let (start, depth) = (num("start").filter(|_| tag == "ol"), num("depth").filter(|d| d != "0"));
    let attrs: Vec<(&str, &str)> = [("start", start.as_deref()), ("data-depth", depth.as_deref())]
        .into_iter()
        .filter_map(|(k, v)| Some((k, v?)))
        .collect();
    w.open(tag, "", &attrs);
    for item in list(p, "items") {
        let spans_of = item.as_array().map_or(&[][..], Vec::as_slice);
        if spans_of.first().is_some_and(|s| s.get("check").is_some_and(Value::is_boolean)) {
            w.open("li", "task", &[]);
            wrap(w, "label", spans_of, src);
            w.close("li");
        } else {
            wrap(w, "li", spans_of, src);
        }
    }
    w.close(tag);
}

fn table(w: &mut W<'_>, p: &Value, src: Option<&str>) {
    let align = list(p, "align");
    let row = |w: &mut W<'_>, tag: &str, cells: &[Value]| {
        w.open("tr", "", &[]);
        for (i, c) in cells.iter().enumerate() {
            let at = align.get(i).and_then(Value::as_str).filter(|a| *a != "auto");
            let attrs: Vec<(&str, &str)> = at.map(|a| ("data-align", a)).into_iter().collect();
            w.open(tag, "", &attrs);
            spans(w, c.as_array().map_or(&[][..], Vec::as_slice), src);
            w.close(tag);
        }
        w.close("tr");
    };
    w.open("div", "ptable", &[]);
    w.open("table", "", &[]);
    w.open("thead", "", &[]);
    row(w, "th", list(p, "head"));
    w.close("thead");
    w.open("tbody", "", &[]);
    for r in list(p, "rows") {
        row(w, "td", r.as_array().map_or(&[][..], Vec::as_slice));
    }
    w.close("tbody");
    w.close("table");
    w.close("div");
}

pub(super) fn rhythm_attrs(b: &Value) -> (Option<&'static str>, Option<String>) {
    let Some(r) = b.get("rhythm") else {
        return (None, None);
    };
    let preset_name = |v: Option<&Value>| match v.and_then(Value::as_str) {
        Some("compact") => Some("compact"),
        Some("body") => Some("body"),
        Some("doc") => Some("doc"),
        _ => None,
    };
    if let Some(p) = preset_name(Some(r)) {
        return (Some(p), None);
    }
    let Some(o) = r.as_object() else {
        return (None, None);
    };
    let preset = preset_name(o.get("preset"));
    let vars: Vec<String> = [
        (
            "--pr-size",
            o.get("size"),
            crate::theme::prose::PROSE_SIZE_MIN,
            crate::theme::prose::PROSE_SIZE_MAX,
        ),
        (
            "--pr-leading",
            o.get("leading"),
            crate::theme::prose::PROSE_LEADING_MIN,
            crate::theme::prose::PROSE_LEADING_MAX,
        ),
        (
            "--pr-flow",
            o.get("flow"),
            crate::theme::prose::PROSE_FLOW_MIN,
            crate::theme::prose::PROSE_FLOW_MAX,
        ),
    ]
    .into_iter()
    .filter_map(|(k, v, lo, hi)| {
        let n = v?.as_f64().filter(|x| x.is_finite())?.clamp(lo, hi);
        Some(format!("{k}:{n}"))
    })
    .collect();
    let style = (!vars.is_empty()).then(|| vars.join(";"));
    (preset, style)
}

pub(super) fn draw(w: &mut W<'_>, b: &Value) {
    let streaming = on(b, "streaming");
    let (preset, style) = rhythm_attrs(b);
    let mut attrs: Vec<(&str, &str)> = vec![];
    if streaming {
        attrs.push(("aria-busy", "true"));
    }
    if let Some(p) = preset {
        attrs.push(("data-rhythm", p));
    }
    if let Some(s) = style.as_deref() {
        attrs.push(("style", s));
    }
    w.open_block("div", "prose", b, &attrs);
    let src = get(b, "sources").filter(|s| !s.is_empty());
    for p in list(b, "parts") {
        match get(p, "part").unwrap_or_default() {
            "heading" => {
                let level = p.get("level").and_then(Value::as_u64).unwrap_or(2).clamp(1, 6);
                wrap(w, &format!("h{level}"), list(p, "spans"), src);
            }
            "para" => wrap(w, "p", list(p, "spans"), src),
            "quote" => wrap(w, "blockquote", list(p, "spans"), src),
            "list" => items(w, p, src),
            "code" => code(w, p, streaming),
            "rule" => w.raw("<hr>"),
            "table" => table(w, p, src),
            _ => {}
        }
    }
    w.close("div");
}
