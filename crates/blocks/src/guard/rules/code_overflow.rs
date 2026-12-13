use crate::guard::{Rule, Severity};

pub(super) const RULE: Rule = Rule {
    id: "render/code-overflow",
    severity: Severity::Error,
    since: 19,
    what: "a code block extends past its .pcode card or overflows its parent container horizontally",
    fix: "Keep `.pcode` contained (`overflow: hidden; min-width: 0; max-width: 100%`) and let `.pcode > pre` scroll (`overflow-x: auto; max-width: 100%`) without custom overflow overrides; see skill/blocks/rules/quality.md.",
};
