use crate::common::out;
use crate::common::scaffold::{find, ARCHETYPES};

const SCAFFOLD_USAGE: &str =
    "usage: blocks scaffold --list | blocks scaffold <archetype> [--title <title>] [--out <path>]";

#[derive(Default)]
struct Args {
    list: bool,
    help: bool,
    archetype: Option<String>,
    title: Option<String>,
    out: Option<String>,
}

fn parse_args(args: &[String]) -> Result<Args, String> {
    let mut parsed = Args::default();
    let mut it = args.iter();
    while let Some(arg) = it.next() {
        match arg.as_str() {
            "--help" | "-h" => parsed.help = true,
            "--list" | "-l" => parsed.list = true,
            "--title" => {
                let val = it.next().cloned().ok_or_else(|| "--title needs a value".to_owned())?;
                if val.trim().is_empty() {
                    return Err("--title must not be empty".to_owned());
                }
                parsed.title = Some(val);
            }
            "--out" => {
                let val = it.next().cloned().ok_or_else(|| "--out needs a value".to_owned())?;
                parsed.out = Some(val);
            }
            other if other.starts_with('-') => {
                return Err(format!("{other}: unknown flag; {SCAFFOLD_USAGE}"));
            }
            name => {
                if parsed.archetype.is_some() {
                    return Err(format!("unexpected argument `{name}`; {SCAFFOLD_USAGE}"));
                }
                parsed.archetype = Some(name.to_owned());
            }
        }
    }
    Ok(parsed)
}

pub(super) fn run(args: &[String]) -> Result<bool, String> {
    let parsed = parse_args(args)?;
    if parsed.help {
        return out::write(None, &format!("{SCAFFOLD_USAGE}\n")).map(|()| true);
    }
    if parsed.list {
        if parsed.archetype.is_some() || parsed.title.is_some() || parsed.out.is_some() {
            return Err(format!(
                "--list cannot be combined with archetype or output flags; {SCAFFOLD_USAGE}"
            ));
        }
        let mut lines = String::new();
        for item in ARCHETYPES {
            lines.push_str(&format!("{:<18} {}\n", item.name, item.summary));
        }
        return out::write(None, &lines).map(|()| true);
    }
    let Some(name) = parsed.archetype.as_deref() else {
        return Err(SCAFFOLD_USAGE.to_owned());
    };
    let spec = find(name)?;
    let title = parsed.title.as_deref().unwrap_or(spec.default_title);
    let block = (spec.build)(title);
    let body = out::json(&block)?;
    out::write(parsed.out.as_ref(), &body)?;
    Ok(true)
}

pub(super) fn usage() -> String {
    SCAFFOLD_USAGE.trim_start_matches("usage: ").into()
}
