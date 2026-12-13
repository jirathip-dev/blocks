use crate::guard::{Rule, Severity};

pub(super) const RULE: Rule = Rule {
    id: "render/sticky-budget",
    severity: Severity::Error,
    since: 19,
    what: "a sticky or fixed top header bar exceeds 18% of the narrow mobile viewport height",
    fix: "Keep mobile sticky top chrome to one compact row (<= 18% of viewport height) and move secondary filters or tabs into scrolling content; see skill/blocks/rules/quality.md and skill/blocks/rules/compose.md.",
};
