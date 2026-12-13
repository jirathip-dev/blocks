use super::{
    Act, Block, Field, Fields, Figure, Gesture, Label, Person, SectionFold, Text, TextField, TimeBar, TimeRow,
    Timeline, TimelineFold, Tone,
};

pub(super) fn text(id: &str, markdown: &str) -> Block {
    Block::Text(Box::new(Text::new().id(id).markdown(markdown)))
}

pub(super) fn stack(names: &[&str]) -> Figure {
    let avatars = names.iter().map(|n| Person {
        name: (*n).into(),
        ..Person::default()
    });
    Figure {
        avatars: Some(avatars.collect()),
        ..Figure::default()
    }
}

pub(super) fn field(name: &str, label: &str) -> Field {
    TextField::new(name).label(label).into()
}

fn flag(text: &str, tone: Tone, glyph: Option<&str>) -> Label {
    Label {
        text: text.into(),
        tone: Some(tone),
        glyph: glyph.map(Into::into),
        ..Label::default()
    }
}

fn track_act(label: &str, icon: &str, action: &str, row: &str, tone: Option<Tone>) -> Act {
    Act {
        label: label.into(),
        icon: (!icon.is_empty()).then(|| icon.into()),
        action: Some(action.into()),
        values: Some(Fields::from_iter([("row".into(), row.into())])),
        tone,
        ..Act::default()
    }
}

fn job_actions(row: &str, full: bool) -> Vec<Act> {
    let mut out = vec![
        track_act("Assign", "user", "assign", row, None),
        track_act("Gear", "gear", "gear", row, None),
        track_act("Notes", "chat", "notes", row, None),
    ];
    if full {
        out.insert(1, track_act("Products", "grid", "products", row, None));
    }
    out.push(Act {
        label: "More".into(),
        menu: Some(vec![
            track_act("Move whole job", "", "move-job", row, None),
            track_act("Cancel job", "", "cancel-job", row, Some(Tone::Bad)),
        ]),
        ..Act::default()
    });
    out
}

fn fold_bar(id: &str, start: &str, end: &str, label: &str, tone: Option<Tone>) -> TimeBar {
    TimeBar {
        id: id.into(),
        start: start.into(),
        end: end.into(),
        label: Some(label.into()),
        tone,
        ..TimeBar::default()
    }
}

fn fold_gesture(action: &str) -> Gesture {
    Gesture {
        action: action.into(),
        name: "bar".into(),
        enabled: None,
    }
}

fn fold_closed_parent() -> TimeRow {
    TimeRow {
        id: "j1".into(),
        title: "Tower A".into(),
        subtitle: Some("Crew 1".into()),
        flags: Some(vec![
            flag("On track", Tone::Ok, Some("✓")),
            flag("3 crew", Tone::Mute, None),
        ]),
        actions: Some(job_actions("j1", false)),
        bars: vec![fold_bar("f10", "2026-12-01", "2026-12-09", "Tower A", Some(Tone::Ok))],
        children: Some(vec![
            TimeRow {
                id: "j1-act".into(),
                title: "Activities".into(),
                subtitle: Some("2 tasks".into()),
                moves: Some(fold_gesture("move-activity")),
                stretch: Some(fold_gesture("stretch-activity")),
                bars: vec![
                    fold_bar("f11", "2026-12-01", "2026-12-06", "Formwork", Some(Tone::Ok)),
                    fold_bar("f12", "2026-12-09", "2026-12-14", "Pour", None),
                ],
                ..TimeRow::default()
            },
            TimeRow {
                id: "j1-crew".into(),
                title: "Crew".into(),
                subtitle: Some("3 assigned".into()),
                draw: Some(fold_gesture("draw-crew")),
                bars: vec![fold_bar(
                    "f13",
                    "2026-12-01",
                    "2026-12-09",
                    "Lead fitter",
                    Some(Tone::Info),
                )],
                ..TimeRow::default()
            },
        ]),
        ..TimeRow::default()
    }
}

