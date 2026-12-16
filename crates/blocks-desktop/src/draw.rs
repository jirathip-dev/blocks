use blocks_core::tree::Drawn as Way;
use blocks_core::{Block, Chart};
use egui::Ui;

use crate::cx::{Cx, Draw};
use crate::{fallback, island};

mod board;
mod craft;
mod fade;
mod mood;
mod peek;
mod save;
mod settle;
mod stack;
mod trace;

pub(crate) use screen::reopen;

fn either<T>(view: Option<Draw<T>>, x: &T, b: &Block, name: &str, ui: &mut Ui, cx: &mut Cx<'_>) -> Way {
    if let Some(view) = view {
        view(x, ui, cx);
        Way::Native
    } else {
        fallback::draw(b, name, ui, cx);
        Way::Fallback
    }
}

pub(crate) fn full(ui: &mut Ui, cx: &mut Cx<'_>) {
    media::full(ui, cx);
}

macro_rules! switch {
    ($($v:ident => $m:ident,)*) => {
        $(mod $m;)*

        /// The core kinds drawn natively: every `draw/<kind>.rs` with a view, and each drawn form (`tree::FORMS`).
        pub fn kinds() -> Vec<&'static str> {
            let all = [$(($m::DRAW.is_some(), stringify!($m))),*];
            let drawn = all.into_iter().filter_map(|(d, k)| d.then_some(k));
            drawn.chain(["steps-ticks"]).collect()
        }

        pub(crate) fn draw(b: &Block, name: &str, ui: &mut Ui, cx: &mut Cx<'_>) -> Way {
            if matches!(b, Block::Chart(c) if !matches!(**c, Chart::Named(_))) {
                fallback::draw(b, name, ui, cx);
                return Way::Fallback;
            }
            if let Block::Steps(s) = b {
                if s.ticks() {
                    steps::ticks(s, ui, cx);
                    return Way::Native;
                }
            }
            $(if let Block::$v(x) = b {
                return either($m::DRAW, x, b, name, ui, cx);
            })*
            match b {
                Block::App(a) => island::app(a, b, name, ui, cx),
                Block::Island(x) => island::island(x, b, name, ui, cx),
                _ => fallback::draw(b, name, ui, cx),
            }
            Way::Fallback
        }
    };
}

switch! {
    Screen => screen,
    Modal => modal,
    Sheet => sheet,
    Section => section,
    List => list,
    Row => row,
    Card => card,
    Choice => choice,
    Form => form,
    Config => config,
    Secret => secret,
    Run => run,
    Button => button,
    Chips => chips,
    Stat => stat,
    Text => text,
    Images => images,
    Web => web,
    Diff => diff,
    Editor => editor,
    Scene => scene,
    Diagram => diagram,
    Composer => composer,
    Lines => lines,
    Prose => prose,
    Hero => hero,
    Media => media,
    Nav => nav,
    Table => table,
    Filter => filter,
    Steps => steps,
    Toast => toast,
    Chart => chart,
    Pages => pages,
    Import => import,
    Timeline => timeline,
    Message => message,
    Tokens => tokens,
    Tool => tool,
    Sidebar => sidebar,
    Terminal => terminal,
    Alert => alert,
    Skeleton => skeleton,
    Pagination => pagination,
    Tree => tree,
    Command => command,
    Carousel => carousel,
    Toolbar => toolbar,
}
