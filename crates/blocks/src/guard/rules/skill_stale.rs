use crate::guard::{Rule, Severity};

pub(super) const RULE: Rule = Rule {
    id: "skill/stale",
    severity: Severity::Error,
    since: 17,
    what: "skill docs are missing a registered kind, field, or theme axis",
    fix: "Document the missing kind, field, or theme axis in docs/guard/rules/components.md and rerun `just gen`.",
};
