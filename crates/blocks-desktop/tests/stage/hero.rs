use blocks_core::theme::Style;
use blocks_desktop::{Kit, Look, Stage};
use egui::epaint::Shape;
use serde_json::Value;

use crate::support::run::fixture;

fn style(look: &str) -> Style {
    let path = std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("../../site/looks.json");
    let all: Value = serde_json::from_str(&std::fs::read_to_string(path).unwrap()).unwrap();
    serde_json::from_value(all[look]["style"].clone()).unwrap()
}

fn seen(s: &Shape, text: &str, most: &mut f32) {
    match s {
        Shape::Vec(v) => v.iter().for_each(|s| seen(s, text, most)),
        Shape::Text(t) if t.galley.text() == text => {
            let ink = t.galley.rows.first().and_then(|r| r.visuals.mesh.vertices.first());
            *most = most.max(ink.map_or(0.0, |v| f32::from(v.color.a()) / 255.0));
        }
        _ => {}
    }
}

struct Hero {
    ctx: egui::Context,
    stage: Stage,
    kit: Kit,
}

impl Hero {
    fn new(style: Style, still: bool) -> Self {
        let mut stage = Stage::default();
        stage.set(Some(&serde_json::from_value(fixture("hero.json")).unwrap()));
        let look = Look {
            style: Some(style),
            still,
            ..Look::default()
        };
        Self {
            ctx: egui::Context::default(),
            stage,
            kit: Kit::new(look),
        }
    }

    fn at(&mut self, time: f64) -> [f32; 2] {
        let input = egui::RawInput {
            time: Some(time),
            screen_rect: Some(egui::Rect::from_min_size(egui::Pos2::ZERO, egui::vec2(1440.0, 900.0))),
            ..Default::default()
        };
        let (stage, kit) = (&mut self.stage, &self.kit);
        let mut out = self.ctx.run_ui(input, |ui| {
            stage.show(ui, kit, 0.0);
        });
        out.textures_delta.clear();
        ["Blocks", "One shape, three renderers"].map(|text| {
            let mut most = 0.0_f32;
            out.shapes.iter().for_each(|c| seen(&c.shape, text, &mut most));
            most
        })
    }

    fn done_by(&mut self) -> f64 {
        (0..400)
            .map(|i| f64::from(i) / 100.0)
            .find(|&t| self.at(t).iter().all(|&o| o >= 1.0))
            .unwrap()
    }
}

#[test]
fn under_reduce_motion_each_looks_hero_draws_its_final_frame_on_the_first_pass() {
    for look in ["default", "clean", "terminal", "paper", "playful"] {
        assert_eq!(Hero::new(style(look), true).at(0.0), [1.0; 2], "{look}");
    }
}

#[test]
fn each_looks_hero_enters_title_first_and_ends_whole_on_its_own_motion_and_easing() {
    for look in ["default", "clean", "terminal", "paper", "playful"] {
        let mut h = Hero::new(style(look), false);
        let [title, sub] = h.at(0.0);
        assert!(title < 1.0 && sub <= title, "{look}: {title} {sub}");
        assert_eq!(h.at(5.0), [1.0; 2], "{look}");
    }
    let took = |s: Style| Hero::new(s, false).done_by();
    let mut half = style("default");
    half.motion = style("terminal").motion;
    let (whole, terminal) = (took(style("default")), took(half));
    assert!(
        (terminal - whole / 2.0).abs() <= 0.011,
        "motion 0.5 halves {whole} s: {terminal} s"
    );
    let mut calm = style("default");
    calm.easing = style("paper").easing;
    let mid = |s: Style| {
        let mut h = Hero::new(s, false);
        h.at(0.0);
        h.at(0.1)[0]
    };
    assert!(
        mid(calm.clone()) < mid(style("default")),
        "the calm curve is behind the standard one mid-way"
    );
    assert_eq!(
        Hero::new(style("terminal"), false).at(0.0)[0],
        0.0,
        "terminal moves at 0.5"
    );
}
