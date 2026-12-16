use serde_json::Value;

use crate::guard::cx::{Cx, Fields};
use crate::guard::{Rule, Seen, Severity};
use blocks_core::theme::is_builtin_tone;
use blocks_core::LISTS;
use blocks_core::{Block, Row};

pub(super) const RULE: Rule = Rule {
    id: "lint/tone-unknown",
    severity: Severity::Error,
    since: 16,
    what: "a `tone` that is neither a built-in role nor declared in the pinned theme's `tones`",
    fix: "Use a built-in tone (ok, warn, bad, info, accent, mute) or declare it under `tones` in the pinned theme.",
};

const SKIP: [&str; 8] = ["copy", "values", "set", "props", "cursor", "state", "totals", "calc"];

struct Walk<'a> {
    kind: &'a str,
    extra: &'a [String],
    bad: Vec<String>,
}

impl Walk<'_> {
    fn known(&self, name: &str, in_marks: bool) -> bool {
        name.is_empty() || is_builtin_tone(name) || (in_marks && name == "ink") || self.extra.iter().any(|t| t == name)
    }

    fn fields(&mut self, o: &Fields, cut: &[&str], top: bool, in_marks: bool) {
        for (k, v) in o {
            if SKIP.contains(&k.as_str()) || cut.contains(&k.as_str()) {
                continue;
            }
            if k == "tone" || (top && self.kind == "card" && k == "dot") {
                if let Some(s) = v.as_str().filter(|s| !self.known(s, in_marks)) {
                    self.bad.push(s.to_owned());
                }
                continue;
            }
            let marks = in_marks || (top && self.kind == "media" && k == "marks");
            match v {
                Value::Array(items) if top && matches!(k.as_str(), "rounds" | "items") => {
                    for item in items {
                        if let Value::Object(o) = item {
                            self.fields(o, &["blocks"], false, marks);
                        } else {
                            self.value(item, marks);
                        }
                    }
                }
                Value::Array(tracks) if top && k == "tracks" => {
                    for track in tracks {
                        if let Value::Object(o) = track {
                            self.fields(o, &["detail"], false, marks);
                        } else {
                            self.value(track, marks);
                        }
                    }
                }
                Value::Object(cells) if k == "cells" => {
                    for cell in cells.values() {
                        self.value(cell, marks);
                    }
                }
                other => self.value(other, marks),
            }
        }
    }

    fn value(&mut self, v: &Value, in_marks: bool) {
        match v {
            Value::Object(o) => self.fields(o, &[], false, in_marks),
            Value::Array(items) => {
                for item in items {
                    self.value(item, in_marks);
                }
            }
            _ => {}
        }
    }
}

fn cut(o: &Fields, kind: &str) -> Vec<&'static str> {
    LISTS
        .into_iter()
        .filter(|k| (!matches!(kind, "table" | "terminal") || *k != "rows") && !Row::holds_acts(o, k))
        .collect()
}

pub(super) fn check(cx: &Cx, out: &mut Vec<Seen>) {
    for b in &cx.blocks {
        if cx.app.contains(&b.kind) || !Block::KINDS.contains(&b.kind) {
            continue;
        }
        let mut walk = Walk {
            kind: b.kind,
            extra: cx.tones,
            bad: vec![],
        };
        walk.fields(b.o, &cut(b.o, b.kind), true, false);
        walk.bad.sort_unstable();
        walk.bad.dedup();
        for tone in walk.bad {
            let detail = if cx.tones.is_empty() {
                format!("tone `{tone}`: not a built-in tone and the pinned theme declares no extra tones")
            } else {
                format!(
                    "tone `{tone}`: not a built-in tone or one of the theme's tones ({})",
                    cx.tones.join(", ")
                )
            };
            out.push(RULE.saw(&b.at, detail));
        }
    }
}
