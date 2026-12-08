use serde::{Deserialize, Serialize};

use crate::kind::{Bar, Block, Fallback, Fields, Fit, Row, Section, Shown, Stage, Tap, Toned};

listed! { 29: Steps(Steps) = "steps" }
old! { "steps" . "bars" => "a `section` of rows, each with its `bar`", gone: 4 }

words!(StepsStyle { Stepper, Dots });

kind! {
    /// A stepper of named steps with its current one; `style` "dots" draws a compact track of dots (the desktop renderer draws the normal stepper).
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

pub(super) fn current(b: Box<Steps>) -> Block {
    let Some(bars) = b.bars else {
        return Block::Steps(b);
    };
    let row = |bar: Bar| {
        let mut r = Row::new(bar.label.clone()).value(Shown::Text(format!("{}%", bar.value)));
        r.subtitle = bar.sub.clone().map(Toned::Text);
        Block::Row(Box::new(r.bar(bar)))
    };
    let mut s = Section::new(bars.into_iter().map(row).collect::<Vec<_>>());
    s.id = b.id;
    s.header = b.title;
    Block::Section(Box::new(s))
}

pub(super) fn before(_: &mut Fields) {}
