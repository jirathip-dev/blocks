use std::collections::BTreeSet;
use std::path::Path;

use blocks_core::theme::{Mode, Pinned, Scale, Style};
use blocks_core::{Block, Screen, Text};
use blocks_desktop::{Kit, Look, Stage, BOLD_FAMILY};
use egui::epaint::text::Glyph;
use egui::{Color32, FontData, FontDefinitions, FontFamily, FontId, RawInput, Shape};

fn ratio(g: &Glyph) -> f32 {
    g.font_face_ascent / g.font_face_height
}

fn drawn(screen: &Block, kit: &Kit) -> (Vec<(char, f32)>, f32) {
    let ctx = egui::Context::default();
    let mut stage = Stage::default();
    stage.set(Some(screen));
    let (mut out, mut bundled) = (vec![], 0.0);
    for _ in 0..3 {
        let mut full = ctx.run_ui(RawInput::default(), |ui| {
            stage.show(ui, kit, 0.0);
            let g = ui.fonts_mut(|f| f.layout_no_wrap("A".into(), FontId::proportional(13.0), Color32::BLACK));
            bundled = ratio(&g.rows[0].row.glyphs[0]);
        });
        full.textures_delta.clear();
        out = full
            .shapes
            .iter()
            .filter_map(|c| match &c.shape {
                Shape::Text(t) => Some(t.galley.clone()),
                _ => None,
            })
            .flat_map(|g| g.rows.iter().flat_map(|r| r.row.glyphs.clone()).collect::<Vec<_>>())
            .filter(|x| !x.chr.is_whitespace())
            .map(|x| (x.chr, ratio(&x)))
            .collect();
    }
    (out, bundled)
}

fn kit(faces: Vec<FontData>) -> Kit {
    Kit::new(Look {
        faces,
        still: true,
        ..Look::default()
    })
}

#[test]
fn an_app_face_draws_every_kinds_text_and_without_one_the_bundled_face_does() {
    let hack = FontDefinitions::default().font_data["Hack"].as_ref().clone();
    let face = kit(vec![hack]);
    let near = |a: f32, b: f32| (a - b).abs() < 0.005;
    let dir = Path::new(env!("CARGO_MANIFEST_DIR")).join("../../fixtures/blocks");
    let (mut kinds, mut bare_bundled, mut wrong) = (BTreeSet::new(), 0, vec![]);
    for e in std::fs::read_dir(dir).unwrap() {
        let p = e.unwrap().path();
        let screen: Block = serde_json::from_str(&std::fs::read_to_string(&p).unwrap()).unwrap();
        let (bare, bundled) = drawn(&screen, &kit(vec![]));
        let (with, _) = drawn(&screen, &face);
        let name = p.file_stem().unwrap().to_string_lossy().into_owned();
        if !with.is_empty() {
            kinds.insert(name.clone());
        }
        bare_bundled += bare.iter().filter(|(_, r)| near(*r, bundled)).count();
        wrong.extend(
            with.into_iter()
                .filter(|(_, r)| near(*r, bundled))
                .map(|g| (name.clone(), g)),
        );
    }
    assert!(kinds.len() > 30, "{kinds:?}");
    assert!(bare_bundled > 100, "{bare_bundled}");
    assert!(
        wrong.is_empty(),
        "drawn in the bundled face: {:?}",
        &wrong[..wrong.len().min(20)]
    );
}

fn token(css: &str, name: &str) -> f32 {
    let at = css.find(&format!("{name}:")).unwrap() + name.len() + 1;
    css[at..].split("px").next().unwrap().parse().unwrap()
}

#[test]
fn sizes_and_the_margin_are_the_web_renderers_tokens() {
    let css =
        std::fs::read_to_string(Path::new(env!("CARGO_MANIFEST_DIR")).join("../../web/src/css/base/root.css")).unwrap();
    let screen: Block = serde_json::from_value(
        serde_json::json!({"type": "screen", "id": "s", "title": "Title", "blocks": [
            {"type": "text", "id": "a", "text": "body"},
            {"type": "text", "id": "b", "text": "foot", "style": "footnote"}
        ]}),
    )
    .unwrap();
    let ctx = egui::Context::default();
    let mut stage = Stage::default();
    stage.set(Some(&screen));
    let mut full = ctx.run_ui(RawInput::default(), |ui| {
        stage.show(ui, &kit(vec![]), 0.0);
    });
    full.textures_delta.clear();
    let size = |text: &str| {
        full.shapes.iter().find_map(|c| match &c.shape {
            Shape::Text(t) if t.galley.job.text == text => Some(t.galley.job.sections[0].format.font_id.size),
            _ => None,
        })
    };
    assert_eq!(size("body"), Some(token(&css, "--fs")));
    assert_eq!(size("foot"), Some(token(&css, "--fs-meta")));
    let tree = &stage.drawn().unwrap().tree;
    let [x, y, ..] = tree.children[0].rect.unwrap();
    assert_eq!(x, f64::from(token(&css, "--s4")));
    assert!(y > x);
}

