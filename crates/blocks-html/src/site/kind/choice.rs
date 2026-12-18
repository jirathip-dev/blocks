use serde_json::Value;

use blocks_core::Label;

use crate::site::write::{badge_span, fields, get, go_tag, link, list, one, shown, ticked, tone_style, Go, Pic, W};

pub(super) fn draw(w: &mut W<'_>, b: &Value) {
    if get(b, "style") == Some("follow_up") {
        return super::chips::follow_up(w, b);
    }
    let opts: Vec<&Value> = list(b, "options").iter().filter(|o| o.is_object()).collect();
    let chips = get(b, "layout") == Some("chips");
    let tiled = !chips && opts.iter().any(|o| o.get("src").is_some_and(|s| !s.is_null()));
    let rich = |o: &&Value| ["icon", "subtitle", "badge"].iter().any(|k| o.get(*k).is_some_and(|v| !v.is_null()));
    let carded = !chips && !tiled && (get(b, "layout") == Some("cards") || opts.iter().any(rich));
    if !tiled && !carded && b.get("name").is_some_and(Value::is_string) && b.get("settled").is_none() {
        return super::chips::draw(w, b);
    }
    let key = b.get("name").and_then(Value::as_str).unwrap_or("choice");
    let cls = if tiled {
        "choice as-surface tiles"
    } else {
        "choice as-surface"
    };
    w.open_block("div", cls, b, &[]);
    if super::settle::open(w, b) {
        if carded {
            cards(w, b, &opts, key);
            if let Some(d) = b.get("default").filter(|d| d.is_object()) {
                let t = fields(&[Some(&one("until", d.get("until"))), Some(&one("label", d.get("label")))]);
                ticked(w, "p", "m", Some(&Value::Object(t)));
            }
            other(w, b, &shown(b.get("action")));
        } else {
            options(w, b, opts, key, tiled);
        }
    }
    super::settle::close(w, b);
    w.close("div");
}

fn options(w: &mut W<'_>, b: &Value, mut opts: Vec<&Value>, key: &str, tiled: bool) {
    let rec = b.get("recommended");
    let sel = b.get("selected").map(|s| s.as_array().map_or(s, |a| a.first().unwrap_or(&Value::Null)));
    let sel = sel.filter(|s| !s.is_null());
    opts.sort_by_key(|o| o.get("value") != rec || rec.is_none());
    let action = shown(b.get("action"));
    for o in opts {
        let v = fields(&[b.get("values"), o.get("values"), Some(&one(key, o.get("value")))]);
        let mine = rec.is_some() && o.get("value") == rec;
        let label = format!("{}{}", shown(o.get("label")), if mine { " · recommended" } else { "" });
        let on = sel.is_some() && o.get("value") == sel;
        let pressed: Vec<(&str, &str)> = sel
            .map(|_| ("aria-pressed", if on { "true" } else { "false" }))
            .into_iter()
            .collect();
        if on {
            w.label = "as-picked-label";
        }
        if tiled {
            w.pic = Some(link(o, "src").map_or(Pic::Empty, |s| Pic::Src(s.into())));
        }
        let cls = if on { "pick on as-tint" } else { "pick" };
        match o.get("tap") {
            Some(t) => {
                let go = w.tap(Some(t), b.get("id"));
                w.btn(&label, cls, &go, &pressed, None);
            }
            None => w.submit(&label, cls, b.get("id"), &action, &v, &pressed),
        }
    }
    if let Some(d) = b.get("default").filter(|d| d.is_object()) {
        let t = fields(&[Some(&one("until", d.get("until"))), Some(&one("label", d.get("label")))]);
        ticked(w, "p", "m", Some(&Value::Object(t)));
    }
    other(w, b, &action);
}

fn other(w: &mut W<'_>, b: &Value, action: &str) {
    if let Some(other) = b.get("other").filter(|o| o.is_object()) {
        let v = fields(&[
            b.get("values"),
            Some(&one("choice", Some(&Value::from(shown(other.get("for")))))),
        ]);
        let f = w.post(b.get("id"), action, &v);
        let hint = get(other, "placeholder").unwrap_or("other…");
        w.open("form", "other", &[]);
        w.open(
            "input",
            "",
            &[
                ("name", "other"),
                ("placeholder", hint),
                ("autocomplete", "off"),
                ("form", &f),
            ],
        );
        w.btn("send", "", &Go::Post(f, action.into()), &[], None);
        w.close("form");
    }
}

fn cards(w: &mut W<'_>, b: &Value, opts: &[&Value], key: &str) {
    let sel = match b.get("selected") {
        Some(Value::Array(all)) => all.as_slice(),
        Some(v) => std::slice::from_ref(v),
        None => &[],
    };
    let multi = b.get("multi").and_then(Value::as_bool) == Some(true);
    let action = shown(b.get("action"));
    w.open("div", "oc", &[]);
    for o in opts {
        let value = o.get("value").cloned().unwrap_or(Value::Null);
        let on = sel.contains(&value);
        let picked = if multi {
            let mut next: Vec<Value> = sel.iter().filter(|v| **v != value).cloned().collect();
            if !on {
                next.push(value.clone());
            }
            Value::Array(next)
        } else {
            value.clone()
        };
        let tone = get(o, "tone").unwrap_or_default();
        let style = tone_style("--t", tone, None);
        let cls = ["pick oc-card", if on { "on" } else { "" }, tone, if tone.is_empty() { "" } else { "toned" }]
            .into_iter()
            .filter(|s| !s.is_empty())
            .collect::<Vec<_>>()
            .join(" ");
        let go = match o.get("tap").filter(|t| t.is_object()) {
            Some(t) => w.tap(Some(t), b.get("id")),
            None if action.is_empty() => Go::Stay,
            None => {
                let v = fields(&[b.get("values"), o.get("values"), Some(&one(key, Some(&picked)))]);
                Go::Post(w.post(b.get("id"), &action, &v), action.clone())
            }
        };
        let mut at: Vec<(&str, &str)> = vec![];
        if b.get("selected").is_some_and(|s| !s.is_null()) || multi {
            at.push(("aria-pressed", if on { "true" } else { "false" }));
        }
        at.extend(style.as_deref().map(|s| ("style", s)));
        let tag = go_tag(&go, &mut at);
        let cls = if tag == "a" { format!("btn {cls}") } else { cls };
        w.open(tag, &cls, &at);
        card_body(w, b, o, &value, on);
        w.close(tag);
    }
    w.close("div");
}

fn card_body(w: &mut W<'_>, b: &Value, o: &Value, value: &Value, on: bool) {
    mark(w, get(o, "icon"), "oc-i");
    w.el("span", if on { "as-picked-label" } else { "oc-l" }, &shown(o.get("label")));
    if b.get("recommended").is_some_and(|r| r == value) {
        let rec = Label {
            text: "Recommended".into(),
            ..Label::default()
        };
        badge_span(w, "oc-rec", &serde_json::to_value(rec).unwrap_or_default());
    }
    if let Some(l) = o.get("badge").filter(|l| l.is_object()) {
        badge_span(w, "oc-b", l);
    }
    if let Some(s) = get(o, "subtitle") {
        w.el("small", "oc-s", s);
    }
}

pub(super) fn mark(w: &mut W<'_>, icon: Option<&str>, cls: &str) {
    let Some(name) = icon.filter(|i| !i.is_empty()) else { return };
    if let Some(i) = blocks_core::theme::icon(name) {
        w.raw(&i.svg(cls));
    } else {
        w.open("i", cls, &[("aria-hidden", "true")]);
        w.text(name);
        w.close("i");
    }
}
