use serde_json::Value;

use crate::guard::cx::{list, text, Cx};
use crate::guard::{Rule, Seen, Severity};

pub(super) const RULE: Rule = Rule {
    id: "lint/menu-nested",
    severity: Severity::Error,
    since: 9,
    what: "a menu entry with a menu of its own",
    fix: "List its entries in the one menu, or open a sheet with `tap.sheet`.",
};

pub(super) fn check(cx: &Cx, out: &mut Vec<Seen>) {
    for b in &cx.blocks {
        let owners = ["actions", "swipe", "footer"].into_iter().flat_map(|k| list(b.o, k));
        let owners = owners.chain(b.o.get("button").and_then(Value::as_object));
        let entries = list(b.o, "menu").chain(owners.flat_map(|a| list(a, "menu")));
        for e in entries.filter(|e| list(e, "menu").next().is_some()) {
            out.push(RULE.saw(&b.at, text(e, "label").unwrap_or_default()));
        }
    }
}
