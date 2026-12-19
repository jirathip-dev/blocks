use serde::Deserialize;
use std::ops::Range;

use serde_json::Value;

mod rounds;

use crate::site::menu::{menu, On};
use crate::site::write::{badge, chips, get, list, on, sends, shown, ticked, toned, Go, Pic, W};

pub(super) fn avatars(w: &mut W<'_>, f: &Value, cls: &str) {
    let Ok(fig) = blocks_core::Figure::deserialize(f) else {
        return;
    };
    let said = fig.said(&w.locale);
    let (faces, more) = fig.stack();
    w.open("span", &format!("b-stack{cls}"), &[("role", "img"), ("aria-label", &said)]);
    for p in faces {
        let who = format!("--who:var(--cat-{})", p.hue());
        let mut at = vec![("aria-hidden", "true"), ("style", who.as_str())];
        if p.arriving == Some(true) {
            at.push(("data-arriving", "true"));
        }
        let mood = p.mood.as_ref().map(blocks_core::Mood::word);
        if let Some(m) = &mood {
            at.push(("data-mood", m));
        }
        w.open("span", "b-avatar", &at);
        match p.image.as_deref().filter(|u| blocks_core::linkable(u)) {
            Some(src) => w.open("img", "", &[("src", src), ("alt", "")]),
            None => w.text(&p.name.trim().chars().next().map(String::from).unwrap_or_default()),
        }
        w.close("span");
    }
    if let Some(n) = more {
        w.open("span", "b-avatar more", &[("aria-hidden", "true")]);
        w.text(&format!("+{n}"));
        w.close("span");
    }
    w.close("span");
}

pub(super) fn drawn(f: Option<&Value>) -> usize {
    let fig = f.and_then(|f| blocks_core::Figure::deserialize(f).ok()).unwrap_or_default();
    let (faces, more) = fig.stack();
    faces.len() + usize::from(more.is_some())
}

fn tile_tone(tone: Option<&str>) -> &'static str {
    match tone {
        Some("ok" | "working") => " it-ok",
        Some("warn" | "needs") => " it-warn",
        Some("bad" | "fail") => " it-bad",
        Some("info") => " it-info",
        Some("accent" | "done") => " it-accent",
        _ => "",
    }
}

pub(super) fn icon_tile(w: &mut W<'_>, icon: &str, tone: Option<&str>, bare: bool, extra: &str) {
    let cls = format!(
        "itile{}{}{extra}",
        if bare { " bare" } else { "" },
        tile_tone(tone),
    );
    w.open("span", &cls, &[("aria-hidden", "true")]);
    if let Some(i) = blocks_core::theme::icon(icon) {
        w.raw(&i.svg("it-svg"));
    } else if blocks_core::image_url(icon) {
        w.open("img", "it-img", &[("src", icon), ("alt", "")]);
    } else {
        let is_word =
            icon.len() > 1 && icon.bytes().all(|b| b.is_ascii_alphanumeric() || b == b'-' || b == b'_');
        w.el("span", "it-gl", if is_word { "•" } else { icon });
    }
    w.close("span");
}

pub(super) fn figure_has_tile(f: &Value) -> bool {
    list(f, "avatars").is_empty()
        && get(f, "avatar").is_none_or(|s| s.trim().is_empty())
        && get(f, "icon").is_some_and(|s| !s.trim().is_empty())
}

pub(super) fn figure_tile(w: &mut W<'_>, f: &Value, extra: &str) -> bool {
    if !figure_has_tile(f) {
        return false;
    }
    let Some(icon) = get(f, "icon").map(str::trim).filter(|s| !s.is_empty()) else {
        return false;
    };
    let (bare, tone) = match f.get("tile") {
        Some(Value::Bool(false)) => (true, get(f, "state")),
        Some(Value::String(t)) => (false, Some(t.as_str())),
        _ => (false, get(f, "state")),
    };
    icon_tile(w, icon, tone, bare, extra);
    true
}

