use serde_json::Value;

use crate::guard::cx::{each, list, Cx, Node};
use crate::guard::{Rule, Seen, Severity};
pub(super) const RULE: Rule = Rule {
    id: "lint/placeholder",
    severity: Severity::Error,
    since: 10,
    what: "placeholder content in a text, label, title or table cell, such as Lorem, TODO or John Doe",
    fix: "Write the real content; add an app's own stand-in words to `.blocks/guard.json`'s `placeholders`.",
};

const WORDS: [&str; 13] = [
    "lorem",
    "ipsum",
    "todo",
    "tbd",
    "fixme",
    "xxx",
    "asdf",
    "foo",
    "foobar",
    "acme",
    "john doe",
    "jane doe",
    "example inc",
];

const TEXTS: [&str; 15] = [
    "title", "subtitle", "header", "question", "label", "value", "text", "markdown", "name", "meta", "note", "summary",
    "footer", "message", "alt",
];

pub(super) fn words(s: &str) -> Vec<String> {
    let all = s.split(|c: char| !c.is_alphanumeric()).filter(|w| !w.is_empty());
    all.map(str::to_lowercase).collect()
}

pub(super) fn block_texts(b: &Node) -> Vec<String> {
    let mut texts: Vec<String> = vec![];
    each(b.o, &mut |_, k, v| {
        if !TEXTS.contains(&k) {
            return;
        }
        if let Some(s) = v.as_str() {
            texts.push(s.to_owned());
        } else if let Some(a) = v.as_array() {
            texts.extend(a.iter().filter_map(Value::as_str).map(str::to_owned));
        }
    });
    let cells = list(b.o, "rows").filter_map(|r| r.get("cells")?.as_object());
    texts.extend(cells.flat_map(|c| c.values().filter_map(Value::as_str).map(str::to_owned)));
    texts
}

fn hit<'w>(s: &str, list: &'w [Vec<String>]) -> impl Iterator<Item = &'w [String]> {
    let have = words(s);
    list.iter()
        .map(Vec::as_slice)
        .filter(move |w| !w.is_empty() && have.windows(w.len()).any(|h| h == *w))
}

pub(super) fn check(cx: &Cx, out: &mut Vec<Seen>) {
    let extra = cx.placeholders.iter().map(String::as_str);
    let stand_ins: Vec<Vec<String>> = WORDS.into_iter().chain(extra).map(words).collect();
    for b in &cx.blocks {
        let texts = block_texts(b);
        let mut seen: Vec<String> = texts
            .iter()
            .flat_map(|t| hit(t, &stand_ins))
            .map(|w| w.join(" "))
            .collect();
        seen.sort_unstable();
        seen.dedup();
        out.extend(seen.into_iter().map(|w| RULE.saw(&b.at, format!("`{w}`"))));
    }
}
