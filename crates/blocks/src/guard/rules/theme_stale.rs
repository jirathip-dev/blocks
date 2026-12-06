use crate::guard::{Rule, Severity};

pub(super) const RULE: Rule = Rule {
    id: "theme/stale",
    severity: Severity::Error,
    since: 6,
    what: "a generated theme file is not what the pinned theme writes",
    fix: "Run `blocks theme write` and commit the result; never edit the file.",
};
