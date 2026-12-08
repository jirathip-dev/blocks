use std::path::Path;

use serde_json::Value;

use super::super::model::Out;
use super::super::Files;
use super::emit;
use crate::SCHEMA_VERSION;

pub(super) fn files(_: &Path, s: &Value) -> std::io::Result<Files> {
    Ok(vec![(
        "swift/Sources/Blocks/Gen/Blocks.swift".into(),
        text(s).map_err(std::io::Error::other)?,
    )])
}

fn text(s: &Value) -> Out {
    Ok(format!(
        "public let blocksSchemaVersion = {SCHEMA_VERSION}\n{}",
        emit::defs(s)?
    ))
}
