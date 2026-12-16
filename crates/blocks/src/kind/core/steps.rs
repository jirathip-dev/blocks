mod play;

use serde::{Deserialize, Serialize};

pub(crate) use play::StoryRefs;
pub use play::{StoryCaption, StorySet, StoryStep, Storyline};

use crate::kind::{Bar, Block, Fallback, Fields, Fit, Row, Section, Shown, Stage, Tap, Tone, Toned};

listed! { 29: Steps(Steps) = "steps" }
old! { "steps" . "bars" => "a `section` of rows, each with its `bar`", gone: 4 }

words!(StepsStyle { Stepper, Dots, Ticks, Play });

wire! {
    /// One tick of a `ticks` strip: its label, tone, a meta line for its hint, whether it is the current one, and a tap.
    pub struct StepsTick {
        label: String,
        tone: Option<Tone>,
        meta: Option<String>,
        current: Option<bool>,
        tap: Option<Tap>,
    }
}

kind! {
    /// A stepper of named steps with its current one; `style` "dots" draws a compact track of dots (the desktop renderer draws the normal stepper); `style` "ticks" draws `items` as a strip of status ticks, oldest first (an uptime bar, a run history or a compact stage strip) under `title`, `summary` and `tone`, between `from` and `to`: with no tap on any tick the strip is one group read by arrow keys and scrub, else each tick is a button; `style` "play" plays a scripted demo named `title`: chips pick one of its `stories`, each step shows and hides blocks by id anywhere on the screen (a device's too) and the blocks it adds rise in; `captions` jump to their step and the current one is lit; it plays once on screen (`repeat` goes round again), any tap or key stops that and a tap on its `blocks` steps on; with Reduce Motion or no script it shows the first story's last step; it needs an `id`, which holds its step in local state.
    pub struct Steps {
        id: Option<String>,
        title: Option<String>,
        steps: Option<Vec<Stage>>,
        current: Option<String>,
        done: Option<bool>,
        style: Option<StepsStyle>,
        bars: Option<Vec<Bar>>,
        fallback: Option<Fallback>,
        items: Option<Vec<StepsTick>>,
        summary: Option<String>,
        tone: Option<Tone>,
        from: Option<String>,
        to: Option<String>,
        compact: Option<bool>,
        empty: Option<String>,
        stories: Option<Vec<Storyline>>,
        captions: Option<Vec<StoryCaption>>,
        repeat: Option<bool>,
        blocks: Option<Vec<Block>>,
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

fn day(n: u32) -> StepsTick {
    let (tone, meta) = match n {
        11 => (Tone::Warn, "Degraded · 14 min slow responses"),
        19 => (Tone::Bad, "Outage · 6 min down"),
        26 => (Tone::Warn, "Degraded · 3 min slow responses"),
        _ => (Tone::Ok, "Operational · 100%"),
    };
    StepsTick {
        label: format!("Day {n}"),
        tone: Some(tone),
        meta: Some(meta.into()),
        current: (n == 30).then_some(true),
        tap: None,
    }
}

fn run(n: u32, tone: Tone, meta: &str) -> StepsTick {
    StepsTick {
        label: format!("Run #{n}"),
        tone: Some(tone),
        meta: Some(meta.into()),
        current: (n == 1188).then_some(true),
        tap: Some(Tap {
            open: Some(format!("#run-{n}")),
            ..Tap::default()
        }),
    }
}

fn stage(label: &str, tone: Tone) -> StepsTick {
    StepsTick {
        label: label.into(),
        tone: Some(tone),
        ..StepsTick::default()
    }
}

fn ticks() -> Vec<Block> {
    let strip = |id: &str, title: &str, items: Vec<StepsTick>| {
        Steps::new().id(id).title(title).style(StepsStyle::Ticks).items(items)
    };
    let uptime = strip("uptime", "API uptime", (1..=30).map(day).collect())
        .summary("99.94% uptime")
        .tone(Tone::Ok)
        .from("30 days ago")
        .to("Today");
    let runs = strip(
        "gates",
        "CI gate runs",
        vec![
            run(1181, Tone::Ok, "passed · 4m 12s"),
            run(1182, Tone::Ok, "passed · 4m 03s"),
            run(1183, Tone::Bad, "failed · clippy"),
            run(1184, Tone::Ok, "passed · 4m 20s"),
            run(1185, Tone::Ok, "passed · 4m 08s"),
            run(1186, Tone::Warn, "flaky · 1 retry"),
            run(1187, Tone::Ok, "passed · 4m 01s"),
            run(1188, Tone::Working, "running · 2m in"),
        ],
    )
    .summary("7 of 8 passed");
    let stages = strip(
        "stages",
        "#1138 stages",
        vec![
            stage("impl", Tone::Done),
            stage("review", Tone::Working),
            stage("verify", Tone::Idle),
            stage("merge", Tone::Idle),
        ],
    )
    .compact(true);
    [uptime, runs, stages].into_iter().map(|t| Block::Steps(Box::new(t))).collect()
}

pub(super) fn sample() -> Vec<Block> {
    let mut out = vec![Block::Steps(Box::new(
        Steps::new()
            .id("stop")
            .title("Stop 3 of 8")
            .steps(vec![
                step("stop", "Stop", "arrived 09:42"),
                step("lines", "Lines", "6 checked"),
            ])
            .done(true),
    ))];
    out.extend(ticks());
    out.push(play::sample());
    out
}

impl Steps {
    /// Whether it draws as a strip of status ticks.
    #[must_use]
    pub fn ticks(&self) -> bool {
        self.style == Some(StepsStyle::Ticks)
    }

    /// The ticks of a `ticks` strip, oldest first.
    #[must_use]
    pub fn tick_items(&self) -> &[StepsTick] {
        self.items.as_deref().unwrap_or_default()
    }

    /// Whether any tick has a tap: then each tick is a button, else the strip is one group.
    #[must_use]
    pub fn tappable(&self) -> bool {
        self.tick_items().iter().any(|i| i.tap.is_some())
    }

    /// The text a strip with no ticks shows.
    #[must_use]
    pub fn empty_text(&self) -> &str {
        self.empty.as_deref().filter(|s| !s.trim().is_empty()).unwrap_or(EMPTY)
    }

    /// The strip's accessible name: its title, else "Status tracker".
    #[must_use]
    pub fn name(&self) -> &str {
        self.title.as_deref().filter(|s| !s.trim().is_empty()).unwrap_or("Status tracker")
    }

    fn unfit_ticks(&self) -> Option<String> {
        if self.steps.is_some() || self.bars.is_some() {
            return Some("a ticks strip with steps or bars".into());
        }
        let blank = self.tick_items().iter().position(|i| i.label.trim().is_empty());
        blank.map(|n| format!("tick {n} has no label"))
    }

    fn unfit(&self) -> Option<String> {
        if self.plays() {
            return self.unfit_play();
        }
        if self.ticks() {
            return self.unfit_ticks();
        }
        if self.items.is_some() {
            return Some("`items` on a steps block whose style is not ticks".into());
        }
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

impl StepsTick {
    /// What the tick's hint and readout say: `label`, then ` · meta` when set.
    #[must_use]
    pub fn reading(&self) -> String {
        match self.meta.as_deref().filter(|m| !m.is_empty()) {
            Some(m) => format!("{} · {m}", self.label),
            None => self.label.clone(),
        }
    }
}

const EMPTY: &str = "No status history";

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
