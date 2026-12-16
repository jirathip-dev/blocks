#![allow(dead_code, reason = "each test binary uses only some helpers")]

pub(crate) mod run;

use std::path::Path;

use blocks_core::tree::Node;
use blocks_core::Fields;
use blocks_desktop::{Kit, Stage};
use egui::accesskit::TreeUpdate;

pub(crate) fn pass_with(stage: &mut Stage, kit: &Kit, now: f64) -> TreeUpdate {
    let ctx = egui::Context::default();
    ctx.enable_accesskit();
    let mut out = ctx.run_ui(egui::RawInput::default(), |ui| {
        stage.show(ui, kit, now);
    });
    out.textures_delta.clear();
    out.platform_output.accesskit_update.unwrap()
}

pub(crate) fn pass(stage: &mut Stage) -> TreeUpdate {
    pass_with(stage, &Kit::default(), 0.0)
}

pub(crate) fn labels(u: &TreeUpdate) -> Vec<String> {
    u.nodes
        .iter()
        .filter_map(|(_, n)| n.value().map(String::from))
        .collect()
}

pub(crate) fn root() -> std::path::PathBuf {
    Path::new(env!("CARGO_MANIFEST_DIR")).join("../../fixtures")
}

pub(crate) fn json(path: &str) -> serde_json::Value {
    serde_json::from_str(&std::fs::read_to_string(root().join(path)).unwrap()).unwrap()
}

pub(crate) fn every(n: &Node, f: &mut impl FnMut(&Node)) {
    f(n);
    n.children.iter().for_each(|c| every(c, f));
}

pub(crate) fn staged(v: serde_json::Value) -> Stage {
    let mut stage = Stage::default();
    stage.set(Some(&serde_json::from_value(v).unwrap()));
    pass(&mut stage);
    stage
}

pub(crate) fn step(
    ctx: &egui::Context,
    stage: &mut Stage,
    events: Vec<egui::Event>,
) -> (Vec<blocks_desktop::Event>, egui::CursorIcon) {
    let input = egui::RawInput {
        events,
        ..Default::default()
    };
    let mut sent = vec![];
    let mut out = ctx.run_ui(input, |ui| sent = stage.show(ui, &Kit::default(), 0.0));
    out.textures_delta.clear();
    (sent, out.platform_output.cursor_icon)
}

pub(crate) fn centre([x, y, w, h]: [f64; 4]) -> egui::Pos2 {
    let mid = |a: f64, b: f64| egui::emath::Numeric::from_f64(a + b / 2.0);
    egui::pos2(mid(x, w), mid(y, h))
}

pub(crate) fn tap(ctx: &egui::Context, stage: &mut Stage, pos: egui::Pos2) -> Vec<blocks_desktop::Event> {
    let press = |pressed| egui::Event::PointerButton {
        pos,
        button: egui::PointerButton::Primary,
        pressed,
        modifiers: egui::Modifiers::NONE,
    };
    step(ctx, stage, vec![egui::Event::PointerMoved(pos), press(true)]);
    step(ctx, stage, vec![press(false)]).0
}

pub(crate) fn frame(
    ctx: &egui::Context,
    stage: &mut Stage,
    events: Vec<egui::Event>,
) -> (TreeUpdate, Vec<egui::OutputCommand>) {
    let input = egui::RawInput {
        events,
        ..Default::default()
    };
    let mut out = ctx.run_ui(input, |ui| {
        stage.show(ui, &Kit::default(), 0.0);
    });
    out.textures_delta.clear();
    (
        out.platform_output.accesskit_update.unwrap(),
        out.platform_output.commands,
    )
}

pub(crate) fn click(ctx: &egui::Context, stage: &mut Stage, at: egui::accesskit::Rect) -> Vec<egui::OutputCommand> {
    let mid = |a: f64, b: f64| egui::emath::Numeric::from_f64(f64::midpoint(a, b));
    let pos = egui::pos2(mid(at.x0, at.x1), mid(at.y0, at.y1));
    let press = |pressed| egui::Event::PointerButton {
        pos,
        button: egui::PointerButton::Primary,
        pressed,
        modifiers: egui::Modifiers::NONE,
    };
    frame(ctx, stage, vec![egui::Event::PointerMoved(pos), press(true)]);
    frame(ctx, stage, vec![press(false)]).1
}

pub(crate) type Sent = Vec<(String, String, Fields)>;

pub(crate) fn taps_stage(ctx: &egui::Context) -> Stage {
    let mut stage = Stage::default();
    stage.set(Some(&serde_json::from_value(json("blocks/screen-taps.json")).unwrap()));
    tapped(ctx, &mut stage, vec![]);
    stage
}

pub(crate) fn tapped(ctx: &egui::Context, stage: &mut Stage, events: Vec<egui::Event>) -> Sent {
    let input = egui::RawInput {
        events,
        ..Default::default()
    };
    let mut sent = vec![];
    ctx.run_ui(input, |ui| sent = stage.show(ui, &Kit::default(), 0.0))
        .textures_delta
        .clear();
    sent.into_iter()
        .map(|e| match e {
            blocks_desktop::Event::Act(a) => (a.block.unwrap_or_default(), a.action, a.values),
            other => panic!("{other:?}"),
        })
        .collect()
}

pub(crate) fn click_at(ctx: &egui::Context, stage: &mut Stage, pos: egui::Pos2) -> Sent {
    let press = |pressed| egui::Event::PointerButton {
        pos,
        button: egui::PointerButton::Primary,
        pressed,
        modifiers: egui::Modifiers::NONE,
    };
    let mut sent = tapped(ctx, stage, vec![egui::Event::PointerMoved(pos), press(true)]);
    sent.extend(tapped(ctx, stage, vec![press(false)]));
    sent.extend(tapped(ctx, stage, vec![egui::Event::PointerGone]));
    sent
}

pub(crate) fn node_at(update: &TreeUpdate, name: &str) -> egui::Pos2 {
    let b = update
        .nodes
        .iter()
        .find(|(_, n)| n.label() == Some(name))
        .and_then(|(_, n)| n.bounds())
        .unwrap_or_else(|| panic!("no {name}"));
    let mid = |a: f64, b: f64| egui::emath::Numeric::from_f64(f64::midpoint(a, b));
    egui::pos2(mid(b.x0, b.x1), mid(b.y0, b.y1))
}
