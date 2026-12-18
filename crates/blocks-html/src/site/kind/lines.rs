use serde_json::Value;

use blocks_core::behave;
use blocks_core::Lines;
use crate::site::kind::kids;
use crate::site::menu::{menu, On};
use crate::site::write::{fields, get, list, shown, Go, W};

fn label(c: &Value) -> String {
    get(c, "label").map_or_else(|| shown(c.get("name")), String::from)
}

fn name(c: &Value) -> &str {
    get(c, "name").unwrap_or_default()
}

struct Cols<'v> {
    b: &'v Value,
    sums: Vec<&'v str>,
    scale: usize,
    fixed: bool,
    tools: bool,
}

fn note(r: &Value) -> bool {
    get(r, "kind") == Some("note")
}

fn warn(e: &Value) -> bool {
    get(e, "tone") == Some("warn")
}

fn mark(mine: &[&&Value], name: Option<&Value>) -> &'static str {
    let on: Vec<&&&Value> = mine.iter().filter(|e| name.is_none() || e.get("name") == name).collect();
    match (on.iter().any(|e| !warn(e)), on.is_empty()) {
        (true, _) => "err",
        (false, false) => "warn",
        _ => "",
    }
}

impl Cols<'_> {
    fn summed(&self, c: &Value) -> bool {
        self.sums.contains(&name(c))
    }

    fn num(&self, c: &Value) -> bool {
        self.summed(c) || get(c, "keyboard") == Some("number")
    }

    fn calc(&self, c: &Value) -> Option<&Value> {
        self.b.get("calc")?.get(name(c)).filter(|e| !e.is_null())
    }

    fn read_only(&self, c: &Value) -> bool {
        c.get("enabled") == Some(&Value::Bool(false)) || self.calc(c).is_some()
    }

    fn cell(&self, r: &Value, c: &Value) -> Value {
        let values = r.get("values").unwrap_or(&Value::Null);
        match self.calc(c) {
            Some(e) => behave::calc(e, values),
            None => values.get(name(c)).cloned().unwrap_or_default(),
        }
    }

    fn shown(&self, r: &Value, c: &Value) -> String {
        let v = shown(Some(&self.cell(r, c)));
        match Lines::minor(&v, self.scale) {
            Some(m) if self.summed(c) => Lines::money(m, self.scale),
            _ if v.is_empty() => "—".into(),
            _ => v,
        }
    }

    fn folds(&self, r: &Value) -> bool {
        !note(r) && (!list(self.b, "detail").is_empty() || !list(r, "blocks").is_empty())
    }

    fn total(&self, key: &str) -> i128 {
        let col = list(self.b, "columns").iter().find(|c| name(c) == key);
        let items = list(self.b, "items").iter().filter(|r| !note(r));
        let each = items.map(|r| match col {
            Some(c) => shown(Some(&self.cell(r, c))),
            None => shown(r.get("values").and_then(|v| v.get(key))),
        });
        each.filter_map(|v| Lines::minor(&v, self.scale)).sum()
    }

    fn width(&self, c: &Value) -> &'static str {
        match (self.summed(c), self.num(c), get(c, "type")) {
            (true, _, _) => "14ch",
            (_, true, _) => "10ch",
            (_, _, Some("picker")) => "minmax(0,1.4fr)",
            _ => "minmax(0,2fr)",
        }
    }
}

