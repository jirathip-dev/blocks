mod cmd;
mod common;

mod gen {
    pub(crate) mod skill;
}

use std::io::Write as _;
use std::process::ExitCode;

pub(crate) struct Command {
    pub name: &'static str,
    pub usage: fn() -> String,
    pub run: fn(&[String]) -> Result<bool, String>,
}

/// `blocks <command>`: each command is a file in `src/cmd/`, `blocks --help` lists them; exit 0 ok, 1 a finding, 2 a broken setup.
pub fn main() -> ExitCode {
    let args: Vec<String> = std::env::args().skip(1).collect();
    match run(&args) {
        Ok(true) => ExitCode::SUCCESS,
        Ok(false) => ExitCode::from(1),
        Err(e) => {
            if writeln!(std::io::stderr(), "blocks: {e}").is_err() {
                return ExitCode::from(3);
            }
            ExitCode::from(2)
        }
    }
}

fn usage() -> String {
    let all: Vec<String> = cmd::COMMANDS.iter().map(|c| (c.usage)()).collect();
    format!("usage: {}", all.join(" | "))
}

fn run(args: &[String]) -> Result<bool, String> {
    let Some((name, rest)) = args.split_first() else {
        return Err(usage());
    };
    if name == "--help" || name == "-h" {
        return common::out::write(None, &format!("{}\n", usage())).map(|()| true);
    }
    let command = cmd::COMMANDS.iter().find(|c| c.name == name).ok_or_else(usage)?;
    (command.run)(rest)
}
