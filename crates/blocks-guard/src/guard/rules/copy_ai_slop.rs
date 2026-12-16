use std::collections::BTreeMap;

use super::placeholder::{block_texts, words};
use crate::guard::cx::{text, Cx, Node};
use crate::guard::{Rule, Seen, Severity};

pub(super) const RULE: Rule = Rule {
    id: "copy/ai-slop",
    severity: Severity::Error,
    since: 18,
    what: "generic AI marketing or filler copy, or repeated eyebrow/kicker clichés across sibling cards",
    fix: "Replace generic AI filler copy and repeated card kickers with concrete domain terminology and real operational data.",
};

const PHRASES: [&[&str]; 11] = [
    &["welcome", "to"],
    &["effortlessly"],
    &["effortless"],
    &["supercharge"],
    &["supercharging"],
    &["seamless"],
    &["seamlessly"],
    &["empower"],
    &["empowering"],
    &["all", "in", "one"],
    &["get", "started", "today"],
];

const EXTRA_PHRASES: [&[&str]; 1] = [&["everything", "you", "need"]];

const KICKER_CLICHES: [&str; 10] = [
    "feature",
    "overview",
    "highlight",
    "insight",
    "capability",
    "solution",
    "benefit",
    "pillar",
    "module",
    "key metric",
];

fn matched_phrases(s: &str, is_button: bool) -> Vec<String> {
    let have = words(s);
    let mut hits: Vec<String> = PHRASES
        .into_iter()
        .chain(EXTRA_PHRASES)
        .filter(|p| {
            have.windows(p.len())
                .any(|w| w.iter().map(String::as_str).eq(p.iter().copied()))
        })
        .map(|p| p.join(" "))
        .collect();
    if !is_button
        && have.len() >= 2
        && have
            .iter()
            .enumerate()
            .any(|(i, w)| w == "unlock" && i + 1 < have.len())
    {
        hits.push("unlock".into());
    }
    hits
}

fn card_kicker(b: &Node) -> Option<String> {
    let candidate = text(b.o, "meta").or_else(|| b.o.get("badge")?.get("text")?.as_str())?;
    let clean = candidate.trim();
    let ok = !clean.is_empty()
        && clean.chars().count() <= 30
        && clean.chars().any(|c| c.is_ascii_alphabetic())
        && !clean
            .chars()
            .all(|c| c.is_ascii_digit() || matches!(c, 'm' | 'h' | 'd' | 's' | ' '));
    ok.then(|| clean.to_lowercase())
}

pub(super) fn check(cx: &Cx, out: &mut Vec<Seen>) {
    for b in &cx.blocks {
        let texts = block_texts(b);
        let mut seen: Vec<String> = texts
            .iter()
            .flat_map(|t| matched_phrases(t, b.kind == "button"))
            .collect();
        seen.sort_unstable();
        seen.dedup();
        out.extend(seen.into_iter().map(|p| RULE.saw(&b.at, format!("`{p}`"))));

        let mut kickers: BTreeMap<String, usize> = BTreeMap::new();
        for card in cx.kids(b).filter(|k| k.kind == "card") {
            if let Some(k) = card_kicker(card) {
                *kickers.entry(k).or_default() += 1;
            }
        }
        for (kicker, count) in kickers {
            let cliche = KICKER_CLICHES.contains(&kicker.as_str());
            if count >= 3 || (cliche && count >= 2) {
                out.push(RULE.saw(&b.at, format!("repeated card kicker `{kicker}` ({count} cards)")));
            }
        }
    }
}
