use crate::guard::{Rule, Severity};

pub(super) const RULE: Rule = Rule {
    id: "contract/lost-confirm",
    severity: Severity::Error,
    since: 19,
    what: "an action that required confirmation in the pre-refactor inventory lost its confirmation flow",
    fix: "Restore `confirm` on the refactored action so destructive or confirmed operations still ask before running.",
};
