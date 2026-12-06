use crate::guard::{Rule, Severity};

pub(super) const RULE: Rule = Rule {
    id: "css/private-selector",
    severity: Severity::Error,
    since: 2,
    what: "an app selector names a `.b-` class that is no generated hook, or an `.as-` class that is no finish",
    fix: "Style a hook from the renderer contract (`.b-<kind>`, `.b-<kind>__<part>`, `.as-<finish>`, `[data-variant]`, `[data-tone]`).",
};
