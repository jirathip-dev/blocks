use std::path::Path;

use super::super::Files;

const SRC: &str = "crates/blocks-cli/src";

pub(super) fn files(root: &Path) -> std::io::Result<Files> {
    let cmds = stems(root, "cmd")?;
    let entries: String = cmds
        .iter()
        .map(|c| {
            format!(
                "    Command {{\n        name: {c:?},\n        usage: {c}::usage,\n        run: {c}::run,\n    }},\n"
            )
        })
        .collect();
    let commands = format!(
        "{}\nuse crate::Command;\n\npub(crate) static COMMANDS: &[Command] = &[\n{entries}];\n",
        mods("mod", &cmds)
    );
    let modes = stems(root, "cmd/check/mode")?;
    let entries: String = modes
        .iter()
        .map(|m| {
            format!(
                "    Mode {{\n        trigger: {m}::TRIGGER,\n        takes: {m}::TAKES,\n        \
                 usage: {m}::USAGE,\n        run: {m}::run,\n    }},\n"
            )
        })
        .collect();
    let table = format!(
        "{}\nuse super::Mode;\n\npub(super) static MODES: &[Mode] = &[\n{entries}];\n",
        mods("mod", &modes)
    );
    Ok(vec![
        (format!("{SRC}/cmd/mod.rs"), commands),
        (format!("{SRC}/cmd/check/mode/mod.rs"), table),
        (
            format!("{SRC}/common/mod.rs"),
            mods("pub(crate) mod", &stems(root, "common")?),
        ),
    ])
}

fn mods(how: &str, names: &[String]) -> String {
    names.iter().map(|n| format!("{how} {n};\n")).collect()
}

fn stems(root: &Path, dir: &str) -> std::io::Result<Vec<String>> {
    let mut out = vec![];
    for e in std::fs::read_dir(root.join(SRC).join(dir))? {
        let path = e?.path();
        if path.extension().is_none_or(|x| x != "rs") {
            continue;
        }
        let stem = path.file_stem().and_then(|s| s.to_str()).unwrap_or_default();
        if stem == "mod" {
            continue;
        }
        let mut chars = stem.chars();
        let named = chars.next().is_some_and(|c| c.is_ascii_lowercase())
            && chars.all(|c| c.is_ascii_lowercase() || c.is_ascii_digit() || c == '_');
        if !named {
            return Err(std::io::Error::other(format!(
                "{SRC}/{dir}/{stem}.rs: `{stem}` is no valid command name (a-z, 0-9 and _, starting with a letter)"
            )));
        }
        out.push(stem.to_owned());
    }
    out.sort();
    Ok(out)
}
