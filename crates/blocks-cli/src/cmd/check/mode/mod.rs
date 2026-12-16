mod app;
mod contract;
mod fix;
mod hook;
mod replay;
mod shot;
mod stress;
mod visual;

use super::Mode;

pub(super) static MODES: &[Mode] = &[
    Mode {
        trigger: app::TRIGGER,
        takes: app::TAKES,
        usage: app::USAGE,
        run: app::run,
    },
    Mode {
        trigger: contract::TRIGGER,
        takes: contract::TAKES,
        usage: contract::USAGE,
        run: contract::run,
    },
    Mode {
        trigger: fix::TRIGGER,
        takes: fix::TAKES,
        usage: fix::USAGE,
        run: fix::run,
    },
    Mode {
        trigger: hook::TRIGGER,
        takes: hook::TAKES,
        usage: hook::USAGE,
        run: hook::run,
    },
    Mode {
        trigger: replay::TRIGGER,
        takes: replay::TAKES,
        usage: replay::USAGE,
        run: replay::run,
    },
    Mode {
        trigger: shot::TRIGGER,
        takes: shot::TAKES,
        usage: shot::USAGE,
        run: shot::run,
    },
    Mode {
        trigger: stress::TRIGGER,
        takes: stress::TAKES,
        usage: stress::USAGE,
        run: stress::run,
    },
    Mode {
        trigger: visual::TRIGGER,
        takes: visual::TAKES,
        usage: visual::USAGE,
        run: visual::run,
    },
];
