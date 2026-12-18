mod check;
mod eval;
mod inventory;
mod mcp;
mod new;
mod prompt;
mod read;
mod scaffold;
mod setup;
mod skill;
mod theme;
mod version;

use crate::Command;

pub(crate) static COMMANDS: &[Command] = &[
    Command {
        name: "check",
        usage: check::usage,
        run: check::run,
    },
    Command {
        name: "eval",
        usage: eval::usage,
        run: eval::run,
    },
    Command {
        name: "inventory",
        usage: inventory::usage,
        run: inventory::run,
    },
    Command {
        name: "mcp",
        usage: mcp::usage,
        run: mcp::run,
    },
    Command {
        name: "new",
        usage: new::usage,
        run: new::run,
    },
    Command {
        name: "prompt",
        usage: prompt::usage,
        run: prompt::run,
    },
    Command {
        name: "read",
        usage: read::usage,
        run: read::run,
    },
    Command {
        name: "scaffold",
        usage: scaffold::usage,
        run: scaffold::run,
    },
    Command {
        name: "setup",
        usage: setup::usage,
        run: setup::run,
    },
    Command {
        name: "skill",
        usage: skill::usage,
        run: skill::run,
    },
    Command {
        name: "theme",
        usage: theme::usage,
        run: theme::run,
    },
    Command {
        name: "version",
        usage: version::usage,
        run: version::run,
    },
];
