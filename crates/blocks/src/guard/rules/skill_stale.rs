use crate::guard::{Rule, Severity};

pub(super) const RULE: Rule = Rule {
    id: "skill/stale",
    severity: Severity::Error,
    since: 17,
    what: "skill docs are missing a registered kind, field, theme axis, or rule index entry",
    fix: "Document the missing kind, field, or theme axis in docs/guard/rules/components.md (or index the rule in SKILL.md) and rerun `just gen`.",
};
