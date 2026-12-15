use serde_json::Value;

use crate::guard::cx::{list, text, Cx, Node};
use crate::guard::{Rule, Seen, Severity};

pub(super) const RULE: Rule = Rule {
    id: "card/nested",
    severity: Severity::Error,
    since: 18,
    what: "a card nested inside another card, or 3 or more stacked single-row cards inside a container (other than a `carousel`) where a hairlined list belongs",
    fix: "Flatten nested cards into rows or sections, replace stacked single-row cards with a hairlined `list`, or place cards directly inside an inset-framed `section` (`frame: \"inset\"`).",
};

const STACKED_MIN: usize = 3;

pub(super) fn check(cx: &Cx, out: &mut Vec<Seen>) {
    for b in &cx.blocks {
        if b.kind == "card" && inside_card(cx, b) {
            out.push(RULE.saw(&b.at, "card inside card"));
            continue;
        }
        if !matches!(b.kind, "card" | "carousel") && !in_board_lane(cx, b) && !is_inset_section(b) {
            let stacked = cx.kids(b).filter(|k| is_single_row_card(cx, k)).count();
            if stacked >= STACKED_MIN {
                out.push(RULE.saw(
                    &b.at,
                    format!("{stacked} stacked single-row cards; use a hairlined list"),
                ));
            }
        }
    }
}

fn inside_card(cx: &Cx, b: &Node) -> bool {
    std::iter::successors(cx.parent(b), |p| cx.parent(p)).any(|p| p.kind == "card")
}

fn is_inset_section(b: &Node) -> bool {
    b.kind == "section" && text(b.o, "frame") == Some("inset")
}

fn in_board_lane(cx: &Cx, b: &Node) -> bool {
    let is_lane = |s: &Node| {
        s.kind == "section"
            && cx.parent(s).is_some_and(|p| {
                p.kind == "section" && (p.o.contains_key("move") || p.o.get("columns") == Some(&Value::Bool(true)))
            })
    };
    is_lane(b) || (b.kind == "list" && cx.parent(b).is_some_and(is_lane))
}

fn is_single_row_card(cx: &Cx, b: &Node) -> bool {
    if b.kind != "card" {
        return false;
    }
    if b.o.get("fold").is_some_and(|v| !v.is_null())
        || b.o.get("kind").is_some_and(|v| !v.is_null())
        || list(b.o, "buttons").next().is_some()
    {
        return false;
    }
    b.kids.is_empty() || (b.kids.len() == 1 && cx.kids(b).all(|k| k.kind == "row"))
}
