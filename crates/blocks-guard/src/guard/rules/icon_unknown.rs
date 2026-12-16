use crate::guard::cx::{list, text, Cx, Fields};
use crate::guard::{Rule, Seen, Severity};
use blocks_core::theme::{icon, names_icon, ICONS};

pub(super) const RULE: Rule = Rule {
    id: "lint/icon-unknown",
    severity: Severity::Warn,
    since: 15,
    what: "a nav link's or choice option's `icon` written as a name the built-in line icons lack, drawn as its text instead",
    fix: "Write a built-in icon name, as the finding lists, or a one-character glyph.",
};

pub(super) fn check(cx: &Cx, out: &mut Vec<Seen>) {
    for b in cx
        .blocks
        .iter()
        .filter(|b| matches!(b.kind, "nav" | "sidebar" | "choice"))
    {
        let links: Vec<&Fields> = list(b.o, "groups").flat_map(|g| list(g, "links")).collect();
        let kids = links.iter().flat_map(|l| list(l, "children"));
        let brand = b.o.get("brand").and_then(|v| v.as_object());
        let all: Vec<&Fields> = brand
            .into_iter()
            .chain(links.iter().copied())
            .chain(kids)
            .chain(list(b.o, "footer"))
            .chain(list(b.o, "options"))
            .collect();
        for name in all.iter().filter_map(|l| text(l, "icon")) {
            if names_icon(name) && icon(name).is_none() {
                let known = ICONS.iter().map(|i| i.name).collect::<Vec<_>>().join(", ");
                out.push(RULE.saw(&b.at, format!("icon `{name}`: the built-in icons are {known}")));
            }
        }
    }
}
