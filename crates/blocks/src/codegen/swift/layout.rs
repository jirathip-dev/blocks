use std::path::Path;

use serde_json::Value;

use super::super::model::Out;
use super::super::Files;
use super::emit;
use crate::layout;

pub(super) fn files(_: &Path, _: &Value) -> std::io::Result<Files> {
    Ok(vec![(
        "swift/Sources/Blocks/Gen/LayoutShapes.swift".into(),
        text().map_err(std::io::Error::other)?,
    )])
}

fn text() -> Out {
    let place = emit::defs(&schemars::schema_for!(layout::Edit).to_value())?;
    let transition = emit::defs(&schemars::schema_for!(layout::Transition).to_value())?;
    let cap = emit::defs(&schemars::schema_for!(layout::Capability).to_value())?;
    Ok(place + &transition + &cap)
}
