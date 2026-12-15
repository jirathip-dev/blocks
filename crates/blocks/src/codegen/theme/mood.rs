use std::collections::BTreeMap;

use serde::Serialize;

use crate::kind::{mood_css, Mood, Pose};

const STEP: f64 = 0.25;

type Sample = [f64; 3];

#[derive(Serialize)]
struct Change {
    was: [f64; 2],
    mood: Mood,
    poses: Vec<Sample>,
}

#[derive(Serialize)]
struct Poses {
    change: Change,
    moods: BTreeMap<String, Vec<Sample>>,
}

fn round(p: Pose) -> [f64; 2] {
    [(p.turn * 1e4).round() / 1e4, (p.lift * 1e4).round() / 1e4]
}

fn samples(pose: impl Fn(f64) -> Pose, beats: u32) -> Vec<Sample> {
    (0..=beats * 4)
        .map(|i| {
            let b = f64::from(i) * STEP;
            let [turn, lift] = round(pose(b));
            [b, turn, lift]
        })
        .collect()
}

fn poses() -> Poses {
    let line = |t: f64| t;
    let moods = [Mood::Idle, Mood::Curious, Mood::Busy, Mood::Happy, Mood::NeedsYou];
    let was = Pose {
        turn: -10.0,
        lift: -0.25,
    };
    Poses {
        change: Change {
            was: round(was),
            mood: Mood::Busy,
            poses: samples(|b| Mood::Busy.after(was, b, line), 12),
        },
        moods: moods
            .iter()
            .map(|m| (m.word(), samples(|b| m.pose(b, line), 24)))
            .collect(),
    }
}

pub(in crate::codegen) fn files(_: &std::path::Path, _: &serde_json::Value) -> std::io::Result<super::Files> {
    let poses = serde_json::to_string_pretty(&poses())?;
    Ok(vec![
        ("web/src/css/kind/mood.css".into(), mood_css()),
        ("fixtures/mood/poses.json".into(), poses + "\n"),
    ])
}