fn cell(w: &mut W<'_>, k: &Cols<'_>, at: (usize, &Value), c: &Value, bad: &str, form: Option<&str>) {
    let (i, r) = at;
    let cls = format!(
        "lqc{}{}{}{bad}",
        if k.num(c) { " num" } else { "" },
        if k.read_only(c) { " ro" } else { "" },
        if bad.is_empty() { "" } else { " " }
    );
    w.open("label", &cls, &[]);
    w.el("span", "lqk", &label(c));
    if k.read_only(c) {
        let id = shown(r.get("id"));
        w.open("span", "lqv", &[("data-row", &id), ("data-cell", name(c))]);
        w.text(&k.shown(r, c));
        w.close("span");
        return w.close("label");
    }
    let key = format!("{}.{i}.{}", shown(k.b.get("name")), name(c));
    let aria = format!("{}, line {}", label(c), i + 1);
    let raw = shown(r.get("values").and_then(|v| v.get(name(c))));
    let value = match Lines::minor(&raw, k.scale) {
        Some(m) if k.summed(c) => Lines::money(m, k.scale),
        _ => raw,
    };
    let mut attrs = vec![("name", key.as_str()), ("aria-label", aria.as_str())];
    attrs.extend(form.map(|f| ("form", f)));
    if bad == "err" {
        attrs.push(("aria-invalid", "true"));
    }
    if get(c, "type") == Some("picker") {
        w.open("select", "", &attrs);
        w.option("", get(c, "placeholder").unwrap_or("choose…"), value.is_empty());
        for o in list(c, "options").iter().map(|o| shown(Some(o))) {
            w.option(&o, &o, o == value);
        }
        w.close("select");
    } else {
        let mode = if k.num(c) { "decimal" } else { "text" };
        let hint = get(c, "placeholder").unwrap_or_default();
        attrs.extend([
            ("type", "text"),
            ("autocomplete", "off"),
            ("placeholder", hint),
            ("inputmode", mode),
            ("value", &value),
        ]);
        w.open("input", "", &attrs);
    }
    w.close("label");
}

fn totals(w: &mut W<'_>, k: &Cols<'_>) {
    w.open("div", "lqt", &[]);
    w.el("span", "", "");
    let mut named = false;
    for c in list(k.b, "columns") {
        if k.summed(c) {
            w.open("span", "num", &[]);
            w.el("span", "tk", &label(c));
            w.el("b", "", &Lines::money(k.total(name(c)), k.scale));
            w.close("span");
        } else {
            w.el("span", if named { "" } else { "tl" }, if named { "" } else { "total" });
            named = true;
        }
    }
    if k.tools {
        w.el("span", "", "");
    }
    w.close("div");
}

fn balance(w: &mut W<'_>, k: &Cols<'_>) -> bool {
    let Some([d, c]) = k.b.get("balance").and_then(Value::as_array).map(Vec::as_slice) else {
        return false;
    };
    let cols = list(k.b, "columns");
    let lower = |x: &Value| {
        let col = cols.iter().find(|c| c.get("name") == Some(x));
        col.map_or_else(|| shown(Some(x)), label).to_lowercase()
    };
    let gap = k.total(&shown(Some(d))) - k.total(&shown(Some(c)));
    let say = if gap == 0 {
        format!("balanced · {} = {}", lower(d), lower(c))
    } else {
        let short = if gap > 0 { lower(c) } else { lower(d) };
        format!("out of balance · {short} short by {}", Lines::money(gap.abs(), k.scale))
    };
    w.open("p", if gap == 0 { "lqb ok" } else { "lqb off" }, &[("role", "status")]);
    w.text(&say);
    w.close("p");
    gap != 0
}

fn submit(w: &mut W<'_>, s: &Value, f: &str, errors: &[&Value], out: bool) {
    let holding: Vec<&&Value> = errors.iter().filter(|e| !warn(e)).collect();
    let mut bad: Vec<&Value> = holding
        .iter()
        .filter_map(|e| e.get("row").filter(|r| !r.is_null()))
        .collect();
    bad.sort_by_key(ToString::to_string);
    bad.dedup();
    let note = Lines::hold(bad.len(), !holding.is_empty(), out);
    let label = shown(s.get("label"));
    w.open("div", "ra", &[]);
    if !note.is_empty() {
        w.el("p", "m lqw", &format!("{note} to {label}"));
    }
    let off = !note.is_empty() || s.get("off") == Some(&Value::Bool(true));
    let go = Go::Post(f.into(), shown(s.get("action")));
    w.btn(&label, "", &go, if off { &[("disabled", "")] } else { &[] }, None);
    w.close("div");
}

