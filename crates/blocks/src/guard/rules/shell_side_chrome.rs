use crate::guard::cx::{list, text, Cx, Node};
use crate::guard::{Rule, Seen, Severity};

pub(super) const RULE: Rule = Rule {
    id: "shell/side-chrome",
    severity: Severity::Error,
    since: 16,
    what: "a sidebar screen containing unrelated content blocks alongside its sidebar nav",
    fix: "Keep only the sidebar `Nav` (and optional search or header controls intended for nav) in a sidebar screen; move page content such as sections, cards or lists into the main screen.",
};

fn is_sidebar_nav(b: &Node) -> bool {
    b.kind == "sidebar" || (b.kind == "nav" && !matches!(text(b.o, "variant"), Some("bar" | "trail")))
}

fn is_nav_control(b: &Node) -> bool {
    if matches!(b.kind, "nav" | "sidebar" | "toast") {
        return true;
    }
    if b.kind == "form" && b.o.get("submit").is_none_or(serde_json::Value::is_null) {
        let mut fields = list(b.o, "fields");
        return fields.next().is_some_and(|f| text(f, "type") == Some("search"))
            && fields.all(|f| text(f, "type") == Some("search"));
    }
    false
}

pub(super) fn check(cx: &Cx, out: &mut Vec<Seen>) {
    for b in cx.blocks.iter().filter(|b| b.kind == "screen") {
        if !cx.kids(b).any(is_sidebar_nav) {
            continue;
        }
        for k in cx.kids(b).filter(|k| !is_nav_control(k)) {
            out.push(RULE.saw(&k.at, format!("`{}` beside sidebar nav", k.kind)));
        }
    }
}
