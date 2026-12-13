use crate::guard::cx::{list, text, Cx, Node};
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
    b.kind == "choice"
        && text(b.o, "name").is_some_and(|n| !n.trim().is_empty())
        && list(b.o, "options").all(|o| o.get("src").is_none_or(serde_json::Value::is_null))
}

pub(super) fn check(cx: &Cx, out: &mut Vec<Seen>) {
    for b in cx.blocks.iter().filter(|b| is_chips(b)) {
        let n = list(b.o, "options").count();
        if n > MAX_OPTIONS {
            out.push(RULE.saw(&b.at, format!("{n} options")));
        }
    }
}
