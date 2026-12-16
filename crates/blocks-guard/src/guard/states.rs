use std::collections::{BTreeMap, BTreeSet};

use crate::guard::Seen;

const RULE_ID: &str = "guard/state-fixtures";

const REQUIRED_STATES: [&str; 4] = ["empty", "loading", "error", "long"];

/// Returns the base screen name if `name` is a state-variant fixture (`<base>-empty`, `<base>.loading`, etc.).
#[must_use]
pub fn base_screen_name(name: &str) -> Option<&str> {
    for state in REQUIRED_STATES {
        for sep in ["-", ".", "_"] {
            if let Some(prefix) = name
                .strip_suffix(state)
                .and_then(|r| r.strip_suffix(sep))
                .filter(|p| !p.is_empty())
            {
                return Some(prefix);
            }
        }
    }
    None
}

fn is_state_variant(name: &str) -> bool {
    base_screen_name(name).is_some()
}

fn has_state(all_names: &BTreeSet<String>, base: &str, state: &str) -> bool {
    ["-", ".", "_"]
        .iter()
        .any(|sep| all_names.contains(&format!("{base}{sep}{state}")))
}

/// Checks each non-variant screen in `checked` for `empty`, `loading`, `error`, and `long` fixtures in `all_names`.
#[must_use]
pub fn check_states(all_names: &BTreeSet<String>, checked: &BTreeMap<String, String>) -> Vec<Seen> {
    let mut out = vec![];
    for (name, path) in checked {
        if is_state_variant(name) {
            continue;
        }
        for state in REQUIRED_STATES {
            if !has_state(all_names, name, state) {
                out.push(Seen {
                    rule: RULE_ID.into(),
                    at: format!("state/{state}"),
                    detail: format!("screen `{name}` is missing `{state}` fixture (`{name}-{state}.json`)"),
                    file: Some(path.clone()),
                    ..Seen::default()
                });
            }
        }
    }
    out
}
