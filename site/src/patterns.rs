use blocks_core::Block;

use crate::ui::{link_row, page, text, Page, REPO};

struct Pattern {
    file: &'static str,
    title: &'static str,
    description: &'static str,
    recipe: &'static str,
    json: &'static str,
}

const PATTERNS: [Pattern; 2] = [
    Pattern {
        file: "pattern-ops.html",
        title: "Ops dashboard",
        description: "A full-context ops dashboard composed from core kinds: search bar, KPI strip, facet filters, a dense table and a side inspector.",
        recipe: "ok-ops-dashboard",
        json: include_str!("../../fixtures/guard/ok/ok-ops-dashboard.json"),
    },
    Pattern {
        file: "pattern-agent.html",
        title: "Agent console",
        description: "A full-context agent console composed from core kinds: floating chat header, collapsible trace, inline diff, streaming prose and a composer.",
        recipe: "ok-agent-console",
        json: include_str!("../../fixtures/guard/ok/ok-agent-console.json"),
    },
];

fn pattern(p: &Pattern, other: &Pattern) -> Result<Page, String> {
    let Block::Screen(mut screen) = serde_json::from_str(p.json).map_err(|e| format!("{}: {e}", p.recipe))? else {
        return Err(format!("{}: not a screen", p.recipe));
    };
    let intro = text(
        &format!("{}-about", p.recipe),
        &format!(
            "{} Only core kinds, props and tokens: no app CSS or script. Switch the look above to see it in each one. The screen is [`{r}.json`]({REPO}/blob/main/fixtures/guard/ok/{r}.json), the agent recipe [`skill/blocks/examples/{r}.md`]({REPO}/blob/main/skill/blocks/examples/{r}.md).",
            p.description,
            r = p.recipe,
        ),
    );
    let see = link_row(
        &format!("{}-see", p.recipe),
        other.title,
        "the other full-context pattern",
        "pattern",
        other.file,
    );
    let body = screen.blocks.take().unwrap_or_default();
    let mut out = page(
        "patterns",
        p.file,
        p.title,
        p.description,
        [vec![intro, see], body].concat(),
    );
    screen.blocks = out.screen.blocks.take();
    out.screen = *screen;
    Ok(out)
}

/// The full-context pattern pages: each a guard-clean screen from `fixtures/guard/ok/` in the site's frame.
pub fn patterns() -> Result<Vec<Page>, String> {
    let [ops, agent] = &PATTERNS;
    Ok(vec![pattern(ops, agent)?, pattern(agent, ops)?])
}
