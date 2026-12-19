use super::*;

fn title_ink(shapes: &[ClippedShape], needle: &str) -> Option<(Rect, egui::Color32)> {
    fn find(s: &Shape, needle: &str) -> Option<(Rect, egui::Color32)> {
        match s {
            Shape::Vec(v) => v.iter().find_map(|x| find(x, needle)),
            Shape::Text(t) if t.galley.text() == needle => Some((
                Rect::from_min_size(t.pos, t.galley.rect.size()),
                t.galley.job.sections[0].format.color,
            )),
            _ => None,
        }
    }
    shapes.iter().find_map(|s| find(&s.shape, needle))
}

#[test]
fn byline_rows_sit_tight_and_set_the_selected_title_apart_from_inactive_ones() {
    let row = |id: &str, title: &str, current: bool| {
        json!({"type":"row","id":id,"title":title,"current":current,"actor":{"name":"Team","avatar":"TM"},
               "figure":{"avatars":[{"name":"Jo"}]},"tap":{"action":"open"}})
    };
    let mut app =
        Clocked::new(json!({"type":"screen","blocks":[row("a", "Picked", true), row("b", "Resting", false)]}));
    let kit = Kit::default().desktop(Desktop::default());
    let mut out = app.ctx.run_ui(
        egui::RawInput {
            screen_rect: Some(PHONE),
            ..Default::default()
        },
        |ui| {
            app.stage.show(ui, &kit, 0.0);
        },
    );
    out.textures_delta.clear();
    let (picked, strong) = title_ink(&out.shapes, "Picked").unwrap();
    let (resting, quiet) = title_ink(&out.shapes, "Resting").unwrap();
    assert!(strong.a() > quiet.a(), "{strong:?} {quiet:?}");
    let pitch = resting.top() - picked.top();
    assert!(pitch < 72.0, "{pitch}");
}
