use crate::guard::{Rule, Severity};

pub(super) const RULE: Rule = Rule {
    id: "contract/missing-field",
    severity: Severity::Error,
    since: 19,
    what: "an input, select or filter field from the pre-refactor inventory is missing",
    fix: "Restore the missing field (in a form, FilterBar facet, table column facet, collapsible section or modal) or pass `--waivers <file>` (default `<repo>/.blocks/contract-waivers.json`) with a non-empty `reason`.",
};
