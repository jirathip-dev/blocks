use std::collections::BTreeMap;

use serde::{Deserialize, Serialize};
use serde_json::{Map, Value};

use super::{at, parse_file, word, Broken, Content, Layout, Node, Placement};

/// A host capability a layout's screens may require from the client shell.
#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Hash, Serialize, Deserialize)]
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[cfg_attr(feature = "schema", schemars(rename = "LayoutCapability"))]
#[serde(rename_all = "lowercase")]
pub enum Capability {
    File,
    Mic,
}

impl Capability {
    /// The wire name of this capability in `layout.json`.
    #[must_use]
    pub fn name(self) -> &'static str {
        match self {
            Self::File => "file",
            Self::Mic => "mic",
        }
    }
}

impl std::fmt::Display for Capability {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        f.write_str(self.name())
    }
}

/// One screen route declared in a `Layout`, with its source, path and slot placement.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct ScreenRef {
    pub id: String,
    pub source: String,
    pub path: String,
    pub slot: String,
    pub place: Placement,
}

/// Why a response served for a layout route failed `Layout::validate_screen`.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct ScreenFault {
    pub path: String,
    pub why: String,
}

impl std::fmt::Display for ScreenFault {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        write!(f, "{}: {}", self.path, self.why)
    }
}

impl std::error::Error for ScreenFault {}

impl Node {
    fn collect_screens(&self, slot: &str, out: &mut Vec<ScreenRef>) {
        if let Content::Screen { source, path } = &self.content {
            out.push(ScreenRef {
                id: self.id.clone(),
                source: source.clone(),
                path: path.clone(),
                slot: slot.to_owned(),
                place: self.place,
            });
        }
        for (k, v) in &self.slots {
            for n in v {
                n.collect_screens(k, out);
            }
        }
    }
}

impl Layout {
    /// Every screen node declared in the layout tree, in slot order.
    #[must_use]
    pub fn screens(&self) -> Vec<ScreenRef> {
        let mut out = Vec::new();
        self.root.collect_screens("root", &mut out);
        out
    }

    /// Validates that `value` served at `path` is a `screen` block and only uses capabilities declared in `self`.
    pub fn validate_screen(&self, path: &str, value: &Value) -> Result<(), Vec<ScreenFault>> {
        let fault = |why: String| ScreenFault {
            path: path.to_owned(),
            why,
        };
        let Some(o) = value.as_object() else {
            return Err(vec![fault(format!(
                "expected a screen object, got {}",
                value_kind(value)
            ))]);
        };
        let mut faults = match o.get("type").and_then(Value::as_str) {
            Some("screen") => Vec::new(),
            Some(other) => vec![fault(format!("expected type \"screen\", got \"{other}\""))],
            None => vec![fault("missing \"type\": expected \"screen\"".into())],
        };
        for (at, block, cap) in required_capabilities(value) {
            if !self.capabilities.contains(&cap) {
                faults.push(fault(format!(
                    "`{block}` at `{at}` requires capability `\"{cap}\"` not declared in layout"
                )));
            }
        }
        if faults.is_empty() {
            Ok(())
        } else {
            Err(faults)
        }
    }
}

fn value_kind(v: &Value) -> &'static str {
    match v {
        Value::Null => "null",
        Value::Bool(_) => "boolean",
        Value::Number(_) => "number",
        Value::String(_) => "string",
        Value::Array(_) => "array",
        Value::Object(_) => "object",
    }
}

fn map_str<'a>(o: &'a Map<String, Value>, k: &str) -> &'a str {
    o.get(k).and_then(Value::as_str).unwrap_or_default()
}

