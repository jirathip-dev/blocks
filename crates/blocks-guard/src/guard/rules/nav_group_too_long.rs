use crate::guard::cx::{list, text, Cx};
use crate::guard::{Rule, Seen, Severity};

pub(super) const RULE: Rule = Rule {
    id: "nav/group-too-long",
    severity: Severity::Error,
    since: 16,
    what: "a nav group with more than 12 direct links",
    fix: "Move large dynamic collections (e.g. repos, projects, tenants) into a `PickerField` or a dedicated index screen instead of dumping them into the sidebar or phone More sheet.",
};

const MAX_LINKS: usize = 12;

pub(super) fn check(cx: &Cx, out: &mut Vec<Seen>) {
    for b in cx.blocks.iter().filter(|b| matches!(b.kind, "nav" | "sidebar")) {
        for g in list(b.o, "groups") {
            let n = list(g, "links").count();
            if n > MAX_LINKS {
                let detail = text(g, "title")
                    .filter(|t| !t.trim().is_empty())
                    .map_or_else(|| format!("{n} links"), |t| format!("group `{t}` has {n} links"));
                out.push(RULE.saw(&b.at, detail));
            }
        }
    }
}
