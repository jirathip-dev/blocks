use crate::guard::{Rule, Severity};

pub(super) const RULE: Rule = Rule {
    id: "render/sibling-alignment",
    severity: Severity::Error,
    since: 19,
    what: "peer sections or cards in a vertical stack do not share aligned left and right edges",
    fix: "Remove custom per-block horizontal margins or widths so sibling sections and cards share the container's inset gutters; see skill/blocks/rules/quality.md and skill/blocks/rules/anti-patterns.md.",
};
