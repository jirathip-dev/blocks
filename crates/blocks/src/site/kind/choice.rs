use serde_json::Value;

use crate::site::write::{fields, get, link, list, one, shown, ticked, Go, Pic, W};

pub(super) fn draw(w: &mut W<'_>, b: &Value) {
    let opts: Vec<&Value> = list(b, "options").iter().filter(|o| o.is_object()).collect();
    let tiled = opts.iter().any(|o| o.get("src").is_some_and(|s| !s.is_null()));
    if !tiled && b.get("name").is_some_and(Value::is_string) && b.get("settled").is_none() {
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
        options(w, b, opts, key, tiled);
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
