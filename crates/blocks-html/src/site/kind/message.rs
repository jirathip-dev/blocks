use serde_json::{Map, Value};

use serde::Deserialize;

use super::kids;
use blocks_core::{slot, Message};
use crate::site::menu::{menu, On};
use crate::site::write::{get, go_tag, link, list, on, W};

fn word(role: &str) -> &str {
    if ["owner", "system"].contains(&role) {
        role
    } else {
        "agent"
    }
}

fn file(w: &mut W<'_>, b: &Value, f: &Value) {
    let name = get(f, "name").unwrap_or_default();
    let src = link(f, "src");
    let go = w.tap(f.get("tap"), Some(b));
    let mut at = vec![("title", name), ("aria-label", name)];
    let tag = go_tag(&go, &mut at);
    w.open(tag, if src.is_some() { "" } else { "mff" }, &at);
    if let Some(src) = src {
        w.open("img", "", &[("src", src), ("alt", name), ("loading", "lazy")]);
    } else {
        let (x, rest) = name
            .rsplit_once('.')
            .filter(|(r, _)| !r.is_empty())
            .map_or(("", name), |(r, x)| (x, r));
        w.el("span", "mfx", x);
        w.el("span", "mfn", rest);
    }
    w.close(tag);
}

pub(super) fn draw(w: &mut W<'_>, b: &Value) {
    said(w, b, false, true);
}

fn hue(b: &Value) -> String {
    let name = get(b, "name").unwrap_or_default();
    let k = Message::deserialize(b).map_or_else(|_| slot(name), |m| m.hue());
    format!("--who:var(--cat-{k})")
}

fn count(n: u64) -> String {
    match n {
        0..=999 => n.to_string(),
        1000..=9999 => match (n / 1000, n % 1000 / 100) {
            (k, 0) => format!("{k}k"),
            (k, d) => format!("{k}.{d}k"),
        },
        _ => format!("{}k", n / 1000),
    }
}

fn reactions(w: &mut W<'_>, b: &Value) {
    let shown: Vec<_> = list(b, "reactions")
        .iter()
        .filter_map(|r| Some((get(r, "emoji")?, r.get("count").and_then(Value::as_u64)?, on(r, "mine"))))
        .filter(|(_, n, _)| *n > 0)
        .collect();
    if shown.is_empty() {
        return;
    }
    let react = get(b, "react");
    w.open("div", "rxr", &[("role", "group"), ("aria-label", "Reactions")]);
    for (emoji, n, mine) in shown {
        let cls = if mine { "rxc mine" } else { "rxc" };
        let said = [emoji.to_owned(), count(n)]
            .into_iter()
            .chain(mine.then(|| "you reacted".to_owned()))
            .collect::<Vec<_>>()
            .join(", ");
        let tag = if let Some(a) = react {
            let values = Map::from_iter([("emoji".to_owned(), Value::from(emoji)), ("on".to_owned(), Value::from(!mine))]);
            let f = w.post(b.get("id"), a, &values);
            let pressed = if mine { "true" } else { "false" };
            w.open("button", cls, &[("type", "submit"), ("form", &f), ("aria-label", &said), ("aria-pressed", pressed)]);
            "button"
        } else {
            w.open("span", cls, &[("role", "img"), ("aria-label", &said)]);
            "span"
        };
        w.open("span", "rxpill", &[]);
        if mine {
            w.open("span", "rxm", &[("aria-hidden", "true")]);
            w.text("✓");
            w.close("span");
        }
        w.el("span", "rxe", emoji);
        w.el("span", "rxn", &count(n));
        w.close("span");
        w.close(tag);
    }
    if react.is_some() {
        w.open("button", "rxc rxa", &[("type", "button"), ("aria-label", "Add reaction"), ("aria-haspopup", "dialog"), ("aria-expanded", "false")]);
        w.open("span", "rxpill", &[]);
        w.raw(SMILEY_PLUS);
        w.close("span");
        w.close("button");
    }
    w.close("div");
}

