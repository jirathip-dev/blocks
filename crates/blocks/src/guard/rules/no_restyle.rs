use crate::guard::{Rule, Severity};

pub(super) const RULE: Rule = Rule {
    id: "css/no-restyle",
    severity: Severity::Error,
    since: 18,
    what: "adopter stylesheet overrides Blocks internal classes or hardcodes raw colors or layout radii",
    fix: "Remove Blocks internal class overrides and hardcoded colors or radii; customize look with theme tokens and CSS variables.",
};
