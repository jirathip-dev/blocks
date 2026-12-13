use std::io::Write as _;
use std::path::Path;

use blocks::guard::{self, Config, Finding};

use crate::files;
use crate::gen::skill as gen;

const SKILL_INDEX: &str = "skill/blocks/SKILL.md";
const SKILL_COMPONENTS: &str = "skill/blocks/rules/components.md";
const SKILL_RULES_DIR: &str = "skill/blocks/rules";

pub(crate) fn findings() -> Result<Vec<Finding>, String> {
    if !Path::new(SKILL_INDEX).exists() {
        return Ok(vec![]);
    }
    let skill_md = std::fs::read_to_string(SKILL_INDEX).map_err(|e| format!("{SKILL_INDEX}: {e}"))?;
    let components_md = match std::fs::read_to_string(SKILL_COMPONENTS) {
        Ok(text) => text,
        Err(e) if e.kind() == std::io::ErrorKind::NotFound => String::new(),
        Err(e) => return Err(format!("{SKILL_COMPONENTS}: {e}")),
    };
    let mut rule_names = vec![];
    if let Ok(entries) = std::fs::read_dir(SKILL_RULES_DIR) {
        for entry in entries {
            let path = entry.map_err(|e| format!("{SKILL_RULES_DIR}: {e}"))?.path();
            if path.extension().is_none_or(|x| x != "md") {
                continue;
            }
            if let Some(name) = path.file_name().and_then(|s| s.to_str()) {
                rule_names.push(name.to_string());
            }
        }
    }
    rule_names.sort();
    let refs: Vec<&str> = rule_names.iter().map(String::as_str).collect();
    guard::skill::check_stale(&components_md, &skill_md, &refs)
        .into_iter()
        .map(|seen| {
            let rule = seen.rule.clone();
            guard::finding(seen, SKILL_COMPONENTS).ok_or_else(|| format!("no rule {rule}"))
        })
        .collect()
}

pub(crate) fn run(args: &[String]) -> Result<bool, String> {
    let [flag, to] = args else {
        return Err(crate::USAGE.into());
    };
    if flag != "--to" {
        return Err(format!("{flag}: unknown flag; {}", crate::USAGE));
    }
    if let Some(warn) = crate::pin::warning() {
        writeln!(std::io::stderr(), "{warn}").map_err(|e| e.to_string())?;
    }
    let config: Config = files::read(files::CONFIG)?.unwrap_or_default();
    let screens = files::screens(&config, &mut vec![])?;
    let kinds: Vec<&str> = config.kinds.iter().map(String::as_str).collect();
    let mut pages: Vec<(String, String)> = gen::PATHS
        .iter()
        .zip(gen::TEXTS)
        .map(|(p, t)| ((*p).into(), (*t).into()))
        .collect();
    let mut pass = true;
    for name in &config.examples {
        let fx = screens
            .get(name)
            .ok_or_else(|| format!("{}: example `{name}` is no fixture in `screens`", files::CONFIG))?;
        match guard::example(name, &fx.screen, &kinds) {
            Ok(page) => pages.push((format!("examples/{name}.md"), page)),
            Err(seen) => {
                pass = false;
                for s in seen {
                    writeln!(std::io::stderr(), "{}: an example with {} at {}", fx.path, s.rule, s.at)
                        .map_err(|e| e.to_string())?;
                }
            }
        }
    }
    if !pass {
        return Ok(false);
    }
    for (p, text) in pages {
        let path = Path::new(to).join(p);
        if let Some(dir) = path.parent() {
            std::fs::create_dir_all(dir).map_err(|e| format!("{}: {e}", dir.display()))?;
        }
        std::fs::write(&path, text).map_err(|e| format!("{}: {e}", path.display()))?;
    }
    Ok(true)
}