const SMILEY_PLUS: &str = r#"<svg viewBox="0 0 24 24" class="rxi" aria-hidden="true"><path d="M14.5 3.3A9 9 0 1 0 20.7 9.5"></path><path d="M8.5 14.5a4.5 4.5 0 0 0 7 0"></path><path d="M9 9.5h.01"></path><path d="M15 9.5h.01"></path><path d="M19 2v6"></path><path d="M16 5h6"></path></svg>"#;

fn acts(w: &mut W<'_>, b: &Value, cls: &str, name: &str) {
    let said = format!("More: {name}");
    let on = On {
        block: b.get("id"),
        said: Some(&said),
        bare: true,
    };
    menu(w, "menu", "⋯", list(b, "menu"), cls, &on);
}

fn lit(w: &W<'_>, b: &Value) -> bool {
    w.at.is_some() && get(b, "id") == w.at.as_deref()
}

fn divider(w: &mut W<'_>, b: &Value, name: &str) {
    let cls = if lit(w, b) { "msg dv lit" } else { "msg dv" };
    w.open_block("article", cls, b, &[]);
    w.open("span", "dvl", &[("aria-hidden", "true")]);
    w.close("span");
    if b.get("tap").is_some_and(Value::is_object) {
        let go = w.tap(b.get("tap"), b.get("id"));
        w.btn(&format!("{name} ›"), "dvt tap", &go, &[("aria-label", name)], None);
    } else {
        w.el("span", "dvt", name);
    }
    w.open("span", "dvl", &[("aria-hidden", "true")]);
    w.close("span");
    acts(w, b, "dvm", name);
    let blocks = list(b, "blocks");
    if !blocks.is_empty() {
        w.open("div", "mb", &[]);
        kids(w, blocks);
        w.close("div");
    }
    w.close("article");
}

fn face(w: &mut W<'_>, b: &Value, role: &str, who: bool, group: bool) {
    let name = get(b, "name").unwrap_or_default();
    let initial = name.trim().chars().next().map(String::from).unwrap_or_default();
    let mut moved: Vec<(&str, &str)> = get(b, "mood").map(|m| ("data-mood", m)).into_iter().collect();
    if on(b, "arriving") {
        moved.push(("data-arriving", "true"));
    }
    let arriving = moved.as_slice();
    if who {
        w.open("span", "gav", &[[("aria-hidden", "true")].as_slice(), arriving].concat());
        w.text(&initial);
        w.close("span");
    } else if role != "system" && role != "owner" && !group {
        if let Some(src) = link(b, "avatar") {
            w.open(
                "img",
                "mav b-message__avatar",
                &[[("src", src), ("alt", ""), ("aria-hidden", "true")].as_slice(), arriving].concat(),
            );
        } else {
            let face = super::face::picked(name);
            let at = [[("aria-hidden", "true"), ("data-face", face)].as_slice(), arriving].concat();
            w.open("span", "mav ini", &at);
            w.text(&initial);
            w.close("span");
        }
    }
}

fn head(w: &mut W<'_>, b: &Value, role: &str, name: &str, group: bool) {
    w.open("div", "mh", &[]);
    if get(b, "mood") == Some("needs-you") {
        w.open("span", "mn b-message__name", &[]);
        w.text(name);
        let asks = w.locale.word("asks");
        w.el("span", "b-sr", asks);
        w.close("span");
    } else {
        w.el("span", "mn b-message__name", name);
    }
    if !group {
        w.el("span", "mr", role);
    }
    if let Some(time) = get(b, "time").filter(|t| !t.is_empty()) {
        w.el("time", "mt", time);
    }
    w.close("div");
}

