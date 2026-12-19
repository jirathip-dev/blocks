use std::path::{Path, PathBuf};

use super::Files;

pub(super) fn put(root: &Path, path: &str, text: &str) -> std::io::Result<()> {
    let path = root.join(path);
    if std::fs::read_to_string(&path).is_ok_and(|old| old == text) {
        return Ok(());
    }
    std::fs::create_dir_all(path.parent().unwrap_or(root))?;
    std::fs::write(path, text)
}

pub(super) fn prune(root: &Path, dir: &str, keep: &Files) -> std::io::Result<()> {
    let keep: Vec<PathBuf> = keep.iter().map(|(p, _)| root.join(p)).collect();
    let mut todo = vec![root.join(dir)];
    while let Some(dir) = todo.pop() {
        let entries = match std::fs::read_dir(&dir) {
            Err(e) if e.kind() == std::io::ErrorKind::NotFound => continue,
            entries => entries?,
        };
        for e in entries {
            let path = e?.path();
            if path.is_dir() {
                todo.push(path);
            } else if !keep.contains(&path) {
                std::fs::remove_file(path)?;
            }
        }
    }
    Ok(())
}
