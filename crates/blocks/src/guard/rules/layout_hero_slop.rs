use crate::guard::cx::{list, text, Cx, Node};
use crate::guard::{Rule, Seen, Severity};

pub(super) const RULE: Rule = Rule {
    id: "layout/hero-slop",
    severity: Severity::Error,
    since: 18,
    what: "an unanchored KPI wall (more than 6 stat blocks or tiles without grouping) or redundant eyebrow/hero/KPI boilerplate on an operational screen",
    fix: "Group stats into named sections of at most 6 metrics, and remove marketing hero banners from operational screens.",
};

const MAX_STATS: usize = 6;
const OPERATIONAL: [&str; 12] = [
    "table", "list", "timeline", "terminal", "diff", "config", "run", "steps", "tool", "chart", "form", "nav",
];

pub(super) fn check(cx: &Cx, out: &mut Vec<Seen>) {
    for b in &cx.blocks {
        let direct_stats = cx.kids(b).filter(|k| k.kind == "stat").count();
        if direct_stats > MAX_STATS {
            out.push(RULE.saw(&b.at, format!("{direct_stats} ungrouped stat blocks")));
        }
        if b.kind == "stat" {
            let tiles = list(b.o, "items").count();
            if tiles > MAX_STATS {
                out.push(RULE.saw(&b.at, format!("{tiles} ungrouped stat tiles")));
            }
        }
    }
    check_hero_boilerplate(cx, out);
}

fn has_eyebrow(cx: &Cx, root: &Node, hero_at: &str) -> bool {
    if root.o.get("trail").is_some_and(|v| !v.is_null()) || root.o.get("aside").is_some_and(|v| !v.is_null()) {
        return true;
    }
    let mut prev_text = false;
    for k in cx.kids(root) {
        if k.at == hero_at {
            return prev_text;
        }
        prev_text = k.kind == "text"
            && text(k.o, "markdown")
                .or_else(|| text(k.o, "text"))
                .is_some_and(|s| !s.contains('\n') && s.chars().count() <= 60);
    }
    false
}

fn check_hero_boilerplate(cx: &Cx, out: &mut Vec<Seen>) {
    let Some(root) = cx.blocks.first().filter(|b| b.kind == "screen") else {
        return;
    };
    let has_stat = cx.blocks.iter().any(|b| b.kind == "stat");
    if !has_stat {
        return;
    }
    let has_ops = cx.blocks.iter().any(|b| OPERATIONAL.contains(&b.kind));
    for hero in cx.blocks.iter().filter(|b| b.kind == "hero") {
        if has_ops || has_eyebrow(cx, root, &hero.at) {
            out.push(RULE.saw(&hero.at, "redundant hero and KPI boilerplate on operational screen"));
        }
    }
}