fn files(w: &mut W<'_>, b: &Value) {
    let files = list(b, "files");
    if files.is_empty() {
        return;
    }
    let image = |f: &&Value| link(f, "src").is_some();
    w.open("div", "mf b-message__files", &[]);
    if files.iter().any(|f| image(&f)) {
        w.open("div", "mfi", &[]);
        files.iter().filter(image).for_each(|f| file(w, b, f));
        w.close("div");
    }
    files.iter().filter(|f| !image(f)).for_each(|f| file(w, b, f));
    w.close("div");
}

fn activity_row(w: &mut W<'_>, name: &str, phrase: &str, swept: bool) {
    let live = [("role", "status"), ("aria-live", "polite"), ("aria-atomic", "true")];
    w.open("p", if swept { "mact msh" } else { "mact" }, &live);
    w.el("span", "b-sr", &format!("{name}: {phrase}"));
    w.open("span", "maw", &[]);
    w.open("span", "map", &[("title", phrase), ("aria-hidden", "true")]);
    w.text(phrase);
    w.close("span");
    if swept {
        w.open("span", "msw", &[("aria-hidden", "true"), ("data-p", phrase)]);
        w.close("span");
    }
    w.close("span");
    w.close("p");
}

pub(super) fn said(w: &mut W<'_>, b: &Value, cont: bool, end: bool) {
    let role = word(get(b, "role").unwrap_or_default());
    let name = get(b, "name").unwrap_or_default();
    let activity = b.get("activity").filter(|a| a.is_object());
    if role == "system" && activity.is_none() {
        return divider(w, b, name);
    }
    let group = get(b, "look") == Some("group");
    let owner = role == "owner" && !group;
    let shimmer = activity.is_some_and(|a| on(a, "shimmer"));
    let cls = [
        "msg",
        if cont { "cont" } else { "" },
        if lit(w, b) { "lit" } else { "" },
        if group { "grp" } else { "" },
        if group && end { "run-end" } else { "" },
        if shimmer { "shimmer" } else { "" },
    ]
    .into_iter()
    .filter(|c| !c.is_empty())
    .collect::<Vec<_>>()
    .join(" ");
    let who = (group && role == "agent").then(|| hue(b));
    let at: Vec<_> = who.iter().map(|s| ("style", s.as_str())).collect();
    w.open_block("article", &cls, b, &at);
    face(w, b, role, who.is_some(), group);
    if !(shimmer || role == "owner") {
        head(w, b, role, name, group);
    }
    w.open("div", "mb", &[]);
    message_blocks(w, list(b, "blocks"));
    if !owner {
        files(w, b);
    }
    if let Some((phrase, swept)) = activity.and_then(|a| {
        Some((
            get(a, "phrase")?,
            a.get("shimmer").and_then(Value::as_bool) != Some(false),
        ))
    }) {
        activity_row(w, name, phrase, swept);
    }
    w.close("div");
    if owner {
        files(w, b);
        if let Some(time) = get(b, "time").filter(|t| !t.is_empty() && !shimmer) {
            w.el("time", "mt", time);
        }
    }
    reactions(w, b);
    acts(w, b, "mmo", name);
    w.close("article");
}

fn message_blocks(w: &mut W<'_>, blocks: &[Value]) {
    for (start, end, grouped) in blocks_core::message_runs(blocks, blocks_core::is_settled_tool) {
        let Some(slice) = blocks.get(start..end) else {
            continue;
        };
        if !grouped {
            kids(w, slice);
            continue;
        }
        let names: Vec<&str> = slice.iter().filter_map(|t| get(t, "name")).collect();
        let (lead, meta) = blocks_core::auto_group_summary(&names, slice.len());
        let full = format!("{lead}{meta}");
        w.open("div", "tr-rail", &[]);
        super::section::trace_rail_details(
            w,
            &super::section::RailHead {
                open: false,
                full: &full,
                state: "done",
                glyph: "✓",
                lead: &lead,
                meta: &meta,
            },
            slice,
            false,
        );
        w.close("div");
    }
}