fn swatch(w: &mut W<'_>, f: &Value) -> bool {
    let Some(sw) = f.get("swatch").and_then(|s| blocks_core::Swatch::deserialize(s).ok()) else {
        return false;
    };
    let Some(fill) = sw.fill() else {
        return false;
    };
    let said = sw.said();
    let style = format!("--sw:{fill}");
    w.open(
        "span",
        "rsw b-row__figure",
        &[("role", "img"), ("aria-label", &said), ("title", &said), ("style", &style)],
    );
    w.close("span");
    true
}

fn figure(w: &mut W<'_>, f: &Value) {
    if swatch(w, f) {
        return;
    }
    if !list(f, "avatars").is_empty() {
        avatars(w, f, " b-row__figure");
        return;
    }
    if let Some(av) = get(f, "avatar").map(str::trim).filter(|s| !s.is_empty()) {
        if blocks_core::image_url(av) {
            w.open("img", "rfv b-row__figure", &[("src", av), ("alt", ""), ("aria-hidden", "true")]);
        } else {
            let initials: String = av.chars().take(2).flat_map(char::to_uppercase).collect();
            w.open("span", "rfv ini b-row__figure", &[("aria-hidden", "true")]);
            w.text(&initials);
            w.close("span");
        }
        return;
    }
    if figure_tile(w, f, " b-row__figure") {
        return;
    }
    let s = get(f, "state").unwrap_or("undefined");
    let (glyph, word, tone) = match s {
        "working" => ("●", "working", "g"),
        "needs" => ("!", "needs you", "r"),
        "fail" => ("✗", "failed", "r"),
        "done" => ("✓", "done", "mute"),
        "merged" => ("✓", "merged", "g"),
        "idle" => ("○", "idle", "mute"),
        other => ("·", other, "mute"),
    };
    w.open(
        "span",
        &format!("rsg {s} b-row__figure"),
        &[("role", "img"), ("aria-label", word), ("title", word)],
    );
    w.el("i", &format!("gl {tone}"), glyph);
    w.close("span");
}

pub(super) fn draw(w: &mut W<'_>, b: &Value) {
    let tile = std::mem::take(&mut w.listed);
    if !list(b, "cells").is_empty() {
        paired(w, b, tile);
    } else if list(b, "rounds").is_empty() {
        row_of(w, b, Some(tile));
    } else {
        rounds::row(w, b);
    }
}

fn rail(w: &mut W<'_>, r: &Value) {
    let label = shown(r.get("label"));
    w.open("span", "rrl b-row__rail", &[]);
    w.el("span", "rrn", &label);
    if let Some(sub) = get(r, "sub").filter(|s| !s.is_empty()) {
        w.el("span", "rrs", sub);
    }
    w.close("span");
}

fn paired(w: &mut W<'_>, b: &Value, tile: bool) {
    let surface = if tile { " as-surface" } else { "" };
    let cls = format!("{} paired{surface}", classes(b));
    let mut attrs: Vec<(&str, &str)> = vec![];
    if b.get("current").and_then(Value::as_bool) == Some(true) {
        attrs.push(("aria-current", "page"));
    }
    w.open_block("div", &cls, b, &attrs);
    if let Some(r) = b.get("rail").filter(|r| r.is_object()) {
        rail(w, r);
    }
    w.open("div", "rcs b-row__cells", &[]);
    super::kids(w, list(b, "cells"));
    w.close("div");
    w.close("div");
}

fn tick(w: &mut W<'_>, b: &Value, t: &Value) {
    let title = shown(b.get("title"));
    let mut attrs = vec![("type", "checkbox"), ("aria-label", title.as_str())];
    if on(t, "checked") {
        attrs.push(("checked", ""));
    }
    match get(t, "action") {
        Some(a) if !on(t, "disabled") => attrs.push(("data-action", a)),
        _ => attrs.push(("disabled", "")),
    }
    w.open("label", "rtk b-row__tick", &[]);
    w.open("input", "", &attrs);
    w.close("label");
}

