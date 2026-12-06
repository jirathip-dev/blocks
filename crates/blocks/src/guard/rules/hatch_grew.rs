use crate::guard::{Rule, Severity};

pub(super) const RULE: Rule = Rule {
    id: "guard/hatch-grew",
    severity: Severity::Error,
    since: 12,
    what: "an escape hatch new since base with no reason in the baseline",
    fix: "Draw it with core kinds, or run `blocks check --tighten` and give its `hatches` entry in the baseline a `reason`.",
};
