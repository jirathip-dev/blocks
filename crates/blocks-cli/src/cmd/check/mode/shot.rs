use crate::common::args::{self, value};
use crate::common::{draw, files, out, theme};

pub(super) const TRIGGER: &str = "--shot";
pub(super) const TAKES: &[&str] = &[];
pub(super) const USAGE: &str = "blocks check --shot <fixture>… [--out <file>]";

pub(super) fn run(args: &[String]) -> Result<bool, String> {
    let mut it = args.iter().peekable();
    let (mut names, mut out) = (vec![], None);
    while let Some(a) = it.next() {
        match a.as_str() {
            "--shot" => args::names(&mut it, a, &mut names)?,
            "--out" => out = Some(value(&mut it, a)?),
            other => return Err(args::unknown(other)),
        }
    }
    if names.is_empty() {
        return Err("--shot needs a value".into());
    }
    let config = files::config()?;
    let worn = theme::load(&config)?;
    let screens = files::screens(&config, &mut vec![])?;
    out::write(out.as_ref(), &draw::shots(&config, &worn, &screens, &names)?).map(|()| true)
}
