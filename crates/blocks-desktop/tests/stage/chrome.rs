use crate::support::{centre, json, tap};
use blocks_desktop::{Event, Kit, Stage};
use egui::accesskit::TreeUpdate;

fn at(ctx: &egui::Context, stage: &mut Stage, now: f64) -> TreeUpdate {
    let mut out = ctx.run_ui(egui::RawInput::default(), |ui| {
        stage.show(ui, &Kit::default(), now);
    });
    out.textures_delta.clear();
    out.platform_output.accesskit_update.unwrap()
}

fn named(u: &TreeUpdate) -> Vec<String> {
    u.nodes
        .iter()
        .filter_map(|(_, n)| n.label().map(String::from))
        .collect()
}

fn acted(sent: &[Event]) -> Vec<String> {
    sent.iter()
        .filter_map(|e| match e {
            Event::Act(a) => Some(a.action.clone()),
            _ => None,
        })
        .collect()
}

fn staged(name: &str) -> (egui::Context, Stage) {
    let ctx = egui::Context::default();
    ctx.enable_accesskit();
    let mut stage = Stage::default();
    stage.set(Some(
        &serde_json::from_value(json(&format!("blocks/{name}.json"))).unwrap(),
    ));
    (ctx, stage)
}

#[test]
fn the_call_pill_is_named_with_its_counting_time_and_its_tap_and_end_send_their_own_actions() {
    let (ctx, mut stage) = staged("screen-call");
    let first = named(&at(&ctx, &mut stage, 100.0));
    assert!(
        first.iter().any(|l| l == "Call with Scout, 02:14, Call settings"),
        "{first:?}"
    );
    let later = named(&at(&ctx, &mut stage, 103.0));
    assert!(
        later.iter().any(|l| l == "Call with Scout, 02:17, Call settings"),
        "{later:?}"
    );
    let hits = stage.drawn().unwrap().hits.clone();
    let mut sent = tap(&ctx, &mut stage, centre(hits["Call settings"].tap.unwrap()));
    sent.extend(tap(&ctx, &mut stage, centre(hits["end-call"].tap.unwrap())));
    assert_eq!(acted(&sent), ["call-settings", "end-call"]);
}

#[test]
fn the_header_pill_shows_and_hides_the_inspector_column_and_the_corner_button_and_start_bar_act() {
    let (ctx, mut stage) = staged("screen-inspector-shut");
    at(&ctx, &mut stage, 0.0);
    let drawn = stage.drawn().unwrap().clone();
    assert!(!drawn.blocks.iter().any(|b| b == "ss-hero"), "{:?}", drawn.blocks);
    tap(&ctx, &mut stage, centre(drawn.hits["Scout"].tap.unwrap()));
    at(&ctx, &mut stage, 0.0);
    let open = stage.drawn().unwrap().clone();
    assert!(open.blocks.iter().any(|b| b == "ss-hero"), "{:?}", open.blocks);
    let sent = ["search", "new-chat", "profile", "quick"]
        .iter()
        .flat_map(|k| tap(&ctx, &mut stage, centre(open.hits[*k].tap.unwrap())))
        .collect::<Vec<_>>();
    assert_eq!(acted(&sent), ["search", "new-chat", "profile", "quick"]);
    let (ctx, mut stage) = staged("screen-chats");
    at(&ctx, &mut stage, 0.0);
    let hits = stage.drawn().unwrap().hits.clone();
    assert_eq!(
        acted(&tap(&ctx, &mut stage, centre(hits["settings"].tap.unwrap()))),
        ["settings"]
    );
}

#[test]
fn the_screen_footer_draws_its_summary_and_buttons_and_fires_its_actions() {
    let (ctx, mut stage) = staged("screen-footer");
    let tree = at(&ctx, &mut stage, 0.0);
    let shown = crate::support::labels(&tree);
    let buttons = named(&tree);
    assert!(shown.iter().any(|l| l == "7 people · 77 h"), "{shown:?}");
    assert!(shown.iter().any(|l| l == "Sun 20 Dec · 08:00–19:00"), "{shown:?}");
    assert!(buttons.iter().any(|l| l == "Save draft"), "{buttons:?}");
    assert!(buttons.iter().any(|l| l == "Submit"), "{buttons:?}");
    let hits = stage.drawn().unwrap().hits.clone();
    let mut sent = tap(&ctx, &mut stage, centre(hits["save-draft"].tap.unwrap()));
    sent.extend(tap(&ctx, &mut stage, centre(hits["submit"].tap.unwrap())));
    assert_eq!(acted(&sent), ["save-draft", "submit"]);
}