fn head(w: &mut W<'_>, k: &Cols<'_>) {
    w.open("div", "lqh", &[("aria-hidden", "true")]);
    w.el("span", "", "");
    for c in list(k.b, "columns") {
        w.el("span", if k.num(c) { "num" } else { "" }, &label(c));
    }
    if k.tools {
        w.el("span", "", "");
    }
    w.close("div");
}

fn said(w: &mut W<'_>, e: &Value) {
    let text = shown(e.get("message"));
    if !text.is_empty() {
        w.el("p", if warn(e) { "lqe warn" } else { "lqe" }, &text);
    }
}

fn noted(w: &mut W<'_>, k: &Cols<'_>, (i, r): (usize, &Value), form: Option<&str>) {
    let key = format!("{}.{i}.note", shown(k.b.get("name")));
    let aria = format!("Note, line {}", i + 1);
    let value = shown(r.get("values").and_then(|v| v.get("note")));
    w.open("label", "lqc lqnote", &[]);
    w.el("span", "lqtag", "Note");
    let mut attrs = vec![("type", "text"), ("autocomplete", "off"), ("name", key.as_str())];
    attrs.extend([("value", value.as_str()), ("aria-label", aria.as_str())]);
    attrs.extend(form.map(|f| ("form", f)));
    w.open("input", "", &attrs);
    w.close("label");
}

fn tail(w: &mut W<'_>, k: &Cols<'_>, (i, r): (usize, &Value), fold: &str, few: bool) {
    w.open("span", "lqo", &[]);
    if k.folds(r) {
        let open = r.get("open") == Some(&Value::Bool(true));
        let aria = format!("details, line {}", i + 1);
        let at = [("aria-expanded", if open { "true" } else { "false" }), ("aria-controls", fold), ("aria-label", &aria)];
        w.btn(if open { "▾" } else { "▸" }, "lqch", &Go::Stay, &at, None);
    }
    let id = shown(r.get("id"));
    let acts: Vec<Value> = list(r, "menu")
        .iter()
        .map(|a| {
            let mut a = a.clone();
            if let Some(o) = a.as_object_mut() {
                let values = o.entry("values").or_insert_with(|| Value::Object(serde_json::Map::new()));
                if let Some(v) = values.as_object_mut() {
                    v.insert("row".into(), Value::from(id.as_str()));
                }
            }
            a
        })
        .collect();
    let more = format!("More, line {}", i + 1);
    menu(w, &format!("row-{id}"), "⋯", &acts, "lqm", &On { block: k.b.get("id"), said: Some(&more), bare: false });
    if !k.fixed {
        let aria = format!("remove line {}", i + 1);
        let mut at = vec![("aria-label", aria.as_str())];
        at.extend(few.then_some(("disabled", "")));
        w.btn("×", "lqx", &Go::Stay, &at, None);
    }
    w.close("span");
}

fn detail(w: &mut W<'_>, k: &Cols<'_>, (i, r): (usize, &Value), fold: &str, form: Option<&str>) {
    let aria = format!("details, line {}", i + 1);
    let mut at = vec![("id", fold), ("role", "group"), ("aria-label", aria.as_str())];
    at.extend((r.get("open") != Some(&Value::Bool(true))).then_some(("hidden", "")));
    w.open("div", "lqd", &at);
    for c in list(k.b, "detail") {
        cell(w, k, (i, r), c, "", form);
    }
    kids(w, list(r, "blocks"));
    w.close("div");
}

