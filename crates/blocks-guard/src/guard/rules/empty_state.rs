use crate::guard::cx::{text, Cx};
use crate::guard::{Rule, Seen, Severity};

pub(super) const RULE: Rule = Rule {
    id: "lint/empty-state",
    severity: Severity::Error,
    since: 1,
    what: "a list with no rows and no `empty` text, a section with no blocks or a message with no blocks, no files and no activity that is no system divider, and no visible text, prose, hero or card beside it",
    fix: "Add a `text` beside it, or give a list its `empty` text, that says what will appear here.",
};

const SAYS: [&str; 4] = ["text", "prose", "hero", "card"];

pub(super) fn check(cx: &Cx, out: &mut Vec<Seen>) {
    for b in &cx.blocks {
        let files =
            b.o.get("files")
                .and_then(|f| f.as_array())
                .is_some_and(|f| !f.is_empty());
        let said_itself = b.kind == "message"
            && (b.o.get("role").and_then(serde_json::Value::as_str) == Some("system")
                || b.o.get("activity").is_some_and(serde_json::Value::is_object));
        let says_empty = b.kind == "list"
            && (text(b.o, "empty").is_some_and(|t| !t.trim().is_empty())
                || b.o
                    .get("empty")
                    .and_then(serde_json::Value::as_object)
                    .and_then(|e| text(e, "title"))
                    .is_some_and(|t| !t.trim().is_empty()));
        let empty = !says_empty
            && matches!(b.kind, "list" | "section" | "message")
            && b.kids.is_empty()
            && !files
            && !said_itself;
        let said = || {
            let mut beside = cx.parent(b).into_iter().flat_map(|p| cx.kids(p));
            beside.any(|s| !s.hidden && SAYS.contains(&s.kind))
        };
        if empty && !b.hidden && !said() {
            out.push(RULE.saw(&b.at, format!("an empty {}", b.kind)));
        }
    }
}
