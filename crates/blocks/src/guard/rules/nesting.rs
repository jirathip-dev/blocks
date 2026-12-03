use crate::built::LISTS;
use crate::guard::cx::{Cx, Node};
use crate::guard::{Rule, Seen, Severity};

pub(super) const RULE: Rule = Rule {
    id: "lint/nesting",
    severity: Severity::Error,
    since: 8,
    what: "a card or section inside a card or section, or a wrapper with no effect: a card or section below the root with one child and no field but its `type`, `id` and `blocks`",
    fix: "Keep the screen to screen, section, row: lift the inner card or section to the screen's level, and put the wrapper's one child in its place.",
};

const BOXES: [&str; 2] = ["card", "section"];

pub(super) fn check(cx: &Cx, out: &mut Vec<Seen>) {
    for b in cx.blocks.iter().filter(|b| BOXES.contains(&b.kind)) {
        if let Some(up) = boxed_by(cx, b) {
            out.push(RULE.saw(&b.at, format!("{} inside {}", b.kind, up.kind)));
        } else if no_effect(b) {
            out.push(RULE.saw(&b.at, "wrapper with no effect"));
        }
    }
}

fn boxed_by<'b, 'a>(cx: &'b Cx<'a>, b: &Node) -> Option<&'b Node<'a>> {
    std::iter::successors(cx.parent(b), |p| cx.parent(p)).find(|p| BOXES.contains(&p.kind))
}

fn no_effect(b: &Node) -> bool {
    let own = |k: &String| !["type", "id"].contains(&k.as_str()) && !LISTS.contains(&k.as_str());
    b.depth > 0 && b.kids.len() == 1 && !b.o.keys().any(own)
}
