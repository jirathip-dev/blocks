use crate::guard::cx::{list, text, Cx, Fields};
use crate::guard::{Rule, Seen, Severity};

pub(super) const RULE: Rule = Rule {
    id: "nav/missing-icon",
    severity: Severity::Error,
    since: 16,
    what: "a sidebar nav link with no icon or image",
    fix: "Supply a built-in Blocks icon name (e.g. inbox, list, folder, chat, gear, home) so desktop icon rails and phone bottom tabs don't fall back to single-letter initials.",
};

fn has_icon(o: &Fields) -> bool {
    let filled = |k: &str| text(o, k).is_some_and(|s| !s.trim().is_empty());
    filled("icon") || filled("image")
}

pub(super) fn check(cx: &Cx, out: &mut Vec<Seen>) {
    for b in cx
        .blocks
        .iter()
        .filter(|b| b.kind == "sidebar" || (b.kind == "nav" && !matches!(text(b.o, "variant"), Some("bar" | "trail"))))
    {
        let brand = b.o.get("brand").and_then(serde_json::Value::as_object);
        let links = list(b.o, "groups").flat_map(|g| list(g, "links"));
        let footer = list(b.o, "footer");
        for l in brand.into_iter().chain(links).chain(footer) {
            if !has_icon(l) {
                let name = text(l, "label")
                    .filter(|s| !s.trim().is_empty())
                    .map_or_else(|| "link with no icon".into(), |s| format!("`{s}`"));
                out.push(RULE.saw(&b.at, name));
            }
        }
    }
}