fn joins(c: char) -> bool {
    matches!(
        c,
        '\u{300}'..='\u{36f}'
            | '\u{483}'..='\u{489}'
            | '\u{64b}'..='\u{65f}'
            | '\u{670}'
            | '\u{e31}'
            | '\u{e34}'..='\u{e3a}'
            | '\u{e47}'..='\u{e4e}'
            | '\u{1ab0}'..='\u{1aff}'
            | '\u{1dc0}'..='\u{1dff}'
            | '\u{200d}'
            | '\u{20d0}'..='\u{20ff}'
            | '\u{fe00}'..='\u{fe0f}'
            | '\u{fe20}'..='\u{fe2f}'
            | '\u{1f3fb}'..='\u{1f3ff}'
            | '\u{e0020}'..='\u{e007f}'
    )
}

fn hit_runs(sub: &Value) -> Option<Vec<(String, bool)>> {
    let text: Vec<char> = sub.get("text")?.as_str()?.chars().collect();
    let hits = sub.get("hits")?.as_array().filter(|h| !h.is_empty())?;
    let n = text.len();
    let inside = |i: usize| text.get(i).is_some_and(|&c| joins(c)) || (i > 0 && text.get(i - 1) == Some(&'\u{200d}'));
    let at = |v: Option<&Value>| v.and_then(Value::as_u64).and_then(|x| usize::try_from(x).ok()).map_or(n, |x| x.min(n));
    let spans = hits
        .iter()
        .map(|h| {
            let (mut a, mut b) = (at(h.get(0)), at(h.get(1)));
            while a > 0 && a < n && inside(a) {
                a -= 1;
            }
            while b < n && inside(b) {
                b += 1;
            }
            (a, b)
        })
        .collect();
    let piece = |r: Range<usize>| text.get(r).unwrap_or_default().iter().collect::<String>();
    Some(blocks_core::hit_runs(spans, n).into_iter().map(|(r, hit)| (piece(r), hit)).collect())
}

fn subtitle(w: &mut W<'_>, sub: &Value) {
    let tone = toned(Some(sub)).1;
    let style = crate::site::write::tone_style("--tc", &tone, None);
    let toned = if style.is_some() { " toned" } else { "" };
    let at: Vec<(&str, &str)> = style.iter().map(|s| ("style", s.as_str())).collect();
    if let Some(runs) = hit_runs(sub) {
        w.open("span", &format!("rs b-row__subtitle {tone}{toned} hit"), &at);
        for (text, hit) in runs {
            if hit {
                w.el("b", "", &text);
            } else {
                w.text(&text);
            }
        }
        w.close("span");
    } else {
        let cls = format!("rs b-row__subtitle {tone}{toned}");
        crate::site::write::ticked_at(w, "span", &cls, &at, if sub.is_object() { sub.get("text") } else { Some(sub) });
    }
}

