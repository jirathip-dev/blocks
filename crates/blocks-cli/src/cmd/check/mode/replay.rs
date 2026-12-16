use blocks_guard::guard::{self, Held, Scope};

use crate::common::args::{self, value};
use crate::common::out::{self, Format};
use crate::common::{explore, files, theme};

pub(super) const TRIGGER: &str = "--replay";
pub(super) const TAKES: &[&str] = &[];
pub(super) const USAGE: &str =
    "blocks check --replay <steps.json> [--render] [--states] [--json] [--format text|json|sarif] [--out <file>]";

pub(super) fn run(args: &[String]) -> Result<bool, String> {
    let mut it = args.iter().peekable();
    let (mut file, mut render, mut states, mut format, mut out) = (String::new(), false, false, Format::Text, None);
    while let Some(a) = it.next() {
        if format.flag(a, &mut it)? {
            continue;
        }
        match a.as_str() {
            "--replay" => file = value(&mut it, a)?,
            "--render" => render = true,
            "--states" => states = true,
            "--out" => out = Some(value(&mut it, a)?),
            other => return Err(args::unknown(other)),
        }
    }
    let config = files::config()?;
    let worn = theme::load(&config)?;
    let mut scope = Scope {
        rendered: render,
        states: states || config.states,
        ..Scope::default()
    };
    let screens = files::screens(&config, &mut scope.skipped)?;
    let (name, found) = explore::replay(&config, &worn, &screens, &file, render)?;
    scope
        .fixtures
        .extend(screens.get(&name).map(|fx| (name, fx.path.clone())));
    out::report(
        &format,
        out.as_ref(),
        &guard::judge(&found, &Held::default(), &scope),
        "",
    )
}
