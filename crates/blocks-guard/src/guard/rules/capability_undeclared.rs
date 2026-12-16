use crate::guard::cx::Cx;
use crate::guard::{Rule, Seen, Severity};
use blocks_core::layout::required_capabilities;

pub(super) const RULE: Rule = Rule {
    id: "guard/capability-undeclared",
    severity: Severity::Error,
    since: 16,
    what: "a block requires a capability not declared in `layout.json`",
    fix: "Declare the capability in `layout.json`'s `capabilities` list and pass its handler to `mount()`.",
};

pub(super) fn check(cx: &Cx, out: &mut Vec<Seen>) {
    let Some(declared) = cx.capabilities else {
        return;
    };
    for (at, block, cap) in required_capabilities(cx.screen.value()) {
        if !declared.contains(&cap) {
            out.push(RULE.saw(
                &at,
                format!("`{block}` requires `{cap}`, which `layout.json` does not declare"),
            ));
        }
    }
}
