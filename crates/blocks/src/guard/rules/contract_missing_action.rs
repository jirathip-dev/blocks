use crate::guard::{Rule, Severity};

pub(super) const RULE: Rule = Rule {
    id: "contract/missing-action",
    severity: Severity::Error,
    since: 19,
    what: "an action, button, menu item or link from the pre-refactor inventory is missing",
    fix: "Restore the missing action (directly or inside a toolbar overflow menu, split button menu, tab or modal) or pass `--waivers <file>` (default `<repo>/.blocks/contract-waivers.json`) with a non-empty `reason`.",
};
