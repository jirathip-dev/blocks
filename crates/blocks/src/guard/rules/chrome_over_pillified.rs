use crate::guard::cx::{list, Cx, Node};
use crate::guard::{Rule, Seen, Severity};

pub(super) const RULE: Rule = Rule {
    id: "chrome/over-pillified",
    severity: Severity::Error,
    since: 18,
    what: "more than 3 badges or pills on a single row or card, or more than 6 in one header or section",
    fix: "Keep at most 3 badges or pills on a row or card and at most 6 in a header or section; promote extra status pills to plain metadata or a table column.",
};

const MAX_ITEM: usize = 3;
const MAX_GROUP: usize = 6;

pub(super) fn check(cx: &Cx, out: &mut Vec<Seen>) {
    for b in &cx.blocks {
        match b.kind {
            "row" | "card" => {
                let n = own_pills(b);
                if n > MAX_ITEM {
                    out.push(RULE.saw(&b.at, format!("{n} badges/pills on {}", b.kind)));
                }
            }
            "section" => {
                let n = section_pills(cx, b);
                if n > MAX_GROUP {
                    out.push(RULE.saw(&b.at, format!("{n} badges/pills in section")));
                }
            }
            "screen" | "modal" | "sheet" => {
                let n = header_pills(cx, b);
                if n > MAX_GROUP {
                    out.push(RULE.saw(&b.at, format!("{n} badges/pills in header")));
                }
            }
            _ => {}
        }
    }
}

fn has_field(b: &Node, key: &str) -> usize {
    usize::from(b.o.get(key).is_some_and(|v| !v.is_null()))
}

fn own_pills(b: &Node) -> usize {
    match b.kind {
        "row" | "card" => has_field(b, "badge") + list(b.o, "badges").count(),
        "tokens" => {
            b.o.get("items")
                .and_then(serde_json::Value::as_array)
                .map_or(0, Vec::len)
        }
        "composer" => list(b.o, "chips").count(),
        _ => 0,
    }
}

fn section_pills(cx: &Cx, section: &Node) -> usize {
    let mut total = 0;
    let mut stack: Vec<&Node> = cx.kids(section).collect();
    while let Some(node) = stack.pop() {
        if node.kind == "section" {
            continue;
        }
        total += own_pills(node);
        stack.extend(cx.kids(node));
    }
    total
}

fn header_pills(cx: &Cx, screen: &Node) -> usize {
    let chrome = has_field(screen, "badge")
        + has_field(screen, "status")
        + has_field(screen, "mark")
        + has_field(screen, "pill")
        + has_field(screen, "call");
    let direct: usize = cx
        .kids(screen)
        .filter(|k| matches!(k.kind, "row" | "card" | "tokens" | "composer"))
        .map(own_pills)
        .sum();
    chrome + direct
}
