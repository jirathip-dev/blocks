mod mode;

use crate::common::lint::{self, Flags};
use crate::common::out;

pub(super) struct Mode {
    pub trigger: &'static str,
    pub takes: &'static [&'static str],
    pub usage: &'static str,
    pub run: fn(&[String]) -> Result<bool, String>,
}

pub(super) fn usage() -> String {
    std::iter::once(lint::USAGE)
        .chain(mode::MODES.iter().map(|m| m.usage))
        .collect::<Vec<_>>()
        .join(" | ")
}

pub(super) fn run(args: &[String]) -> Result<bool, String> {
    if args.iter().any(|a| a == "--help" || a == "-h") {
        return out::write(None, &format!("usage: {}\n", usage())).map(|()| true);
    }
    let picked = pick(args)?;
    picked
        .map_or_else(|| lint::run(&Flags::parse(args, |_, _| Ok(false))?), |m| (m.run)(args))
        .map_err(|e| {
            if e.ends_with(": unknown flag") {
                format!("{e}; usage: {}", usage())
            } else {
                e
            }
        })
}

fn pick(args: &[String]) -> Result<Option<&'static Mode>, String> {
    let mut given: Vec<&str> = vec![];
    for a in args {
        if mode::MODES.iter().any(|m| m.trigger == a) && !given.contains(&a.as_str()) {
            given.push(a);
        }
    }
    if given.is_empty() {
        return Ok(None);
    }
    let mut fits = mode::MODES
        .iter()
        .filter(|m| given.contains(&m.trigger) && given.iter().all(|g| *g == m.trigger || m.takes.contains(g)));
    match (fits.next(), fits.next()) {
        (Some(m), None) => Ok(Some(m)),
        _ => Err(format!("{} are separate modes", given.join(" and "))),
    }
}
