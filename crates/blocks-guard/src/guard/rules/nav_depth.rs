use crate::guard::cx::Cx;
use crate::guard::{Rule, Seen, Severity};
pub(super) const RULE: Rule = Rule {
    id: "lint/nav-depth",
    severity: Severity::Error,
    since: 8,
    what: "a 3rd navigation level: a `nav` or `sidebar` in the panel beside another, itself beside a third",
    fix:
        "Keep 2 navigation levels: drop the middle bar, or open the inner part as a screen of its own with `tap.open`.",
};

const NAV: [&str; 2] = ["nav", "sidebar"];

pub(super) fn check(cx: &Cx, out: &mut Vec<Seen>) {
    for b in cx.blocks.iter().filter(|b| NAV.contains(&b.kind)) {
        let mut chain = vec![b.kind];
        let mut up = cx.parent(b).and_then(|p| cx.parent(p));
        while let Some(a) = up {
            chain.extend(cx.kids(a).map(|k| k.kind).find(|k| NAV.contains(k)));
            up = cx.parent(a);
        }
        if chain.len() > 2 {
            chain.reverse();
            out.push(RULE.saw(&b.at, chain.join(" > ")));
        }
    }
}
