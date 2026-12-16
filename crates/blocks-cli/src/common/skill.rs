use std::path::Path;

use blocks_guard::guard::{self, Finding};

const SKILL_INDEX: &str = "skill/blocks/SKILL.md";
const SKILL_COMPONENTS: &str = "skill/blocks/rules/components.md";

pub(crate) fn findings() -> Result<Vec<Finding>, String> {
    if !Path::new(SKILL_INDEX).exists() {
        return Ok(vec![]);
    }
    let components_md = match std::fs::read_to_string(SKILL_COMPONENTS) {
        Ok(text) => text,
        Err(e) if e.kind() == std::io::ErrorKind::NotFound => String::new(),
        Err(e) => return Err(format!("{SKILL_COMPONENTS}: {e}")),
    };
    guard::skill::check_stale(&components_md)
        .into_iter()
        .map(|seen| {
            let rule = seen.rule.clone();
            guard::finding(seen, SKILL_COMPONENTS).ok_or_else(|| format!("no rule {rule}"))
        })
        .collect()
}
