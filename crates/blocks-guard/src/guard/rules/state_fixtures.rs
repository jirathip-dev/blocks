use crate::guard::{Rule, Severity};

pub(super) const RULE: Rule = Rule {
    id: "guard/state-fixtures",
    severity: Severity::Error,
    since: 18,
    what: "a screen fixture is missing one or more required state fixtures (`empty`, `loading`, `error`, `long`)",
    fix: "Add the missing `<screen>-<state>.json` state fixtures, or waive purely static screens in `.blocks/baseline/<screen>.json` with a non-empty `reason`.",
};
