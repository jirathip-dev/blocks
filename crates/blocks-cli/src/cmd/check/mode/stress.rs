use crate::common::lint::{self, Flags};
use crate::common::stress;

pub(super) const TRIGGER: &str = "--stress";
pub(super) const TAKES: &[&str] = &["--shot"];
pub(super) const USAGE: &str = "blocks check --stress [--shot [<fixture>…] | --shots <dir>] [<lint flags>]";

pub(super) fn run(args: &[String]) -> Result<bool, String> {
    let mut s = stress::Flags::default();
    let mut f = Flags::parse(args, |a, it| s.flag(a, it))?;
    f.stress = Some(s);
    lint::run(&f)
}
