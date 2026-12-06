use std::collections::BTreeSet;
use std::path::Path;

use serde_json::Value;

use super::super::Files;

const DIR: &str = "crates/blocks/src/kind/core";

pub(super) fn files(root: &Path, _: &Value) -> std::io::Result<Files> {
    let mut mods = vec![];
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
        let text = std::fs::read_to_string(&path)?;
        let mut listed = listed(&text).ok_or_else(|| {
            std::io::Error::other(format!(
                "{DIR}/{stem}.rs has no `listed! {{ N: Kind(Type) = \"name\" }}`"
            ))
        })?;
        listed.sort_by_key(|(at, _)| *at);
        let kinds: Vec<String> = listed.iter().map(|(_, k)| k.clone()).collect();
        let own = text.contains("impl Fit for ");
        let types: Vec<String> = kinds.iter().filter(|_| !own).filter_map(|k| ty(k)).collect();
        mods.push((listed.first().map(|(at, _)| *at), stem, kinds.join(", "), types));
    }
    mods.sort();
    let list: String = mods.iter().map(|(_, m, k, _)| format!("    {m} {{ {k} }}\n")).collect();
    let mut seen = BTreeSet::new();
    let types = mods.iter().flat_map(|(.., t)| t).filter(|t| seen.insert(*t));
    let fit = types.map(String::as_str).collect::<Vec<_>>().join(", ");
    let text = format!(
        "use serde::{{Deserialize, Serialize}};\n\nuse super::{{AppBlock, Fields}};\n\nkinds! {{\n{list}}}\n\nfit! {{ {fit} }}\n"
    );
    Ok(vec![(format!("{DIR}/mod.rs"), text)])
}

fn listed(text: &str) -> Option<Vec<(u32, String)>> {
    let (_, rest) = text.split_once("listed! {")?;
    let (body, _) = rest.split_once('}')?;
    let mut quoted = false;
    body.split(|c| {
        quoted ^= c == '"';
        c == ',' && !quoted
    })
    .map(str::trim)
    .filter(|e| !e.is_empty())
    .map(|e| {
        let (at, kind) = e.split_once(':')?;
        Some((at.trim().parse().ok()?, kind.trim().to_string()))
    })
    .collect()
}

fn ty(kind: &str) -> Option<String> {
    let (left, _) = kind.rsplit_once('=')?;
    let (_, ty) = left.rsplit_once('(')?;
    Some(ty.trim_end().strip_suffix(')')?.to_string())
}