pub(super) fn face(w: &mut W<'_>, b: &Value, sub: bool) {
    if let Some(r) = b.get("rail").filter(|r| r.is_object()) {
        rail(w, r);
    }
    if let Some(t) = b.get("tick").filter(|t| t.is_object()) {
        tick(w, b, t);
    }
    if let Some(f) = b.get("figure").filter(|f| f.is_object()) {
        figure(w, f);
    }
    w.open("span", "rm", &[]);
    if let Some(k) = get(b, "key") {
        w.el("span", "rk b-row__key", k);
    }
    w.open("span", "rt b-row__title as-title-label", &[]);
    w.text(&shown(b.get("title")));
    if on(b, "changed") {
        let said = w.locale.word("changed");
        w.open("span", "b-changed", &[("role", "img"), ("aria-label", said), ("title", said)]);
        w.close("span");
    }
    w.close("span");
    badge(w, "b-row__badge", b.get("badge"));
    if let Some(s) = b.get("subtitle").filter(|v| sub && !v.is_null()) {
        subtitle(w, s);
    }
    for m in list(b, "meta").iter().filter(|_| sub) {
        let tone = toned(Some(m)).1;
        let style = crate::site::write::tone_style("--tc", &tone, None);
        let toned = if style.is_some() { " toned" } else { "" };
        let at: Vec<(&str, &str)> = style.iter().map(|s| ("style", s.as_str())).collect();
        let cls = format!("rs b-row__meta {tone}{toned}");
        crate::site::write::ticked_at(w, "span", &cls, &at, if m.is_object() { m.get("text") } else { Some(m) });
    }
    chips(w, "span", "rcp b-row__badges", "b-row__chip", list(b, "badges"), b.get("id"));
    if let Some(r) = b.get("bar").filter(|r| r.is_object()) {
        let val = super::steps::value(r);
        let tk = if val == 0 {
            None
        } else {
            get(r, "tone").and_then(|t| crate::site::write::tone_style("--tk", t, None))
        };
        let v = tk.map_or_else(|| format!("--v:{val}"), |t| format!("--v:{val};{t}"));
        super::steps::meter(w, "span", "rpg", r, &[("style", &v)]);
        w.el("b", "", "");
        w.close("span");
    }
    w.close("span");
    if let Some(v) = b.get("value").filter(|v| !v.is_null()) {
        ticked(w, "span", "rv b-row__value", Some(v));
    }
    buttons(w, b);
    trail(w, b);
    if on(b, "unread") {
        w.open("i", "rud b-row__unread", &[("role", "img"), ("aria-label", w.locale.word("dot"))]);
        w.close("i");
    }
}

fn buttons(w: &mut W<'_>, b: &Value) {
    let acts = list(b, "buttons");
    if acts.is_empty() {
        return;
    }
    let count = acts.iter().filter(|a| a.is_object()).count();
    let joined = on(b, "buttons_joined") && count >= 2;
    if joined {
        let title = get(b, "title").filter(|t| !t.is_empty()).unwrap_or("Actions");
        w.open(
            "span",
            "rbs b-row__buttons b-btng",
            &[("role", "group"), ("aria-label", title)],
        );
    } else {
        w.open("span", "rbs b-row__buttons", &[]);
    }
    for a in acts.iter().filter(|a| a.is_object()) {
        pressable(w, a, b.get("id"));
    }
    w.close("span");
}

pub(super) fn pressable(w: &mut W<'_>, a: &Value, block: Option<&Value>) {
    pressable_as(w, a, block, "");
}

pub(super) fn pressable_as(w: &mut W<'_>, a: &Value, block: Option<&Value>, extra: &str) {
    let bad = if get(a, "tone") == Some("bad") { "bad" } else { "" };
    let Some(icon) = get(a, "icon").filter(|i| !i.is_empty()) else {
        let cls = format!("{bad} {extra}");
        return w.act(a, cls.trim(), block, &[]);
    };
    let name = shown(a.get("label"));
    let mut drawn = a.clone();
    match blocks_core::theme::icon(icon) {
        Some(i) => w.pic = Some(Pic::Icon(i.svg(""), true)),
        None if !icon.chars().all(|c| c.is_ascii_alphanumeric() || c == '-' || c == '_') => {
            if let Some(o) = drawn.as_object_mut() {
                o.insert("label".into(), icon.into());
            }
        }
        None => {}
    }
    let cls = format!("ia {bad} {extra}").split_whitespace().collect::<Vec<_>>().join(" ");
    w.act(&drawn, &cls, block, &[("aria-label", &name), ("title", &name)]);
}

