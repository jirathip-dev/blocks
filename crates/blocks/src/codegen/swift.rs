use std::path::Path;

use serde_json::Value;

use super::Files;

mod blocks;
mod emit;
mod kinds;
mod layout;
mod prose;
mod style;

pub(super) fn files(root: &Path, s: &Value) -> std::io::Result<Files> {
    let mut out = vec![];
    for output in [kinds::files, blocks::files, style::files, layout::files] {
        out.extend(output(root, s)?);
    }
    out.extend(prose::files());
    Ok(out)
}
