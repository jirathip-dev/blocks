use crate::guard::cx::Cx;
use crate::guard::{Rule, Seen, Severity};
use blocks_core::Block;

pub(super) const RULE: Rule = Rule {
    id: "lint/old-kind",
    severity: Severity::Warn,
    since: 14,
    what: "a block under a kind's older name, read and drawn until the version that retires it",
    fix: "Write the kind that took it, as the finding names.",
};

pub(super) fn check(cx: &Cx, out: &mut Vec<Seen>) {
    for b in &cx.blocks {
        let had = |f: Option<&str>| f.is_none_or(|f| b.o.contains_key(f));
        if let Some(o) = Block::OLD.iter().find(|o| o.was == b.kind && had(o.field)) {
            let (with, gone) = o.field.map_or((String::new(), o.was), |f| (format!(" with `{f}`"), f));
            let say = format!(
                "a `{}` block{with}: write {}; `{gone}` is gone in {}.0",
                o.was, o.write, o.gone
            );
            out.push(RULE.saw(&b.at, say));
        }
    }
}
