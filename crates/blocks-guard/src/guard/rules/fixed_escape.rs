use crate::guard::{Rule, Severity};

pub(super) const RULE: Rule = Rule {
    id: "render/fixed-escape",
    severity: Severity::Error,
    since: 19,
    what: "a fixed-position overlay escapes its non-overlay container and covers unrelated flow content",
    fix: "Render modals, sheets, drawers and toasts at the top overlay slot rather than inside static sections or cards, or replace previewed overlays with inline cards; see skill/blocks/rules/anti-patterns.md.",
};
