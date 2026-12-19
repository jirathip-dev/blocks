use serde_json::Value;

use super::{kids, kids_plain};
use crate::site::write::{badge, chips, fields, get, go_tag, list, on, one, shown, ticked, toned, Go, W};
use crate::site::menu::{menu, On};

fn draw_fold(w: &mut W<'_>, fold: &Value) {
    w.open(
        "div",
        "fold",
        &[("tabindex", "0"), ("role", "button"), ("aria-expanded", "false")],
    );
    w.el("span", "fl", &shown(fold.get("line")));
    if let Some(m) = fold.get("main").filter(|m| m.is_object()) {
        let v = fields(&[m.get("values"), Some(&one("choice", m.get("value")))]);
        w.submit(
            &shown(m.get("label")),
            "main",
            m.get("block"),
            &shown(m.get("action")),
            &v,
            &[],
        );
    }
    w.close("div");
}

fn draw_actions(w: &mut W<'_>, b: &Value, buttons: &[Value]) {
    let count = buttons.iter().filter(|x| x.is_object()).count();
    let joined = on(b, "buttons_joined") && count >= 2;
    if joined {
        let title = get(b, "title").filter(|t| !t.is_empty()).unwrap_or("Actions");
        w.open(
            "div",
            "bar b-card__actions b-btng",
            &[("role", "group"), ("aria-label", title)],
        );
        kids_plain(w, buttons);
    } else {
        w.open("div", "bar b-card__actions", &[]);
        kids(w, buttons);
    }
    w.close("div");
}

fn draw_head(w: &mut W<'_>, b: &Value, dot: Option<&str>, mark: Option<&Value>, avatars: &[&str], actions: &[Value], go: Option<&Go>) {
    w.open("div", "ch", &[]);
    if let Some(d) = dot {
        let style = crate::site::write::tone_style("--tc", d, None);
        let mut at = vec![("aria-hidden", "true")];
        at.extend(style.as_deref().map(|s| ("style", s)));
        w.open("i", &format!("b-card__dot {d}"), &at);
        w.close("i");
    }
    let named = [get(b, "title"), get(b, "id")].into_iter().flatten().find(|t| !t.is_empty()).unwrap_or("Open");
    let mut at = vec![("aria-label", named)];
    let tag = go.map(|g| go_tag(g, &mut at));
    if let Some(t) = tag {
        w.open(t, "card-open", &at);
    }
    w.el("b", "b-card__title as-title-label", &shown(b.get("title")));
    if let Some(t) = tag {
        w.close(t);
    }
    badge(w, "b-card__badge", mark);
    if let Some(m) = b.get("meta").filter(|v| !v.is_null()) {
        w.raw(" ");
        ticked(w, "span", "m", Some(m));
    }
    if !avatars.is_empty() {
        w.open("div", "b-card__avatars", &[]);
        for a in avatars {
            w.el("span", "b-card__avatar", a);
        }
        w.close("div");
    }
    if !actions.is_empty() {
        draw_actions(w, b, actions);
    }
    let said = format!("More {}", shown(b.get("title"))).trim().to_owned();
    let on = On {
        block: b.get("id"),
        said: Some(&said),
        bare: false,
    };
    menu(w, "menu", "⋯", list(b, "menu"), "", &on);
    w.close("div");
}

pub(super) fn draw(w: &mut W<'_>, b: &Value) {
    let tone = shown(b.get("tone"));
    let style = crate::site::write::tone_style("--cd-t", &tone, None);
    let custom_cls = if style.is_some() { " toned" } else { "" };
    let tap = b.get("tap").filter(|t| t.is_object());
    let go = tap.map(|t| w.tap(Some(t), b.get("id")));
    let tapped = if tap.is_some() { " tap" } else { "" };
    let fold = b.get("fold").filter(|f| f.is_object());
    let front = b.get("front").filter(|f| f.is_object() && fold.is_none());
    let surface = if front.is_some() { "b-card--turn" } else { "as-surface" };
    let cls = format!("card {surface} {tone}{custom_cls} k-{}{tapped}", shown(b.get("kind")));
    let at: Vec<(&str, &str)> = style.iter().map(|s| ("style", s.as_str())).collect();
    w.open_block("div", &cls, b, &at);
    if let Some(fold) = fold {
        draw_fold(w, fold);
    } else if let Some(f) = front {
        w.open("div", "b-card__face b-card__front as-surface", &[]);
        kids(w, std::slice::from_ref(f));
        turn_button(w, "b-card__turn", "turnEdit");
        w.close("div");
        w.open("div", "b-card__face b-card__back as-surface away", &[]);
        back(w, b, go.as_ref());
        w.open("div", "bar b-card__turnbar", &[]);
        turn_button(w, "b-card__turn primary", "turnDone");
        w.close("div");
        w.close("div");
    } else {
        back(w, b, go.as_ref());
    }
    w.close("div");
}

fn turn_button(w: &mut W<'_>, cls: &str, word: &str) {
    let label = w.locale.word(word);
    w.open("button", cls, &[("type", "button")]);
    w.el("span", "as-button-label", label);
    w.close("button");
}

fn back(w: &mut W<'_>, b: &Value, go: Option<&Go>) {
    let mark = b.get("badge").filter(|v| !v.is_null());
    let titled = get(b, "title").is_some_and(|t| !t.is_empty());
    let dot = get(b, "dot").filter(|d| !d.is_empty());
    let avatars: Vec<&str> = list(b, "avatars")
        .iter()
        .filter_map(Value::as_str)
        .filter(|s| !s.is_empty())
        .collect();
    let badges = list(b, "badges");
    let sub = b.get("subtitle").filter(|v| !v.is_null());
    let buttons = list(b, "buttons");
    let has_buttons = buttons.iter().any(Value::is_object);
    let head_buttons = has_buttons && get(b, "buttons_at") == Some("header");
    let head_actions: &[Value] = if head_buttons { buttons } else { &[] };
    let menued = !list(b, "menu").is_empty();
    if titled || mark.is_some() || dot.is_some() || !avatars.is_empty() || head_buttons || menued || go.is_some() {
        draw_head(w, b, dot, mark, &avatars, head_actions, go);
    }
    chips(w, "div", "b-card__badges", "b-card__badge", badges, b.get("id"));
    if let Some(s) = sub {
        let (text, tone) = toned(Some(s));
        let sub_style = crate::site::write::tone_style("--tc", &tone, None);
        let sub_at: Vec<(&str, &str)> = sub_style.iter().map(|st| ("style", st.as_str())).collect();
        w.open("p", format!("m b-card__subtitle {tone}").trim_end(), &sub_at);
        w.text(&text);
        w.close("p");
    }
    let blocks = list(b, "blocks");
    let headed = titled
        || mark.is_some()
        || dot.is_some()
        || !avatars.is_empty()
        || head_buttons
        || badges.iter().any(Value::is_object)
        || sub.is_some();
    if b.get("divider") == Some(&Value::Bool(true)) && headed && !blocks.is_empty() {
        w.raw("<hr class=\"b-card__divider\">");
    }
    kids(w, blocks);
    if has_buttons && !head_buttons {
        draw_actions(w, b, buttons);
    }
}