fn fold_open_parent() -> TimeRow {
    TimeRow {
        id: "j2".into(),
        title: "Marlow Flats".into(),
        subtitle: Some("Crew 3 · behind".into()),
        flags: Some(vec![
            flag("Behind", Tone::Warn, Some("!")),
            flag("No permit", Tone::Bad, Some("✕")),
        ]),
        fold: Some(SectionFold { open: true }),
        actions: Some(job_actions("j2", true)),
        bars: vec![fold_bar(
            "f20",
            "2026-12-02",
            "2026-12-14",
            "Marlow flats",
            Some(Tone::Warn),
        )],
        children: Some(vec![
            TimeRow {
                id: "j2-act".into(),
                title: "Activities".into(),
                subtitle: Some("2 tasks".into()),
                moves: Some(fold_gesture("move-activity")),
                stretch: Some(fold_gesture("stretch-activity")),
                bars: vec![
                    fold_bar("f21", "2026-12-01", "2026-12-07", "Brickwork", Some(Tone::Warn)),
                    fold_bar("f22", "2026-12-09", "2026-12-14", "Inspect", None),
                ],
                ..TimeRow::default()
            },
            TimeRow {
                id: "j2-crew".into(),
                title: "Crew".into(),
                subtitle: Some("4 assigned".into()),
                moves: Some(fold_gesture("move-crew")),
                draw: Some(fold_gesture("draw-crew")),
                bars: vec![fold_bar("f23", "2026-12-03", "2026-12-11", "Masons", Some(Tone::Info))],
                ..TimeRow::default()
            },
            TimeRow {
                id: "j2-del".into(),
                title: "Deliveries".into(),
                subtitle: Some("2 drops".into()),
                moves: Some(fold_gesture("move-delivery")),
                bars: vec![
                    fold_bar("f24", "2026-12-01", "2026-12-04", "Blocks", Some(Tone::Accent)),
                    fold_bar("f25", "2026-12-08", "2026-12-11", "Mortar", Some(Tone::Accent)),
                ],
                ..TimeRow::default()
            },
        ]),
        ..TimeRow::default()
    }
}

pub(super) fn fold_timeline() -> Block {
    let flat = TimeRow {
        id: "j3".into(),
        title: "Quayside car park".into(),
        subtitle: Some("Crew 4".into()),
        flags: Some(vec![flag("Scheduled", Tone::Info, None)]),
        actions: Some(vec![
            track_act("Assign", "user", "assign", "j3", None),
            track_act("Notes", "chat", "notes", "j3", None),
        ]),
        bars: vec![fold_bar("f30", "2026-12-08", "2026-12-14", "Resurface", None)],
        ..TimeRow::default()
    };
    let off = ["05", "06", "12", "13"].map(|d| format!("2026-12-{d}"));
    Block::Timeline(Box::new(
        Timeline::new(
            "2026-12-01",
            "2026-12-14",
            vec![fold_closed_parent(), fold_open_parent(), flat],
        )
        .id("fold")
        .title("Jobs")
        .fold(TimelineFold::One)
        .off(off.to_vec()),
    ))
}

/// One typed sample per kind, keyed by its `type` (a table has two); `fixtures/blocks` is written from them.
pub fn samples() -> Vec<(&'static str, Block)> {
    let kind = |b: &Block| {
        let v = serde_json::to_value(b).ok()?;
        let t = v.get("type")?.as_str()?.to_string();
        Block::KINDS.iter().copied().find(|k| *k == t)
    };
    super::core::samples()
        .into_iter()
        .filter_map(|b| Some((kind(&b)?, b)))
        .collect()
}

/// Each sample with its fixture name: its kind, or `kind-id` for a kind's later samples.
pub fn fixtures() -> Vec<(String, Block)> {
    let mut seen: Vec<&str> = vec![];
    let mut out = vec![];
    for (kind, b) in samples() {
        let name = match b.id() {
            Some(id) if seen.contains(&kind) => format!("{kind}-{id}"),
            _ => kind.to_string(),
        };
        seen.push(kind);
        out.push((name, b));
    }
    out
}
