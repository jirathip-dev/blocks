use super::*;

#[test]
fn actor_row_drops_into_composer_across_stages() {
    for coalesced in 0..4 {
        drag_to_composer(coalesced, false);
        drag_to_composer(coalesced, true);
    }
}

fn drag_to_composer(coalesced: u8, pane: bool) {
    let mut app = Clocked::new(json!({"type":"screen","blocks":[
        {"type":"row","id":"a","title":"First","actor":{"name":"Team"},"tap":{"action":"open"},"menu":[{"label":"Later","action":"later"}]}
    ]}));
    let mut target = Clocked::new(json!({"type":"screen","blocks":[
        {"type":"composer","id":"box","action":"send","placeholder":"Second","acts":{"row_drop":"link"}}
    ]}));
    let kit = Kit::default().desktop(Desktop::default().contextual().row_drop("link"));
    let mut events = vec![];
    let mut paint = |input| {
        app.time += 0.1;
        let mut out = app.ctx.run_ui(phone_at(app.time, input), |ui| {
            ui.push_id("sidebar", |ui| events.extend(app.stage.show(ui, &kit, 0.0)));
            if pane {
                assert!(kit.row_drop_zone(ui, "chat", "box", "unrelated").is_none());
                assert!(kit.row_drop_zone(ui, "chat", "a", "link").is_none());
                events.extend(kit.row_drop_zone(ui, "chat", "box", "link"));
            }
            ui.push_id("chat", |ui| events.extend(target.stage.show(ui, &Kit::default(), 0.0)));
        });
        out.textures_delta.clear();
        out.shapes
    };
    paint(vec![]);
    let initial = paint(vec![]);
    assert!(find_text(&initial, "…").is_none());
    let a = find_text(&initial, "First").unwrap().center();
    let b = if pane {
        PHONE.center()
    } else {
        find_text(&initial, "Second").unwrap().center()
    };
    if coalesced == 3 {
        paint(
            click(a)
                .into_iter()
                .take(2)
                .chain([egui::Event::PointerMoved(b)])
                .collect(),
        );
        paint(click(b).into_iter().skip(2).collect());
    } else if coalesced == 2 {
        paint(
            click(a)
                .into_iter()
                .take(2)
                .chain(click(b).into_iter().step_by(2))
                .collect(),
        );
    } else {
        paint(click(a).into_iter().take(2).collect());
        if coalesced == 1 {
            paint(click(b).into_iter().step_by(2).collect());
        } else {
            paint(vec![egui::Event::PointerMoved(b)]);
            paint(click(b).into_iter().skip(2).collect());
        }
    }
    assert_one_link(&events, "a", "box");
}
