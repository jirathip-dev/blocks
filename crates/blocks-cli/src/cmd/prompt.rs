use std::io::Write as _;

use crate::common::out;

pub(super) fn usage() -> String {
    "blocks prompt <catalog.json>".into()
}

pub(super) fn run(args: &[String]) -> Result<bool, String> {
    let [file] = args else {
        return Err(format!("usage: {}", usage()));
    };
    let json = std::fs::read_to_string(file).map_err(|e| format!("{file}: {e}"))?;
    let catalog = blocks_guard::catalog::Catalog::read(&json).map_err(|e| format!("{file}: {e}"))?;
    let text = blocks_guard::model::prompt(&catalog);
    out::write(None, &text)?;
    writeln!(std::io::stderr(), "{} characters", text.chars().count()).map_err(|e| e.to_string())?;
    Ok(true)
}
