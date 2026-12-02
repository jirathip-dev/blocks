use crate::guard::{Rule, Severity};

pub(super) const RULE: Rule = Rule {
    id: "theme/unpinned",
    severity: Severity::Warn,
    since: 6,
    what: "no theme pinned: the screens are drawn in Blocks' default look",
    fix: "Pin the app's theme (docs/theme.md), or set `\"theme\": \"default\"` to keep Blocks' default.",
};