fn row(w: &mut W<'_>, k: &Cols<'_>, (i, r): (usize, &Value), errors: &[&Value], (form, few): (Option<&str>, bool)) {
    let n = (i + 1).to_string();
    let mine: Vec<&&Value> = errors
        .iter()
        .filter(|e| e.get("row").is_some_and(|x| Some(x) == r.get("id")))
        .collect();
    let id = shown(r.get("id"));
    let fold: String = format!("{}-{}-{id}-detail", w.screen(), shown(k.b.get("id")))
        .chars()
        .map(|c| if c.is_ascii_alphanumeric() || c == '_' || c == '-' { c } else { '-' })
        .collect();
    let sub = r.get("parent").is_some_and(|p| !p.is_null());
    let cls = ["lqr", mark(&mine, None), if note(r) { "note" } else { "" }, if sub { "sub" } else { "" }];
    let cls: Vec<&str> = cls.into_iter().filter(|c| !c.is_empty()).collect();
    let line = format!("line {n}");
    w.open("div", &cls.join(" "), &[("role", "group"), ("aria-label", &line)]);
    w.el("i", "lqn", &n);
    if note(r) {
        noted(w, k, (i, r), form);
    } else {
        for c in list(k.b, "columns") {
            cell(w, k, (i, r), c, mark(&mine, Some(c.get("name").unwrap_or(&Value::Null))), form);
        }
    }
    if k.tools {
        tail(w, k, (i, r), &fold, few);
    }
    w.close("div");
    for e in mine {
        said(w, e);
    }
    if k.folds(r) {
        detail(w, k, (i, r), &fold, form);
    }
}

pub(super) fn draw(w: &mut W<'_>, b: &Value) {
    let scale = b
        .get("scale")
        .and_then(Value::as_u64)
        .and_then(|s| usize::try_from(s).ok())
        .unwrap_or(2);
    let sums = list(b, "sum").iter().filter_map(Value::as_str).collect();
    let (cols, rows) = (list(b, "columns"), list(b, "items"));
    let fixed = b.get("add").is_none_or(Value::is_null);
    let mut k = Cols { b, sums, scale, fixed, tools: false };
    let extra = rows.iter().any(|r| k.folds(r) || !list(r, "menu").is_empty());
    k.tools = !fixed || extra || rows.iter().any(note);
    let ids: Vec<&Value> = rows.iter().filter_map(|r| r.get("id")).collect();
    let errors: Vec<&Value> = list(b, "errors")
        .iter()
        .filter(|e| e.get("row").is_none_or(|r| r.is_null() || ids.contains(&r)))
        .collect();
    let mut widths = vec!["3ch"];
    widths.extend(cols.iter().map(|c| k.width(c)));
    if k.tools {
        widths.push(if extra { "auto" } else { "32px" });
    }
    let style = format!("--lq-cols: {};", widths.join(" "));
    let sub = b.get("submit").filter(|s| s.is_object());
    let form = sub.map(|s| w.post(b.get("id"), &shown(s.get("action")), &fields(&[s.get("values")])));
    w.open_block("div", "lq", b, &[("style", &style)]);
    head(w, &k);
    if rows.is_empty() {
        w.el("p", "empty", get(b, "empty").unwrap_or("no lines yet"));
    }
    let min = b.get("min").and_then(Value::as_u64).unwrap_or(0);
    let few = u64::try_from(rows.len()).unwrap_or(u64::MAX) <= min;
    for (i, r) in rows.iter().enumerate() {
        row(w, &k, (i, r), &errors, (form.as_deref(), few));
    }
    for e in errors.iter().filter(|e| e.get("row").is_none_or(Value::is_null)) {
        said(w, e);
    }
    if !fixed {
        w.open("div", "lqa", &[]);
        w.btn(&shown(b.get("add")), "", &Go::Stay, &[("disabled", "")], None);
        w.close("div");
    }
    w.open("div", "lqf", &[]);
    if !k.sums.is_empty() {
        totals(w, &k);
    }
    let out = balance(w, &k);
    if let (Some(s), Some(f)) = (sub, form.as_deref()) {
        submit(w, s, f, &errors, out);
    }
    w.close("div");
    w.close("div");
}
