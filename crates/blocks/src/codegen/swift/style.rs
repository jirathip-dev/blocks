use std::path::Path;

use serde_json::Value;

use super::super::model::{camel, Out};
use super::super::Files;
use super::emit;
use crate::theme;

pub(super) fn files(_: &Path, _: &Value) -> std::io::Result<Files> {
    Ok(vec![(
        "swift/Sources/Blocks/Gen/Style.swift".into(),
        text().map_err(std::io::Error::other)?,
    )])
}

fn text() -> Out {
    let style = emit::defs(&schemars::schema_for!(theme::Style).to_value())?;
    let finishes: String = theme::Finish::ALL
        .map(|f| format!("    case {} = \"{}\"\n", camel(f.name(), false), f.name()))
        .concat();
    let variants: String = theme::Variant::ALL
        .map(|v| format!("        case {} = \"{}\"\n", camel(v.name(), false), v.name()))
        .concat();
    Ok(style
        + &emit::defs(&schemars::schema_for!(theme::LabelRole).to_value())?
        + "\npublic enum Finish: String, Sendable, CaseIterable {\n"
        + &finishes
        + "}\n\nextension Finish {\n    public enum Variant: String, Sendable, CaseIterable {\n"
        + &variants
        + "    }\n}\n")
}
