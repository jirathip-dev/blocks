use serde_json::Value;

use crate::site::write::{get, link, list, on, shown, W};

fn spans(w: &mut W<'_>, all: &[Value]) {
    for s in all.iter().filter(|s| s.is_object()) {
        if let Some(on) = s.get("check").and_then(Value::as_bool) {
            let checked: &[(&str, &str)] = if on { &[("checked", "")] } else { &[] };
            w.open("input", "", &[[("type", "checkbox")].as_slice(), checked, &[("disabled", "")]].concat());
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

fn wrap(w: &mut W<'_>, tag: &str, all: &[Value]) {
    w.open(tag, "", &[]);
    spans(w, all);
    w.close(tag);
}

fn pre(w: &mut W<'_>, lang: &str, text: &str) {
    w.open("pre", "", &[]);
    w.el("code", lang, text);
    w.close("pre");
}

fn code(w: &mut W<'_>, p: &Value) {
    let lang = get(p, "lang").map(|l| format!("lang-{l}")).unwrap_or_default();
    let text = shown(p.get("text"));
    let lines: Vec<&str> = text.split('\n').collect();
    let fold = p.get("fold").and_then(Value::as_u64).and_then(|n| usize::try_from(n).ok());
    let Some((head, rest)) = fold
        .and_then(|n| lines.split_at_checked(n))
        .filter(|(_, rest)| !rest.is_empty())
    else {
        return pre(w, &lang, &text);
    };
    w.open("div", "pfolded", &[]);
    pre(w, &lang, &head.join("\n"));
    w.open("details", "", &[]);
    w.el("summary", "pfold", &format!("Show all {} lines", lines.len()));
    pre(w, &lang, &rest.join("\n"));
    w.close("details");
    w.close("div");
}

fn items(w: &mut W<'_>, p: &Value) {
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
            wrap(w, "label", spans_of);
            w.close("li");
        } else {
            wrap(w, "li", spans_of);
        }
    }
    w.close(tag);
}

fn table(w: &mut W<'_>, p: &Value) {
    let align = list(p, "align");
    let row = |w: &mut W<'_>, tag: &str, cells: &[Value]| {
        w.open("tr", "", &[]);
        for (i, c) in cells.iter().enumerate() {
            let at = align.get(i).and_then(Value::as_str).filter(|a| *a != "auto");
            let attrs: Vec<(&str, &str)> = at.map(|a| ("data-align", a)).into_iter().collect();
            w.open(tag, "", &attrs);
            spans(w, c.as_array().map_or(&[][..], Vec::as_slice));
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

pub(super) fn draw(w: &mut W<'_>, b: &Value) {
    let busy: &[(&str, &str)] = if on(b, "streaming") { &[("aria-busy", "true")] } else { &[] };
    w.open_block("div", "prose", b, busy);
    for p in list(b, "parts") {
        match get(p, "part").unwrap_or_default() {
            "heading" => {
                let level = p.get("level").and_then(Value::as_u64).unwrap_or(2).clamp(1, 6);
                wrap(w, &format!("h{level}"), list(p, "spans"));
            }
            "para" => wrap(w, "p", list(p, "spans")),
            "quote" => wrap(w, "blockquote", list(p, "spans")),
            "list" => items(w, p),
            "code" => code(w, p),
            "rule" => w.raw("<hr>"),
            "table" => table(w, p),
            _ => {}
        }
    }
    w.close("div");
}