fn trail(w: &mut W<'_>, b: &Value) {
    let button = b.get("button").filter(|a| a.is_object());
    let acts = list(b, "menu");
    let all = list(b, "buttons");
    if button.is_none() && acts.is_empty() && all.is_empty() {
        return;
    }
    w.open("span", "rb b-row__trail", &[]);
    if let Some(a) = button {
        let cls = if get(a, "tone") == Some("bad") { "bad" } else { "" };
        w.act(a, cls, b.get("id"), &[]);
    }
    let said = format!("More {}", shown(b.get("title"))).trim().to_owned();
    let on = On { block: b.get("id"), said: Some(&said), bare: false };
    menu(w, "menu", "⋯", acts, if all.is_empty() { "" } else { "rbm" }, &on);
    if !all.is_empty() {
        let folded: Vec<Value> = all.iter().chain(acts).cloned().collect();
        menu(w, "fold", "⋯", &folded, "rbf", &on);
    }
    w.close("span");
}

pub(super) fn classes(b: &Value) -> String {
    let indent = b.get("indent").and_then(Value::as_u64).filter(|i| *i > 0);
    format!(
        "row{}{}{}{}",
        if get(b, "style") == Some("link") { " link" } else { "" },
        if on(b, "sticky") { " sticky" } else { "" },
        indent.map_or(String::new(), |i| format!(" in{}", i.min(3))),
        if b.get("muted").is_some_and(Value::is_object) { " muted" } else { "" }
    )
}

pub(super) fn row_of(w: &mut W<'_>, b: &Value, root: Option<bool>) {
    let hooked = root.is_some();
    let tile = if root == Some(true) { " as-surface" } else { "" };
    let mut cls = classes(b);
    let swipe = list(b, "swipe");
    let muted = b.get("muted").filter(|m| m.is_object());
    let tap = muted.map_or(b.get("tap"), |m| m.get("tap"));
    let go = match tap {
        Some(t) if get(t, "url").is_none() && get(t, "open").is_none() => Go::Stay,
        t => w.tap(t, b.get("id")),
    };
    let id = shown(b.get("id"));
    let own = swipe.is_empty() && hooked;
    let mut attrs: Vec<(&str, &str)> = if own { vec![] } else { vec![("data-id", &id)] };
    let tag = match &go {
        Go::Url(u) => {
            attrs.extend([("href", u.as_str()), ("target", "_blank"), ("rel", "noopener")]);
            "a"
        }
        Go::Open(u) => {
            attrs.push(("href", u.as_str()));
            "a"
        }
        Go::Post(..) | Go::Sheet(_) | Go::Copy(_) | Go::Stay => "div",
    };
    if tag == "a" || tap.is_some() || !swipe.is_empty() {
        cls.push_str(" tap");
    }
    if tag == "div" && (tap.is_some() || !swipe.is_empty()) {
        attrs.extend([("tabindex", "0"), ("role", "button")]);
        attrs.extend(sends(tap).map(|a| ("data-action", a)));
    }
    if b.get("current").and_then(Value::as_bool) == Some(true) {
        attrs.push(("aria-current", "page"));
    }
    let named = w.tile.take();
    if let Some(t) = &named {
        tiled(&mut attrs, b, t);
    }
    if !swipe.is_empty() && hooked {
        w.open_block("div", &format!("rw{tile}"), b, &[]);
    }
    if own {
        w.open_block(tag, &format!("{cls}{tile}"), b, &attrs);
    } else {
        w.open(tag, &cls, &attrs);
    }
    face(w, b, true);
    w.close(tag);
    if !swipe.is_empty() {
        swiped(w, b, swipe, hooked);
    }
}

fn tiled<'a>(attrs: &mut Vec<(&'a str, &'a str)>, b: &Value, t: &'a str) {
    attrs.push(("aria-description", t));
    let n = shown(b.get("badge").and_then(|x| x.get("text")));
    if n.chars().count() < 2 {
        attrs.push(("data-dot", ""));
    }
}

fn swiped(w: &mut W<'_>, b: &Value, swipe: &[Value], hooked: bool) {
    w.open("div", "ra b-row__actions", &[("hidden", "")]);
    for s in swipe {
        let cls = if get(s, "tone") == Some("bad") { "bad" } else { "" };
        w.act(s, cls, b.get("id"), &[]);
    }
    w.close("div");
    if hooked {
        w.close("div");
    }
}
