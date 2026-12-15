use serde::{Deserialize, Serialize};

words!(Mood {
    Idle,
    Curious,
    Busy,
    Happy,
    NeedsYou,
});

/// An avatar's pose: a turn in degrees about its bottom centre and a lift in rises, up negative.
#[derive(Clone, Copy, Debug, Default, PartialEq, Serialize, Deserialize)]
pub struct Pose {
    pub turn: f64,
    pub lift: f64,
}

struct Key(f64, f64, f64);

const REST: Pose = Pose { turn: 0.0, lift: 0.0 };

/// The beats a changed avatar takes to ease back to rest before its new mood plays.
pub const BACK: f64 = 2.0;

const CURIOUS: [Key; 7] = [
    Key(0.0, 0.0, 0.0),
    Key(8.0, -10.0, -0.25),
    Key(44.0, -10.0, -0.25),
    Key(52.0, 7.0, -0.25),
    Key(88.0, 7.0, -0.25),
    Key(96.0, 0.0, 0.0),
    Key(100.0, 0.0, 0.0),
];
const BUSY: [Key; 6] = [
    Key(0.0, 0.0, 0.0),
    Key(12.5, 16.0, 0.5),
    Key(25.0, 0.0, 0.0),
    Key(37.5, 16.0, 0.5),
    Key(50.0, 0.0, 0.0),
    Key(100.0, 0.0, 0.0),
];
const HAPPY: [Key; 7] = [
    Key(0.0, 0.0, 0.0),
    Key(16.6, 0.0, -1.5),
    Key(33.3, 0.0, 0.0),
    Key(50.0, 0.0, -1.0),
    Key(66.6, 0.0, 0.0),
    Key(83.3, 0.0, -0.5),
    Key(100.0, 0.0, 0.0),
];
const NEEDS: [Key; 7] = [
    Key(0.0, 0.0, 0.0),
    Key(4.0, -6.0, 0.0),
    Key(8.0, 6.0, 0.0),
    Key(12.0, -4.0, 0.0),
    Key(16.0, 3.0, 0.0),
    Key(20.0, 0.0, 0.0),
    Key(100.0, 0.0, 0.0),
];

impl Mood {
    fn table(&self) -> Option<(&'static [Key], f64, bool)> {
        match self {
            Self::Curious => Some((&CURIOUS, 20.0, true)),
            Self::Busy => Some((&BUSY, 8.0, true)),
            Self::Happy => Some((&HAPPY, 6.0, false)),
            Self::NeedsYou => Some((&NEEDS, 20.0, true)),
            Self::Idle | Self::Other(_) => None,
        }
    }

    /// The pose `beats` after the mood started, each segment between keyframes run on `ease`.
    pub fn pose(&self, beats: f64, ease: impl Fn(f64) -> f64) -> Pose {
        let Some((keys, length, loops)) = self.table() else {
            return REST;
        };
        let k = beats.max(0.0) / length;
        let at = if loops { k.fract() } else { k.min(1.0) } * 100.0;
        let pair = keys.windows(2).find_map(|w| match w {
            [a, b] if at <= b.0 => Some((a, b)),
            _ => None,
        });
        let Some((a, b)) = pair else {
            return REST;
        };
        let t = ease(((at - a.0) / (b.0 - a.0)).clamp(0.0, 1.0));
        Pose {
            turn: a.1 + (b.1 - a.1) * t,
            lift: a.2 + (b.2 - a.2) * t,
        }
    }

    /// The pose `beats` after the avatar changed to this mood from `was`: it eases back to rest over `BACK` beats, then plays.
    pub fn after(&self, was: Pose, beats: f64, ease: impl Fn(f64) -> f64) -> Pose {
        if beats >= BACK {
            return self.pose(beats - BACK, ease);
        }
        let t = 1.0 - ease((beats / BACK).clamp(0.0, 1.0));
        Pose {
            turn: was.turn * t,
            lift: was.lift * t,
        }
    }

