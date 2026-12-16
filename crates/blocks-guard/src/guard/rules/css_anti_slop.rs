use crate::guard::{Rule, Severity};

pub(super) const RULE: Rule = Rule {
    id: "css/anti-slop",
    severity: Severity::Error,
    since: 18,
    what: "CSS anti-slop patterns: side-tab accent stripes on rounded cards, raw `backdrop-filter: blur(...)` outside designated overlay/shell tokens, or muted gray text on tinted/colored surfaces",
    fix: "Drop card side-tab borders, use `var(--glass-blur)` for overlays, and use `var(--fg)` instead of muted gray on tinted or colored surfaces.",
};
