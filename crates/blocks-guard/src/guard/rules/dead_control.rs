use serde_json::Value;

use crate::guard::cx::{acts, list, text, Cx, Fields};
use crate::guard::{Rule, Seen, Severity};

pub(super) const RULE: Rule = Rule {
    id: "lint/dead-control",
    severity: Severity::Error,
    since: 7,
    what: "a button, a tappable or chevron row, a link or an act whose action is missing, blank or not one of the host's `handlers`",
    fix: "Send an action the host lists in `.blocks/guard.json`'s `handlers`, or give the `tap` somewhere to go; else draw it as text.",
};

const GOES: [&str; 8] = ["action", "open", "sheet", "url", "thread", "focus", "copy", "set"];

fn filled(v: Option<&Value>) -> bool {
    match v {
        None | Some(Value::Null) => false,
        Some(Value::String(s)) => !s.trim().is_empty(),
        Some(Value::Array(a)) => !a.is_empty(),
        Some(_) => true,
    }
}

fn declared(a: &str, handlers: &[String]) -> bool {
    handlers.iter().any(|h| match h.strip_suffix('*') {
        Some(p) => a.starts_with(p),
        None => a == h,
    })
}

fn dead(o: &Fields, handlers: Option<&[String]>) -> Option<String> {
    let tap = o.get("tap").and_then(Value::as_object);
    let named: Vec<&str> = text(o, "action")
        .into_iter()
        .chain(tap.and_then(|t| text(t, "action")))
        .collect();
    if named.iter().any(|a| a.trim().is_empty()) {
        return Some("a blank action".into());
    }
    if let Some(a) = named.iter().find(|a| handlers.is_some_and(|h| !declared(a, h))) {
        return Some(format!("`{a}`, which `handlers` does not list"));
    }
    let goes = !named.is_empty() || tap.is_some_and(|t| GOES.iter().any(|k| filled(t.get(*k))));
    (!goes && !filled(o.get("menu"))).then(|| "no action".into())
}

pub(super) fn check(cx: &Cx, out: &mut Vec<Seen>) {
    let own = cx.blocks.iter().filter(|b| cx.catalog.is_none() || b.depth == 0);
    for b in own {
        let chevron = text(b.o, "accessory") == Some("chevron");
        if b.kind == "button" || chevron || b.o.contains_key("tap") {
            out.extend(dead(b.o, cx.handlers).map(|d| RULE.saw(&b.at, d)));
        }
        for a in acts(b.o) {
            let label = text(a, "label").unwrap_or_default();
            out.extend(dead(a, cx.handlers).map(|d| RULE.saw(&b.at, format!("`{label}`: {d}"))));
        }
        let nav = ["nav", "sidebar"].contains(&b.kind).then_some(b.o);
        let items: Vec<&Fields> = nav
            .into_iter()
            .flat_map(|o| list(o, "groups"))
            .flat_map(|g| list(g, "links"))
            .collect();
        let links = nav
            .into_iter()
            .flat_map(|o| {
                list(o, "footer")
                    .filter(|f| !filled(f.get("menu")))
                    .chain(o.get("brand").and_then(Value::as_object))
            })
            .chain(items.iter().flat_map(|i| list(i, "children")))
            .chain(items.iter().copied().filter(|i| !i.contains_key("children")));
        for l in links.filter(|l| !filled(l.get("href"))) {
            let label = text(l, "label").unwrap_or_default();
            out.push(RULE.saw(&b.at, format!("link `{label}`: a blank href")));
        }
    }
}