    /// Whether the avatar still moves `beats` after the mood started: a loop always, `happy` till its hops end, `idle` never.
    #[must_use]
    pub fn moves(&self, beats: f64) -> bool {
        self.table().is_some_and(|(_, length, loops)| loops || beats < length)
    }

    /// The mood's wire word, as `data-mood` carries it.
    #[must_use]
    pub fn word(&self) -> String {
        serde_json::to_value(self)
            .ok()
            .and_then(|v| v.as_str().map(str::to_owned))
            .unwrap_or_default()
    }

    /// Whether the mood is spoken with the name: only `needs-you`, since it asks for the owner.
    #[must_use]
    pub fn said(&self) -> bool {
        matches!(self, Self::NeedsYou)
    }
}

fn num(n: f64) -> String {
    let s = format!("{n:.3}");
    let s = s.trim_end_matches('0').trim_end_matches('.');
    if s == "-0" {
        "0".into()
    } else {
        s.into()
    }
}

fn frame(turn: f64, lift: f64) -> String {
    match (turn == 0.0, lift == 0.0) {
        (true, true) => "none".into(),
        (false, true) => format!("rotate({}deg)", num(turn)),
        (true, false) => format!("translateY(calc(var(--lift) * {}))", num(lift)),
        (false, false) => format!("rotate({}deg) translateY(calc(var(--lift) * {}))", num(turn), num(lift)),
    }
}

const FACES: &str = ":is(.mav,.gav,.b-avatar)";

/// The moods as CSS: each face's `data-mood` plays its generated keyframes on the look's beat, ease and rise, eases back first when it carries `data-chg`, and rests under Reduce Motion.
#[must_use]
pub fn css() -> String {
    let mut out = format!(
        "{FACES}[data-mood]{{--beat:calc(var(--settle) * var(--motion,1));--lift:var(--rise);transform-origin:bottom;animation:var(--m) calc(var(--beat) * var(--beats)) var(--ease) var(--at,0s) var(--times) forwards}}\n\
         {FACES}[data-mood][data-chg]{{animation:mood-back calc(var(--beat) * {back}) var(--ease) var(--at,0s) both,var(--m) calc(var(--beat) * var(--beats)) var(--ease) calc(var(--beat) * {back} + var(--at,0s)) var(--times) forwards}}\n\
         .b-avatar[data-mood]{{--lift:calc(var(--rise) / 2)}}\n\
         {FACES}[data-mood=idle]{{--m:mood-rest;--beats:{back};--times:1}}\n\
         {FACES}[data-mood=needs-you]{{box-shadow:0 0 0 calc(var(--ring) / 2) var(--bg),0 0 0 calc(var(--ring) * 1.5) var(--a)}}\n\
         .msgs:has([data-mood]){{padding:var(--s2);margin:calc(-1 * var(--s2))}}\n\
         @keyframes mood-rest{{to{{transform:none}}}}\n\
         @keyframes mood-back{{from{{transform:var(--was,none)}}to{{transform:none}}}}\n",
        back = num(BACK),
    );
    for mood in [Mood::Curious, Mood::Busy, Mood::Happy, Mood::NeedsYou] {
        let Some((keys, length, loops)) = mood.table() else {
            continue;
        };
        let name = mood.word();
        let times = if loops { "infinite" } else { "1" };
        let frames: String = keys
            .iter()
            .map(|k| format!("{}%{{transform:{}}}", num(k.0), frame(k.1, k.2)))
            .collect();
        out.push_str(&format!(
            "{FACES}[data-mood={name}]{{--m:mood-{name};--beats:{};--times:{times}}}\n@keyframes mood-{name}{{{frames}}}\n",
            num(length)
        ));
    }
    out.push_str(&format!(
        "@media (prefers-reduced-motion:reduce){{{FACES}[data-mood]{{animation:none}}}}\n"
    ));
    out
}
