use serde_json::Value;

use crate::built::LISTS;
use crate::guard::cx::{text, Cx, Node};
use crate::guard::{Rule, Seen, Severity};

pub(super) const RULE: Rule = Rule {
    id: "lint/nesting",
    severity: Severity::Error,
    since: 8,
    what: "a section inside a card or section, or a card inside a non-inset section (except a lane of a `columns` or `move` section, a card row of such a lane's list, or a direct card inside a `frame: \"inset\"` section or a `carousel`), or a wrapper with no effect: a card or section below the root with one child and no field but its `type`, `id` and `blocks`; a `frame: \"window\"` or `\"phone\"` section holds its blocks as a screen of their own",
    fix: "Keep the screen to screen, section, row: lift the inner card or section to the screen's level, opt into `section.frame = \"inset\"`, or put the wrapper's one child in its place.",
};

const BOXES: [&str; 2] = ["card", "section"];

pub(super) fn check(cx: &Cx, out: &mut Vec<Seen>) {
    for b in cx.blocks.iter().filter(|b| BOXES.contains(&b.kind)) {
        if let Some(up) = boxed_by(cx, b).filter(|up| !(laid_out(cx, b) || b.kind == "card" && up.kind == "card")) {
            out.push(RULE.saw(&b.at, format!("{} inside {}", b.kind, up.kind)));
        } else if no_effect(b) {
            out.push(RULE.saw(&b.at, "wrapper with no effect"));
        }
    }
}

fn boxed_by<'b, 'a>(cx: &'b Cx<'a>, b: &Node) -> Option<&'b Node<'a>> {
    std::iter::successors(cx.parent(b), |p| cx.parent(p))
        .take_while(|p| !p.device())
        .find(|p| BOXES.contains(&p.kind))
}

fn lane(cx: &Cx, b: &Node) -> bool {
    let lays_out = |p: &Node| p.o.get("columns") == Some(&Value::Bool(true)) || p.o.contains_key("move");
    b.kind == "section" && cx.parent(b).is_some_and(|p| p.kind == "section" && lays_out(p))
}

fn inset(cx: &Cx, b: &Node) -> bool {
    cx.parent(b)
        .is_some_and(|p| p.kind == "section" && text(p.o, "frame") == Some("inset"))
}

fn laid_out(cx: &Cx, b: &Node) -> bool {
    if b.kind != "card" {
        return lane(cx, b);
    }
    if inset(cx, b) || cx.parent(b).is_some_and(|p| p.kind == "carousel") {
        return true;
    }
    let list = cx.parent(b).filter(|l| l.kind == "list");
    list.and_then(|l| cx.parent(l)).is_some_and(|s| lane(cx, s))
}

fn no_effect(b: &Node) -> bool {
    let own = |k: &String| !["type", "id"].contains(&k.as_str()) && !LISTS.contains(&k.as_str());
    b.depth > 0 && b.kids.len() == 1 && !b.o.keys().any(own)
}
