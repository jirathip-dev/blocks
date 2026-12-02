use crate::guard::{Rule, Severity};

pub(super) const RULE: Rule = Rule {
    id: "guard/handlers-unlisted",
    severity: Severity::Warn,
    since: 7,
    what: "no `handlers` declared: `lint/dead-control` does not check that an action names a handler",
    fix: "List the actions the host handles in `.blocks/guard.json`'s `handlers`; a name ending in `*` is a prefix.",
};
