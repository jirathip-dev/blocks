use serde_json::Value;

use crate::site::write::{get, go_tag, link, list, on, shown, W};
use blocks_core::theme::icon as icon_named;

fn icon(w: &mut W<'_>, l: &Value) {
    if let Some(src) = get(l, "image").filter(|s| !s.is_empty()) {
        w.open("img", "sdi", &[("src", src), ("alt", ""), ("aria-hidden", "true")]);
        return;
    }
    if let Some(i) = get(l, "icon").and_then(icon_named) {
        w.raw(&i.svg("sdi"));
        return;
    }
    let label = get(l, "label").unwrap_or_default();
    let glyph = get(l, "icon")
        .filter(|i| !i.is_empty())
        .map_or_else(|| label.chars().take(1).flat_map(char::to_uppercase).collect(), str::to_string);
    let initials = glyph.len() == 2 && glyph.chars().all(|c| c.is_ascii_uppercase());
    w.open("i", if initials { "sdi av" } else { "sdi" }, &[("aria-hidden", "true")]);
    w.text(&glyph);
    w.close("i");
}

fn inner(w: &mut W<'_>, l: &Value, child: bool) {
    if !child {
        icon(w, l);
    }
    w.el("span", "sdl", get(l, "label").unwrap_or_default());
    badge(w, l);
}

pub(super) fn badge(w: &mut W<'_>, l: &Value) {
    let Some(b) = l.get("badge").filter(|b| b.is_object()) else {
        return;
    };
    let count = b.get("count").and_then(Value::as_u64).unwrap_or_default();
    let tone = get(b, "tone").unwrap_or_default();
    let bad = tone == "bad";
    let cls = if tone.is_empty() {
        "tag".to_owned()
    } else {
        format!("tag {tone}")
    };
    let style = crate::site::write::tone_style("--tc", tone, None);
    let at: Vec<(&str, &str)> = style.iter().map(|s| ("style", s.as_str())).collect();
    w.open("span", &cls, &at);
    w.open("span", "", &[("aria-hidden", "true")]);
    w.text(&if count > 99 { "99+".into() } else { count.to_string() });
    w.close("span");
    let said = if bad { "need attention" } else { "new" };
    w.el("span", "b-sr", &format!("{count} {said}"));
    w.close("span");
}

fn muted_link(w: &mut W<'_>, l: &Value, m: &Value, cls: &str, child: bool) {
    let label = get(l, "label").unwrap_or_default();
    let name = w.locale.word("unavailable").replace("{label}", label);
    let go = w.tap(m.get("tap"), None);
    let mut at = vec![("title", label), ("aria-label", name.as_str())];
    let tag = go_tag(&go, &mut at);
    w.open(tag, &format!("{cls} muted"), &at);
    inner(w, l, child);
    w.close(tag);
}

fn side_link(w: &mut W<'_>, l: &Value, cls: &str, child: bool) {
    if let Some(m) = l.get("muted").filter(|m| m.is_object()) {
        muted_link(w, l, m, cls, child);
        return;
    }
    let href = link(l, "href");
    let tag = if href.is_some() { "a" } else { "span" };
    let mut at: Vec<(&str, &str)> = href.map(|h| ("href", h)).into_iter().collect();
    at.push(("title", get(l, "label").unwrap_or_default()));
    if on(l, "current") {
        at.push(("aria-current", "page"));
    }
    w.open(tag, cls, &at);
    inner(w, l, child);
    w.close(tag);
}

fn item(w: &mut W<'_>, l: &Value) {
    let kids = l.get("children").is_some_and(Value::is_array);
    w.open("li", "", &[]);
    if kids {
        let kids = list(l, "children");
        let current = kids.iter().any(|k| on(k, "current"));
        let open: &[(&str, &str)] = if on(l, "open") || current { &[("open", "")] } else { &[] };
        w.open("details", "", open);
        w.open("summary", if current { "sdk in" } else { "sdk" }, &[("title", get(l, "label").unwrap_or_default())]);
        inner(w, l, false);
        w.open("i", "sdc", &[("aria-hidden", "true")]);
        w.text("▸");
        w.close("i");
        w.close("summary");
        w.open("ul", "sdsub", &[]);
        for k in kids {
            w.open("li", "", &[]);
            side_link(w, k, "sdk", true);
            w.close("li");
        }
        w.close("ul");
        w.close("details");
    } else {
        side_link(w, l, "sdk", false);
    }
    w.close("li");
}

fn opener(w: &mut W<'_>, l: &Value, to: &str, id: &str, here: bool) {
    let name = get(l, "label").unwrap_or("More");
    let at = [("href", to), ("aria-label", name), ("title", name), ("aria-controls", id), ("aria-haspopup", "dialog")];
    w.open("a", if here { "sdk sdm in" } else { "sdk sdm" }, &at);
    if l.is_null() {
        w.open("i", "sdi", &[("aria-hidden", "true")]);
        w.text("•••");
        w.close("i");
        w.el("span", "sdl", "More");
    } else {
        inner(w, l, false);
    }
    w.close("a");
}

