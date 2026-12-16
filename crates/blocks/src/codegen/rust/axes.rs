use std::path::Path;

use serde_json::Value;

use super::super::Files;

const DIR: &str = "crates/blocks-core/src/theme/axis";

pub(super) fn files(root: &Path, _: &Value) -> std::io::Result<Files> {
    let style = std::fs::read_to_string(root.join("crates/blocks-core/src/theme/style.rs"))?;
    let mut axes = vec![];
    for e in std::fs::read_dir(root.join(DIR))? {
        let path = e?.path();
        let stem = path
            .file_stem()
            .and_then(|s| s.to_str())
            .unwrap_or_default()
            .to_string();
        if path.extension().is_none_or(|x| x != "rs") || stem == "mod" {
            continue;
        }
        let at = style
            .find(&format!("    pub {stem}: "))
            .ok_or_else(|| std::io::Error::other(format!("{DIR}/{stem}.rs names no field of Style")))?;
        let text = std::fs::read_to_string(&path)?;
        let name = text
            .split_once("pick!(")
            .and_then(|(_, rest)| rest.lines().map(str::trim).find_map(|l| l.strip_prefix("pub ")))
            .and_then(|l| l.split_whitespace().next())
            .ok_or_else(|| std::io::Error::other(format!("{DIR}/{stem}.rs has no pick! type")))?
            .to_string();
        axes.push((at, stem, name));
    }
    axes.sort();
    let list: String = axes.iter().map(|(_, m, _)| format!("    {m}::AXIS,\n")).collect();
    let mut mods: Vec<(&str, &str)> = axes.iter().map(|(_, m, t)| (m.as_str(), t.as_str())).collect();
    mods.sort_unstable();
    let uses: String = mods.iter().map(|(m, t)| format!("pub use {m}::{t};\n")).collect();
    let mods: String = mods.iter().map(|(m, _)| format!("mod {m};\n")).collect();
    let text = format!(
        "use super::Axis;\n\n{mods}\n{uses}\n/// Every axis, in the order `Style` lists them.\npub const AXES: [Axis; {}] = [\n{list}];\n",
        axes.len()
    );
    Ok(vec![(format!("{DIR}/mod.rs"), text)])
}
