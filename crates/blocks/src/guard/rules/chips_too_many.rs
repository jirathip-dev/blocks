use crate::guard::cx::{list, text, Cx, Fields, Node};
use crate::guard::{Rule, Seen, Severity};

pub(super) const RULE: Rule = Rule {
    id: "chips/too-many",
    severity: Severity::Error,
    since: 16,
    what: "a chips block with more than 10 options",
    fix: "Use a `PickerField` (searchable picker) instead of a multi-row chip wall.",
};

const MAX_OPTIONS: usize = 10;

fn is_chips(b: &Node) -> bool {
    if b.kind == "chips" {
        return true;
    }
    let set = |o: &Fields, k: &str| o.get(k).is_some_and(|v| !v.is_null());
    b.kind == "choice"
        && text(b.o, "name").is_some_and(|n| !n.trim().is_empty())
        && text(b.o, "style").is_none()
        && text(b.o, "layout").is_none()
        && list(b.o, "options").all(|o| !["src", "icon", "subtitle", "badge"].iter().any(|k| set(o, k)))
}

pub(super) fn check(cx: &Cx, out: &mut Vec<Seen>) {
    for b in cx.blocks.iter().filter(|b| is_chips(b)) {
        let n = list(b.o, "options").count();
        if n > MAX_OPTIONS {
            out.push(RULE.saw(&b.at, format!("{n} options")));
        }
    }
}
