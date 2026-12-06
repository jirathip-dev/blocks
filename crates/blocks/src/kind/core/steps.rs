use serde::{Deserialize, Serialize};

use crate::kind::{Bar, Block, Fallback, Fit, Stage, Tap};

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

impl Steps {
    fn unfit(&self) -> Option<String> {
        let steps = self.steps.as_deref().unwrap_or_default();
        let at = self.current.as_ref().map(|c| steps.iter().any(|x| &x.id == c));
        if steps.is_empty() {
            return None;
        }
        let why = match (self.bars.is_some(), at, self.done == Some(true)) {
            (true, ..) => "a steps block with both steps and bars",
            (false, Some(false), _) => "a stepper whose current names no step",
            (false, Some(true), true) => "a stepper both done and at a current step",
            (false, None, false) => "a stepper with neither a current step nor done",
            (false, Some(true), false) | (false, None, true) => return None,
        };
        Some(why.into())
    }
}

impl Fit for Steps {
    const UNFIT: Option<fn(&Self) -> Option<String>> = Some(Self::unfit);
}