fn rounded(look: Look) -> Vec<(u8, Color32, Color32)> {
    let screen: Block = serde_json::from_value(serde_json::json!({
        "type": "screen", "id": "s", "title": "Title", "state": {"effort": "low"}, "blocks": [
            {"type": "card", "id": "c", "title": "Card", "blocks": [
                {"type": "chips", "id": "effort", "name": "effort", "options": [
                    {"value": "low", "label": "low"}, {"value": "high", "label": "high"}
                ]},
                {"type": "form", "id": "f", "action": "send", "fields": [
                    {"type": "text", "name": "email", "label": "Email"}
                ]}
            ], "buttons": [{"type": "button", "id": "b", "label": "Save", "action": "save"}]}
        ]
    }))
    .unwrap();
    let ctx = egui::Context::default();
    let mut stage = Stage::default();
    stage.set(Some(&screen));
    let kit = Kit::new(look);
    let mut full = ctx.run_ui(RawInput::default(), |ui| {
        stage.show(ui, &kit, 0.0);
    });
    full.textures_delta.clear();
    full.shapes
        .iter()
        .filter_map(|c| match &c.shape {
            Shape::Rect(r) if r.corner_radius.nw > 0 => Some((r.corner_radius.nw, r.fill, r.stroke.color)),
            _ => None,
        })
        .collect()
}

fn hex(h: &str) -> Color32 {
    Color32::from_hex(h).unwrap()
}

#[test]
fn the_pinned_themes_radius_and_card_finish_draw_cards_buttons_chips_and_inputs() {
    let json =
        std::fs::read_to_string(Path::new(env!("CARGO_MANIFEST_DIR")).join("../../fixtures/theme-repo/gen/acme.json"))
            .unwrap();
    let theme = Pinned::read(&json).unwrap();
    let look = |radius: f64, corners: blocks_core::theme::Corners| Look {
        schemes: theme.schemes().clone(),
        mode: Some(Mode::Light),
        style: Some(Style {
            radius: Scale::try_from(radius).unwrap(),
            corners,
            ..theme.style().clone()
        }),
        still: true,
        ..Look::default()
    };
    let tokens = &theme.schemes().light.tokens;
    let card = (hex(tokens.card.as_str()), hex(tokens.edge.as_str()));
    for (scale, px) in [(1.0, 12), (2.0, 24)] {
        let drawn = rounded(look(scale, blocks_core::theme::Corners::One));
        assert!(drawn.len() >= 4, "card, button, chip and input: {drawn:?}");
        assert!(drawn.iter().all(|(r, ..)| *r == px), "radius {scale}: {drawn:?}");
        let finished = drawn.iter().filter(|(_, fill, edge)| (*fill, *edge) == card).count();
        assert!(finished >= 2, "the card and the input wear the card finish: {drawn:?}");
    }
    let nested = rounded(look(1.0, blocks_core::theme::Corners::Nested));
    assert!(nested.iter().any(|(r, ..)| *r == 12), "card 12px: {nested:?}");
    assert!(nested.iter().any(|(r, ..)| *r == 8), "nested controls 8px: {nested:?}");
    assert!(nested.iter().any(|(r, ..)| *r == 255), "nested pill chips: {nested:?}");
    assert_eq!(rounded(look(0.0, blocks_core::theme::Corners::One)), vec![]);
    let bare = rounded(Look::default());
    assert!(bare.iter().any(|(r, ..)| *r == 12), "default card 12px: {bare:?}");
    assert!(bare.iter().any(|(r, ..)| *r == 8), "default nested 8px: {bare:?}");
    assert!(bare.iter().any(|(r, ..)| *r == 255), "default pill chips: {bare:?}");
}

#[test]
fn a_bold_text_draws_in_the_apps_bold_family_when_it_has_one() {
    let bold = Block::Text(Box::new(Text::new().id("t").text("Hello").weight("bold")));
    let mut stage = Stage::default();
    stage.set(Some(&Block::Screen(Box::new(
        Screen::new().id("host").blocks(vec![bold]),
    ))));
    let ctx = egui::Context::default();
    let mut fonts = FontDefinitions::default();
    let regular = fonts
        .families
        .get(&FontFamily::Proportional)
        .cloned()
        .unwrap_or_default();
    fonts.families.insert(FontFamily::Name(BOLD_FAMILY.into()), regular);
    ctx.set_fonts(fonts);
    let kit = Kit::default();
    let mut shapes = vec![];
    for _ in 0..2 {
        let mut out = ctx.run_ui(RawInput::default(), |ui| {
            let _ = stage.show(ui, &kit, 0.0);
        });
        out.textures_delta.clear();
        shapes = out.shapes;
    }
    let family = FontFamily::Name(BOLD_FAMILY.into());
    let drawn = shapes.iter().any(|c| {
        matches!(&c.shape, Shape::Text(t) if t.galley.job.sections.iter().any(|x| x.format.font_id.family == family))
    });
    assert!(drawn, "a bold text did not use the {BOLD_FAMILY} family");
}
