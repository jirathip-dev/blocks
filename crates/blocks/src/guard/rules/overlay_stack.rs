use serde_json::Value;

use crate::guard::cx::{acts, text, Cx, Fields};
use crate::guard::{Rule, Seen, Severity};

pub(super) const RULE: Rule = Rule {
    id: "lint/overlay-stack",
    severity: Severity::Error,
    since: 11,
    what: "a control inside a modal or sheet whose `tap.sheet` opens another overlay; not a `tap.open` screen, an action that closes it or a destructive `confirm`",
    fix: "Keep one overlay deep: open the next part as a screen with `tap.open`, or send an action that closes this overlay first.",
};

const OVERLAYS: [&str; 2] = ["modal", "sheet"];

fn opens(o: &Fields) -> Option<&str> {
    o.get("tap").and_then(Value::as_object).and_then(|t| text(t, "sheet"))
}

fn named(o: &Fields) -> &str {
    ["label", "title", "name"]
        .iter()
        .find_map(|k| text(o, k))
        .unwrap_or_default()
}

pub(super) fn check(cx: &Cx, out: &mut Vec<Seen>) {
    for b in &cx.blocks {
        let Some(up) = std::iter::successors(Some(b), |p| cx.parent(p)).find(|p| OVERLAYS.contains(&p.kind)) else {
            continue;
        };
        let controls = std::iter::once(b.o).chain(acts(b.o));
        for (c, to) in controls.filter_map(|c| Some((c, opens(c)?))) {
            out.push(RULE.saw(&b.at, format!("`{}`: {} > sheet `{to}`", named(c), up.kind)));
        }
    }
}
