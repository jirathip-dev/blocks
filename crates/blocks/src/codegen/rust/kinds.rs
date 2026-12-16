use std::collections::BTreeSet;
use std::path::Path;

use serde_json::Value;

use super::super::Files;

const DIR: &str = "crates/blocks-core/src/kind/core";

pub(super) fn files(root: &Path, _: &Value) -> std::io::Result<Files> {
    let (mut mods, mut olds, mut own) = (vec![], vec![], BTreeSet::new());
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
        own.extend(
            text.split("impl Fit for ")
                .skip(1)
                .filter_map(|t| t.split_whitespace().next())
                .map(String::from),
        );
        if let Some((was, write, gone)) = old(&text) {
            let v = kinds
                .iter()
                .find(|k| was.split(" . ").next().is_some_and(|n| k.ends_with(&format!("= {n}"))))
                .and_then(|k| variant(k));
            let v = v.ok_or_else(|| std::io::Error::other(format!("{DIR}/{stem}.rs: `old!` names no listed kind")))?;
            olds.push(format!("    {stem} {{ {v} = {was} => {write}, {gone} }}\n"));
        }
        let types: Vec<String> = kinds.iter().filter_map(|k| ty(k)).collect();
        mods.push((listed.first().map(|(at, _)| *at), stem, kinds.join(", "), types));
    }
    mods.sort();
    olds.sort();
    let list: String = mods.iter().map(|(_, m, k, _)| format!("    {m} {{ {k} }}\n")).collect();
    let mut seen = BTreeSet::new();
    let types = mods
        .iter()
        .flat_map(|(.., t)| t)
        .filter(|t| !own.contains(*t) && seen.insert(*t));
    let fit = types.map(String::as_str).collect::<Vec<_>>().join(", ");
    let olds = olds.concat();
    let text = format!(
        "use serde::{{Deserialize, Serialize}};\n\nuse super::{{AppBlock, Fields}};\n\nkinds! {{\n{list}}}\n\nolds! {{\n{olds}}}\n\nfit! {{ {fit} }}\n"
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

fn old(text: &str) -> Option<(String, String, String)> {
    let (_, rest) = text.split_once("old! { ")?;
    let (body, _) = rest.split_once(" }\n")?;
    let (was, rest) = body.split_once(" => ")?;
    let (write, gone) = rest.rsplit_once(", gone: ")?;
    Some((was.into(), write.into(), gone.into()))
}

fn variant(kind: &str) -> Option<String> {
    let (left, _) = kind.rsplit_once('(')?;
    Some(left.rsplit(|c: char| c == ']' || c.is_whitespace()).next()?.to_string())
}

fn ty(kind: &str) -> Option<String> {
    let (left, _) = kind.rsplit_once('=')?;
    let (_, ty) = left.rsplit_once('(')?;
    Some(ty.trim_end().strip_suffix(')')?.to_string())
}
