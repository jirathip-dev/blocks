use serde::{Deserialize, Serialize};

use crate::kind::{Bar, Block, Fallback, Stage, Tap};

listed! { 29: Steps(Steps) = "steps" }

words!(StepsStyle { Stepper, Dots });

kind! {
    /// A stepper of named steps with its current one, or progress bars; `style` "dots" draws a compact track of dots (the desktop renderer draws the normal stepper).
    pub struct Steps {
        id: Option<String>,
        title: Option<String>,
        steps: Option<Vec<Stage>>,
        current: Option<String>,
        done: Option<bool>,
        style: Option<StepsStyle>,
        bars: Option<Vec<Bar>>,
        fallback: Option<Fallback>,
    }
}

fn step(id: &str, label: &str, sub: &str) -> Stage {
    Stage {
        id: id.into(),
        label: label.into(),
        sub: Some(sub.into()),
        tap: Some(Tap {
            open: Some(id.into()),
            ..Tap::default()
        }),
    }
}

pub(super) fn sample() -> Vec<Block> {
    vec![Block::Steps(Box::new(
        Steps::new()
            .id("stop")
            .title("Stop 3 of 8")
            .steps(vec![
                step("stop", "Stop", "arrived 09:42"),
                step("lines", "Lines", "6 checked"),
            ])
            .done(true),
    ))]
}