fn tab_bar(w: &mut W<'_>, b: &Value, id: &str) {
    let all: Vec<&Value> = list(b, "groups").iter().filter(|g| !on(g, "wide")).flat_map(|g| list(g, "links")).chain(list(b, "footer")).collect();
    let tabs: Vec<&Value> = all.iter().copied().take(if all.len() <= 5 { 5 } else { 4 }).collect();
    let rest = all.get(tabs.len()..).unwrap_or_default();
    let current = |l: &Value| on(l, "current") || list(l, "children").iter().any(|k| on(k, "current"));
    let to = format!("#{id}");
    w.open("ul", "sdtb", &[]);
    for l in &tabs {
        w.open("li", "", &[]);
        if l.get("children").is_some_and(Value::is_array) || !list(l, "menu").is_empty() {
            opener(w, l, &to, id, list(l, "children").iter().any(|k| on(k, "current")));
        } else {
            side_link(w, l, "sdk", false);
        }
        w.close("li");
    }
    if !rest.is_empty() {
        w.open("li", "", &[]);
        opener(w, &Value::Null, &to, id, rest.iter().any(|l| current(l)));
        w.close("li");
    }
    w.close("ul");
}

fn foot_menu(w: &mut W<'_>, b: &Value, l: &Value, fi: usize, acts: &[Value]) {
    let label = get(l, "label").unwrap_or_default();
    let name = format!("foot-{fi}");
    let t = crate::site::menu::Trigger {
        name: &name,
        label,
        cls: "sdk",
        title: Some(label),
    };
    let on = crate::site::menu::On {
        block: b.get("id"),
        said: None,
        bare: false,
    };
    crate::site::menu::menu_with(w, &t, acts, &on, |w| inner(w, l, false));
}

fn panel(b: &Value) -> String {
    format!("sd-{}", b.get("id").filter(|v| !v.is_null()).map_or_else(|| "side".into(), |v| shown(Some(v))))
}

pub(super) fn opener_of(w: &mut W<'_>, blocks: &[Value]) {
    let Some(b) = blocks.iter().find(|b| drawer(b)) else {
        return;
    };
    let id = panel(b);
    let name = get(b, "label").unwrap_or("Menu");
    let at = [("type", "button"), ("popovertarget", id.as_str()), ("aria-label", name), ("aria-haspopup", "dialog")];
    w.open("button", "sdo", &at);
    w.text("\u{2630}");
    w.close("button");
}

pub(super) fn drawer(b: &Value) -> bool {
    ["nav", "sidebar"].contains(&get(b, "type").unwrap_or_default()) && get(b, "variant") != Some("bar") && get(b, "phone") == Some("drawer")
}

fn footer(w: &mut W<'_>, b: &Value) {
    let items = list(b, "footer");
    if items.is_empty() {
        return;
    }
    w.open("div", "sdf", &[]);
    w.open("ul", "", &[]);
    for (fi, l) in items.iter().enumerate() {
        w.open("li", "", &[]);
        let acts = list(l, "menu");
        if acts.is_empty() {
            side_link(w, l, "sdk", false);
        } else {
            foot_menu(w, b, l, fi, acts);
        }
        w.close("li");
    }
    w.close("ul");
    w.close("div");
}

pub(super) fn draw(w: &mut W<'_>, b: &Value) {
    let id = panel(b);
    let groups = list(b, "groups");
    let phone = drawer(b);
    let mut at = vec![("data-side", if on(b, "pinned") { "pinned" } else { "rail" })];
    let labelled = get(b, "phone").filter(|p| *p == "labelled");
    at.extend(if phone { Some("drawer") } else { labelled }.map(|p| ("data-phone", p)));
    w.open_block("div", "sd", b, &at);
    if !phone {
        tab_bar(w, b, &id);
    }
    let mut at = vec![("id", id.as_str())];
    at.extend(phone.then_some(("popover", "")));
    w.open("div", "sdp", &at);
    w.open("div", "sdh", &[]);
    if let Some(brand) = b.get("brand").filter(|l| l.is_object()) {
        side_link(w, brand, "sdk sdb", false);
    }
    w.open("button", "sdpin", &[("type", "button"), ("aria-label", w.locale.word("pinSide"))]);
    w.el("span", "", w.locale.word("pin"));
    w.el("span", "", w.locale.word("unpin"));
    w.close("button");
    w.close("div");
    w.open("div", "sdg", &[]);
    if groups.iter().all(|g| list(g, "links").is_empty()) {
        w.el("p", "empty", get(b, "empty").unwrap_or("No pages yet"));
    }
    for (gi, g) in groups.iter().enumerate().filter(|(_, g)| !list(g, "links").is_empty()) {
        let t = format!("{id}-t{gi}");
        let title = get(g, "title").filter(|t| !t.is_empty());
        let mut at: Vec<_> = title.map(|_| ("aria-labelledby", t.as_str())).into_iter().collect();
        at.extend(on(g, "wide").then_some(("data-wide", "")));
        w.open("section", "sdgr", &at);
        if let Some(title) = title {
            w.open("h3", "sdgt", &[("id", &t)]);
            w.text(title);
            w.close("h3");
        }
        w.open("ul", "", &[]);
        for l in list(g, "links") {
            item(w, l);
        }
        w.close("ul");
        w.close("section");
    }
    w.close("div");
    footer(w, b);
    w.close("div");
    w.close("div");
}
