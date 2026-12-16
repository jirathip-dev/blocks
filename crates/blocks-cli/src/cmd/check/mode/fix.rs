use crate::common::lint::{self, Flags};
use crate::common::{args, fix, out, stress};

pub(super) const TRIGGER: &str = "--fix";
pub(super) const TAKES: &[&str] = &["--stress"];
pub(super) const USAGE: &str = "blocks check --fix [--dry-run] [--stress [--shots <dir>]] [<lint flags>]";

pub(super) fn run(args: &[String]) -> Result<bool, String> {
    let (mut s, mut stressed, mut dry_run) = (stress::Flags::default(), false, false);
    let mut f = Flags::parse(args, |a, it| match a {
        "--fix" => Ok(true),
        "--dry-run" => {
            dry_run = true;
            Ok(true)
        }
        _ => {
            stressed |= a == "--stress";
            s.flag(a, it)
        }
    })?;
    if !stressed && s.dir.is_some() {
        return Err(args::unknown("--shots"));
    }
    if dry_run && f.tighten {
        return Err("--dry-run cannot be combined with --tighten".into());
    }
    f.stress = stressed.then_some(s);
    let mut eval = lint::evaluate(&f)?;
    let fixes = fix::collect_fixes(&eval.outcome, &eval.config, &eval.worn, &eval.screens, &eval.held)?;
    let summary = fix::format_summary(&fixes, dry_run);
    if !dry_run && !fixes.is_empty() {
        fix::apply_fixes(&fixes)?;
        eval = lint::evaluate(&f)?;
    }
    eval.annotate()?;
    out::report(&f.format, f.out.as_ref(), &eval.outcome, &summary)
}