fn block_capabilities(o: &Map<String, Value>) -> Vec<(&'static str, Capability)> {
    let mut out = Vec::new();
    match map_str(o, "type") {
        "composer" => {
            let pill = map_str(o, "look") == "pill";
            let pill_menu = pill
                && o.get("add")
                    .and_then(|a| a.get("menu"))
                    .and_then(Value::as_array)
                    .is_some_and(|m| !m.is_empty());
            if !pill_menu && o.get("attach").and_then(Value::as_bool) != Some(false) {
                out.push(("composer", Capability::File));
            }
            if pill
                && o.get("acts")
                    .and_then(Value::as_object)
                    .is_some_and(|a| !map_str(a, "mic").is_empty())
            {
                out.push(("composer", Capability::Mic));
            }
        }
        "import" => out.push(("import", Capability::File)),
        "form" | "config" => {
            let fields = o.get("fields").and_then(Value::as_array).into_iter().flatten();
            let grouped = o
                .get("groups")
                .and_then(Value::as_array)
                .into_iter()
                .flatten()
                .filter_map(|g| g.get("fields").and_then(Value::as_array))
                .flatten();
            for f in fields.chain(grouped).filter_map(Value::as_object) {
                let kind = match map_str(f, "type") {
                    "upload" => "upload",
                    "scan" => "scan",
                    "signature" => "signature",
                    _ => continue,
                };
                let pair = (kind, Capability::File);
                if !out.contains(&pair) {
                    out.push(pair);
                }
            }
        }
        "screen" if o.get("call").is_some_and(Value::is_object) => out.push(("screen", Capability::Mic)),
        _ => {}
    }
    out
}

/// Every capability required by blocks within a screen JSON value, with each block's path and kind.
#[must_use]
pub fn required_capabilities(value: &Value) -> Vec<(String, &'static str, Capability)> {
    let mut out = Vec::new();
    if let Some(o) = value.as_object() {
        walk_capabilities(o, "", 0, &mut out);
    }
    out
}

fn walk_capabilities(o: &Map<String, Value>, up: &str, n: usize, out: &mut Vec<(String, &'static str, Capability)>) {
    let kind = map_str(o, "type");
    let me = o
        .get("id")
        .and_then(Value::as_str)
        .map_or_else(|| format!("{kind}~{n}"), |id| format!("{kind}#{id}"));
    let at = if up.is_empty() { me } else { format!("{up}/{me}") };
    for (block, cap) in block_capabilities(o) {
        out.push((at.clone(), block, cap));
    }
    let direct = ["blocks", "rows", "buttons", "peek", "cells", "detail"]
        .into_iter()
        .filter(|k| (*k != "rows" || !matches!(kind, "table" | "terminal")) && (*k != "buttons" || kind != "row"))
        .filter(|k| *k != "detail" || kind == "row")
        .filter_map(|k| o.get(k).and_then(Value::as_array))
        .flatten();
    let nested = [("rounds", "blocks"), ("items", "blocks"), ("tracks", "detail")]
        .into_iter()
        .flat_map(|(a, b)| {
            o.get(a)
                .and_then(Value::as_array)
                .into_iter()
                .flatten()
                .filter_map(move |r| r.get(b).and_then(Value::as_array))
                .flatten()
        });
    let mut seen: BTreeMap<&str, usize> = BTreeMap::new();
    for child in direct.chain(nested).filter_map(Value::as_object) {
        let count = seen.entry(map_str(child, "type")).or_default();
        let idx = *count;
        if child.get("id").is_none() {
            *count += 1;
        }
        walk_capabilities(child, &at, idx, out);
    }
}

pub(super) fn parse_capabilities(file: &Value, text: &str) -> Result<Vec<Capability>, Broken> {
    let Some(raw) = file.get("capabilities") else {
        return Ok(Vec::new());
    };
    let Some(list) = raw.as_array() else {
        return Err(at(text, "\"capabilities\"", 0, "capabilities: must be a list".into()));
    };
    let mut out = Vec::with_capacity(list.len());
    for item in list {
        let Some(name) = item.as_str() else {
            return Err(at(
                text,
                "\"capabilities\"",
                0,
                "capabilities: each entry must be a string".into(),
            ));
        };
        let Some(cap) = word::<Capability>(name) else {
            return Err(at(
                text,
                &format!("\"{name}\""),
                0,
                format!("capabilities: unknown capability \"{name}\""),
            ));
        };
        if out.contains(&cap) {
            return Err(at(
                text,
                &format!("\"{name}\""),
                1,
                format!("capabilities: duplicate capability \"{name}\""),
            ));
        }
        out.push(cap);
    }
    Ok(out)
}

/// Validates and reads the top-level `capabilities` list of a `layout.json` file without requiring a component `Contract`.
pub fn capabilities(text: &str) -> Result<Vec<Capability>, Broken> {
    parse_capabilities(&parse_file(text)?, text)
}
