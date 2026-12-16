use serde::{Deserialize, Serialize};

/// The gesture words: each is the name of a field on the kinds that take it.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Word {
    Reorder,
    Move,
    Stretch,
    Edit,
    Draw,
    Remove,
}

impl Word {
    /// Every word, as the field names a block declares its gestures under.
    pub const ALL: [&'static str; 6] = ["reorder", "move", "stretch", "edit", "draw", "remove"];
}

/// Where one item's gesture is.
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(tag = "at", rename_all = "lowercase")]
pub enum Phase<C> {
    Idle,
    Pressed,
    Dragging,
    Previewing { c: C },
    Sent { c: C },
    Confirmed,
    Refused { why: String },
}

/// What happens to it.
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(tag = "on", rename_all = "lowercase")]
pub enum Event<C> {
    Press,
    Move { c: Option<C> },
    Release,
    Cancel,
    Answer { ok: bool, why: Option<String> },
    Settled,
}

/// What the renderer must do after a step, besides drawing the phase.
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Effect<C> {
    Tap,
    Send(C),
}

/// One step: total, no clock, no I/O. `start` is the item as the data has it.
pub fn step<C: Clone + PartialEq>(phase: Phase<C>, event: Event<C>, start: &C) -> (Phase<C>, Option<Effect<C>>) {
    match (phase, event) {
        (Phase::Idle, Event::Press) => (Phase::Pressed, None),
        (Phase::Pressed, Event::Release) => (Phase::Idle, Some(Effect::Tap)),
        (Phase::Pressed | Phase::Dragging | Phase::Previewing { .. }, Event::Move { c: Some(c) }) => {
            (Phase::Previewing { c }, None)
        }
        (Phase::Pressed | Phase::Dragging | Phase::Previewing { .. }, Event::Move { c: None }) => {
            (Phase::Dragging, None)
        }
        (Phase::Pressed | Phase::Dragging | Phase::Previewing { .. }, Event::Cancel)
        | (Phase::Dragging, Event::Release)
        | (Phase::Confirmed | Phase::Refused { .. }, Event::Settled) => (Phase::Idle, None),
        (Phase::Previewing { c }, Event::Release) if &c == start => (Phase::Idle, None),
        (Phase::Previewing { c }, Event::Release) => (Phase::Sent { c: c.clone() }, Some(Effect::Send(c))),
        (Phase::Sent { .. }, Event::Answer { ok: true, .. }) => (Phase::Confirmed, None),
        (Phase::Sent { .. }, Event::Answer { ok: false, why }) => (
            Phase::Refused {
                why: why.unwrap_or_default(),
            },
            None,
        ),
        (phase, _) => (phase, None),
    }
}

/// A direction a key or a named accessibility action nudges in.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Dir {
    Left,
    Right,
    Up,
    Down,
}

/// A nudge by a key or a named accessibility action; `big` is Shift's.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
pub struct Nudge {
    pub dir: Dir,
    #[serde(default)]
    pub big: bool,
}

/// What a kind that takes gestures answers; no pixels, no time.
pub trait Rules {
    type Grab;
    type Reach;
    type Change: Clone + PartialEq + Serialize;

    fn word(&self, grab: &Self::Grab) -> Option<Word>;
    fn start(&self, grab: &Self::Grab) -> Option<Self::Change>;
    fn candidate(&self, grab: &Self::Grab, reach: &Self::Reach) -> Option<Self::Change>;
    fn nudge(&self, grab: &Self::Grab, from: &Self::Change, by: Nudge) -> Option<Self::Change>;
    fn steps(&self, grab: &Self::Grab) -> Vec<(String, Nudge)>;
    fn says(&self, grab: &Self::Grab, change: &Self::Change) -> String;
}

#[cfg(kani)]
mod proofs {
    use super::*;

    fn any_phase() -> Phase<u8> {
        match kani::any::<u8>() % 7 {
            0 => Phase::Idle,
            1 => Phase::Pressed,
            2 => Phase::Dragging,
            3 => Phase::Previewing { c: kani::any() },
            4 => Phase::Sent { c: kani::any() },
            5 => Phase::Confirmed,
            _ => Phase::Refused { why: String::new() },
        }
    }

    fn any_event() -> Event<u8> {
        match kani::any::<u8>() % 6 {
            0 => Event::Press,
            1 => Event::Move {
                c: if kani::any() { Some(kani::any()) } else { None },
            },
            2 => Event::Release,
            3 => Event::Cancel,
            4 => Event::Answer {
                ok: kani::any(),
                why: None,
            },
            _ => Event::Settled,
        }
    }

    #[kani::proof]
    #[kani::unwind(4)]
    fn step_invariants() {
        let phase = any_phase();
        let event = any_event();
        let start: u8 = kani::any();
        let sent_val = match phase {
            Phase::Sent { c } => Some(c),
            _ => None,
        };
        let was_active = matches!(phase, Phase::Pressed | Phase::Dragging | Phase::Previewing { .. });
        let was_pressed = matches!(phase, Phase::Pressed);
        let preview_val = match phase {
            Phase::Previewing { c } => Some(c),
            _ => None,
        };
        let is_release = matches!(event, Event::Release);
        let is_cancel = matches!(event, Event::Cancel);
        let is_answer = matches!(event, Event::Answer { .. });

        let (next, effect) = step(phase, event, &start);

        if let Some(Effect::Send(sent)) = effect {
            assert!(is_release);
            assert_eq!(preview_val, Some(sent));
            assert_ne!(sent, start);
            assert!(matches!(next, Phase::Sent { c } if c == sent));
        }
        if matches!(effect, Some(Effect::Tap)) {
            assert!(was_pressed && is_release);
            assert!(matches!(next, Phase::Idle));
        }
        if let Some(c) = preview_val {
            if is_release && c == start {
                assert!(matches!(next, Phase::Idle));
                assert!(effect.is_none());
            }
        }
        if was_active && is_cancel {
            assert!(matches!(next, Phase::Idle));
            assert!(effect.is_none());
        }
        if let Some(orig_c) = sent_val {
            if !is_answer {
                assert!(matches!(next, Phase::Sent { c } if c == orig_c));
                assert!(effect.is_none());
            }
        }
    }
}
