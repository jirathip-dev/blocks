use crate::guard::{Rule, Severity};

pub(super) const RULE: Rule = Rule {
    id: "contract/missing-data",
    severity: Severity::Error,
    since: 19,
    what: "a table column, stat, summary or displayed data field from the pre-refactor inventory is missing",
    fix: "Restore the missing data item (in a table, stat, DescriptionList, collapsible section, hover card, tab or modal) or pass `--waivers <file>` (default `<repo>/.blocks/contract-waivers.json`) with a non-empty `reason`.",
};
