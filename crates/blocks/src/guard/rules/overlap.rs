use crate::guard::{Rule, Severity};

pub(super) const RULE: Rule = Rule {
    id: "render/overlap",
    severity: Severity::Error,
    since: 2,
    what: "two sibling blocks cover each other, or a backdrop item and its holder's words or buttons",
    fix: "Remove the app rule that positions the block; let the layout place it. For a backdrop item, move its `at` or `compact` clear of the words.",
};
