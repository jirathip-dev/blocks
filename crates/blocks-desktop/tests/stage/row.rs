use crate::support::{centre, click_at, step, tap, tapped, taps_stage};
use blocks_core::Fields;
use blocks_desktop::Stage;

#[test]
fn a_button_a_chip_and_a_tappable_row_ask_for_the_pointer_and_the_row_taps() {
    let ctx = egui::Context::default();
    let mut stage = Stage::default();
    let screen = serde_json::json!({"type": "screen", "id": "s", "blocks": [
        {"type": "button", "id": "save", "label": "Save", "action": "save"},
        {"type": "chips", "id": "effort", "name": "effort", "options": [{"value": "low", "label": "low"}]},
        {"type": "list", "id": "rows", "rows": [
            {"type": "row", "id": "build", "title": "Build", "tap": {"action": "open-build"}},
            {"type": "row", "id": "plain", "title": "Plain"}
        ]}
    ]});
    stage.set(Some(&serde_json::from_value(screen).unwrap()));
    step(&ctx, &mut stage, vec![]);
    let hits = stage.drawn().unwrap().hits.clone();
    let at = |id: &str| centre(hits[id].tap.unwrap_or(hits[id].rect));
    for id in ["save", "effort", "build"] {
        step(&ctx, &mut stage, vec![egui::Event::PointerMoved(at(id))]);
        let (_, cursor) = step(&ctx, &mut stage, vec![]);
        assert_eq!(cursor, egui::CursorIcon::PointingHand, "{id}");
    }
    step(&ctx, &mut stage, vec![egui::Event::PointerMoved(at("plain"))]);
    assert_ne!(step(&ctx, &mut stage, vec![]).1, egui::CursorIcon::PointingHand);
    let events = tap(&ctx, &mut stage, at("build"));
    assert!(
        matches!(&events[..], [blocks_desktop::Event::Act(a)] if a.action == "open-build" && a.block.as_deref() == Some("build")),
        "{events:?}"
    );
}

#[test]
fn a_click_on_a_rows_text_its_button_its_swipe_acts_and_anywhere_on_a_card_sends_its_action() {
    let ctx = egui::Context::default();
    let mut stage = taps_stage(&ctx);
    let hits = stage.drawn().unwrap().hits.clone();
    let at = |key: &str, fx: f64, fy: f64| {
        let [x, y, w, h] = hits[key].tap.unwrap_or_else(|| panic!("{key} has no tap target"));
        let f = |v: f64| egui::emath::Numeric::from_f64(v);
        egui::pos2(f(x + w * fx), f(y + h * fy))
    };
    let card = hits["digest"].tap.unwrap();
    assert!(
        card[3] > 40.0 && card[2] > 200.0,
        "the card's tap target is its whole box: {card:?}"
    );
    let thread = serde_json::from_value(serde_json::json!({"thread": "1"})).unwrap();
    let none = Fields::new;
    for (pos, want) in [
        (at("thread-1", 0.05, 0.3), ("thread-1", "open-thread", thread)),
        (at("mute", 0.5, 0.5), ("thread-2", "mute", none())),
        (at("archive", 0.5, 0.5), ("thread-3", "archive", none())),
        (at("delete", 0.5, 0.5), ("thread-3", "delete", none())),
        (at("digest", 0.5, 0.5), ("digest", "open-digest", none())),
        (at("digest", 0.05, 0.2), ("digest", "open-digest", none())),
        (at("digest", 0.9, 0.85), ("digest", "open-digest", none())),
    ] {
        let sent = click_at(&ctx, &mut stage, pos);
        assert_eq!(sent, [(want.0.to_owned(), want.1.to_owned(), want.2)], "{pos:?}");
    }
}

#[test]
fn tab_focuses_the_first_tappable_row_and_enter_sends_its_tap() {
    let ctx = egui::Context::default();
    let mut stage = taps_stage(&ctx);
    let key = |key, pressed| egui::Event::Key {
        key,
        physical_key: None,
        pressed,
        repeat: false,
        modifiers: egui::Modifiers::NONE,
    };
    let mut sent = tapped(&ctx, &mut stage, vec![key(egui::Key::Tab, true)]);
    sent.extend(tapped(&ctx, &mut stage, vec![key(egui::Key::Tab, false)]));
    sent.extend(tapped(&ctx, &mut stage, vec![key(egui::Key::Enter, true)]));
    sent.extend(tapped(&ctx, &mut stage, vec![key(egui::Key::Enter, false)]));
    let acts: Vec<_> = sent.into_iter().map(|(_, a, _)| a).collect();
    assert_eq!(acts, ["open-thread"]);
}

#[test]
fn a_rows_key_draws_before_its_title_on_its_line() {
    let mut stage = crate::support::staged(serde_json::json!({"type": "screen", "id": "s", "blocks": [
        {"type": "row", "id": "r", "key": "#686", "title": "Build"}
    ]}));
    let update = crate::support::pass(&mut stage);
    let at = |text: &str| {
        update
            .nodes
            .iter()
            .find(|(_, n)| n.label() == Some(text) || n.value() == Some(text))
            .and_then(|(_, n)| n.bounds())
            .unwrap_or_else(|| panic!("{text} not drawn: {:?}", crate::support::labels(&update)))
    };
    let (key, title) = (at("#686"), at("Build"));
    assert!(key.x1 <= title.x0, "key {key:?} not before title {title:?}");
    assert!(
        (key.y0 - title.y0).abs() < 1.0,
        "key {key:?} off title {title:?}'s line"
    );
}

#[test]
fn a_rows_badge_with_a_popover_opens_it_on_a_click() {
    use crate::support::run::run;
    let mut r = run(serde_json::json!({
        "type": "row", "id": "p", "title": "Siam Steel",
        "badge": {"text": "Docs 1/2", "popover": {"items": [{"text": "Quotation", "tone": "ok"}, {"text": "Tax invoice"}]}}
    }));
    assert!(!r.has("Tax invoice"));
    r.press("Docs 1/2");
    assert!(r.has("Quotation") && r.has("Tax invoice"));
}

#[test]
fn a_rows_tick_is_a_named_checkbox_whose_click_sends_its_action_with_its_values_and_the_new_state_and_a_disabled_one_sends_nothing(
) {
    let box_at = |tick: serde_json::Value| {
        let ctx = egui::Context::default();
        ctx.enable_accesskit();
        let mut stage = Stage::default();
        let screen = serde_json::json!({"type": "screen", "id": "s", "blocks": [
            {"type": "row", "id": "doc", "title": "Technical", "tick": tick,
             "button": {"label": "Attach", "action": "attach"}, "menu": [{"label": "Remove", "action": "remove"}]}
        ]});
        stage.set(Some(&serde_json::from_value(screen).unwrap()));
        let (update, _) = crate::support::frame(&ctx, &mut stage, vec![]);
        let (_, n) = update
            .nodes
            .iter()
            .find(|(_, n)| n.role() == egui::accesskit::Role::CheckBox)
            .expect("a checkbox");
        assert_eq!(n.label(), Some("Technical"));
        let b = n.bounds().unwrap();
        let mid = |a: f64, b: f64| egui::emath::Numeric::from_f64(f64::midpoint(a, b));
        let at = egui::pos2(mid(b.x0, b.x1), mid(b.y0, b.y1));
        (ctx, stage, at)
    };
    let (ctx, mut stage, at) =
        box_at(serde_json::json!({"checked": true, "action": "tick-doc", "values": {"doc": "tech"}}));
    let values = serde_json::from_value(serde_json::json!({"doc": "tech", "checked": false})).unwrap();
    assert_eq!(
        click_at(&ctx, &mut stage, at),
        [("doc".to_owned(), "tick-doc".to_owned(), values)]
    );
    let (ctx, mut stage, at) = box_at(serde_json::json!({"action": "tick-doc"}));
    let values = serde_json::from_value(serde_json::json!({"checked": true})).unwrap();
    assert_eq!(
        click_at(&ctx, &mut stage, at),
        [("doc".to_owned(), "tick-doc".to_owned(), values)]
    );
    for tick in [
        serde_json::json!({"checked": true, "action": "tick-doc", "disabled": true}),
        serde_json::json!({"checked": true}),
    ] {
        let (ctx, mut stage, at) = box_at(tick);
        assert_eq!(click_at(&ctx, &mut stage, at), []);
    }
}

#[test]
fn a_rows_meta_lines_unread_dot_and_actions_draw_named_and_an_action_sends_its_own() {
    use crate::support::run::{fixture, run, sent};
    let mut r = run(fixture("row-order.json"));
    for name in [
        "Due 14 Dec",
        "Siam Cement, Bang Na yard",
        "Unread",
        "Copy",
        "Add to my sheet",
        "Cancel order",
    ] {
        assert!(r.has(name), "{name} not drawn");
    }
    let order = |a: &str| vec![("order".to_owned(), a.to_owned(), serde_json::json!({}))];
    assert_eq!(sent(&r.press("Add to my sheet")), order("sheet-po"));
    assert_eq!(sent(&r.press("Cancel order")), order("cancel-po"));
    assert_eq!(sent(&r.press("Copy")), Vec::new());
    assert_eq!(r.copied, ["PO-2291"]);
}

#[test]
fn on_a_phone_a_rows_actions_sit_under_its_meta_at_tap_height_and_fold_into_its_menu_when_they_do_not_fit() {
    use crate::support::run::{fixture, sent, sized};
    let phone = Some(egui::Rect::from_min_size(egui::Pos2::ZERO, egui::vec2(390.0, 844.0)));
    let r = sized(fixture("row-order.json"), phone);
    let (meta, copy) = (r.text("Siam Cement, Bang Na yard"), r.node("Copy").bounds().unwrap());
    assert!(copy.y0 >= meta.y1, "Copy {copy:?} not under the meta {meta:?}");
    assert!(copy.y1 - copy.y0 >= 44.0, "Copy {copy:?} under tap height");
    let long = |label: &str, action: &str| serde_json::json!({"label": label, "action": action});
    let row = serde_json::json!({"type": "row", "id": "po", "title": "PO-2291", "subtitle": "awaiting approval",
        "buttons": [long("Approve this purchase order now", "approve"), long("Send it back to the site office", "back"),
                    long("Cancel the whole order", "cancel")]});
    let mut r = sized(row, phone);
    assert!(
        !r.has("Approve this purchase order now"),
        "a long action stays on the row"
    );
    r.press("More PO-2291");
    assert!(r.has("Send it back to the site office"));
    let sent = sent(&r.press("Approve this purchase order now"));
    assert_eq!(sent, [("po".to_owned(), "approve".to_owned(), serde_json::json!({}))]);
}

#[test]
fn a_click_on_a_rows_chip_sends_the_chips_tap_not_the_rows_and_a_click_on_its_title_still_sends_the_rows() {
    use crate::support::run::{run, sent};
    let mut r = run(serde_json::json!({
        "type": "row", "id": "issue", "title": "Checkout fails", "subtitle": "opened 2d ago",
        "tap": {"action": "open-issue"},
        "badges": [
            {"text": "bug", "color": "#d73a4a", "tap": {"action": "filter-bug", "values": {"label": "bug"}}},
            {"text": "ui", "color": "#c5def5", "tap": {"action": "filter-ui"}}
        ]
    }));
    let bug = serde_json::json!({"label": "bug"});
    assert_eq!(
        sent(&r.press("bug")),
        [("issue".to_owned(), "filter-bug".to_owned(), bug)]
    );
    assert_eq!(
        sent(&r.press("ui")),
        [("issue".to_owned(), "filter-ui".to_owned(), serde_json::json!({}))]
    );
    let title = r.text("Checkout fails");
    assert_eq!(
        sent(&r.click(title)),
        [("issue".to_owned(), "open-issue".to_owned(), serde_json::json!({}))]
    );
}

#[test]
fn an_unread_dot_paints_in_the_lead_colour_and_takes_the_text_colour_in_a_monochrome_theme() {
    use blocks_core::theme::{resolve, Brand, Mode, Name, ThemeVariant};
    use blocks_desktop::{Kit, Look};

    fn circles(shapes: &[egui::epaint::ClippedShape]) -> Vec<egui::Color32> {
        fn walk(s: &egui::Shape, out: &mut Vec<egui::Color32>) {
            match s {
                egui::Shape::Circle(c) => out.push(c.fill),
                egui::Shape::Vec(v) => v.iter().for_each(|x| walk(x, out)),
                _ => {}
            }
        }
        let mut out = vec![];
        for c in shapes {
            walk(&c.shape, &mut out);
        }
        out
    }

    let dir = std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("../../themes/clean");
    let brand = Brand::read(&std::fs::read(dir.join("theme.json")).unwrap()).unwrap();
    let neutral = ThemeVariant::read(&std::fs::read(dir.join("variants/neutral.json")).unwrap()).unwrap();
    let pinned = resolve(brand, &Name::try_from("clean".to_owned()).unwrap(), Some(neutral)).unwrap();
    let tokens = &pinned.schemes().light.tokens;
    assert_eq!(tokens.l, tokens.fg, "clean/neutral sets --l to --fg");
    assert_ne!(tokens.link, tokens.fg, "clean/neutral keeps --link coloured");

    let parse = |hex: &str| {
        let byte = |i| u8::from_str_radix(&hex[i..i + 2], 16).unwrap();
        egui::Color32::from_rgb(byte(1), byte(3), byte(5))
    };
    let fg = parse(tokens.fg.as_str());
    let link = parse(tokens.link.as_str());

    let kit = Kit::new(Look {
        schemes: pinned.schemes().clone(),
        mode: Some(Mode::Light),
        ..Look::default()
    });
    let paint = |unread: bool| {
        let ctx = egui::Context::default();
        let mut stage = Stage::default();
        let screen = serde_json::json!({"type": "screen", "id": "s", "blocks": [
            {"type": "row", "id": "r", "title": "Inbox", "unread": unread}
        ]});
        stage.set(Some(&serde_json::from_value(screen).unwrap()));
        let mut out = ctx.run_ui(egui::RawInput::default(), |ui| {
            stage.show(ui, &kit, 0.0);
        });
        out.textures_delta.clear();
        circles(&out.shapes)
    };
    let read = paint(false);
    let unread = paint(true);
    let added: Vec<_> = unread.iter().filter(|c| !read.contains(c)).copied().collect();
    assert!(added.contains(&fg), "dot fill {added:?} should match --fg/--l {fg:?}");
    assert!(
        !added.contains(&link),
        "dot fill {added:?} must not use --link {link:?}"
    );
}

fn render_at(doc: &serde_json::Value, width: f32, height: f32) -> (egui::Context, Stage) {
    let ctx = egui::Context::default();
    let mut stage = Stage::default();
    stage.set(Some(&serde_json::from_value(doc.clone()).unwrap()));
    let kit = blocks_desktop::Kit::default();
    let input = egui::RawInput {
        screen_rect: Some(egui::Rect::from_min_size(egui::Pos2::ZERO, egui::vec2(width, height))),
        ..Default::default()
    };
    for _ in 0..2 {
        let mut out = ctx.run_ui(input.clone(), |ui| {
            stage.show(ui, &kit, 0.0);
        });
        out.textures_delta.clear();
    }
    (ctx, stage)
}

fn paired_row_screen() -> serde_json::Value {
    serde_json::json!({
        "type": "screen", "id": "s",
        "blocks": [{
            "type": "list", "id": "days",
            "rows": [{
                "type": "row", "id": "d-12", "title": "12 Thu",
                "rail": {"label": "12", "sub": "Thu"},
                "cells": [
                    {
                        "type": "row", "id": "d-12-req", "title": "Request", "subtitle": "Pour slab",
                        "badge": {"text": "approved", "tone": "ok"},
                        "tap": {"action": "open-req"}
                    },
                    {
                        "type": "row", "id": "d-12-rep", "title": "Report", "subtitle": "Poured 38 bags",
                        "badge": {"text": "filed", "tone": "info"},
                        "button": {"label": "Review", "action": "review-rep"},
                        "tap": {"action": "open-rep"}
                    }
                ]
            }]
        }]
    })
}

#[test]
fn a_paired_row_lays_cells_side_by_side_at_wide_widths_stacks_on_a_phone_and_fires_each_cell_independently() {
    let screen = paired_row_screen();
    let (ctx, mut wide) = render_at(&screen, 900.0, 600.0);
    let hits = wide.drawn().unwrap().hits.clone();
    let (left, right) = (hits["d-12-req"].rect, hits["d-12-rep"].rect);
    assert!(
        left[0] + left[2] <= right[0] + 2.0,
        "wide cells must sit side by side: left={left:?} right={right:?}"
    );
    assert!(
        (left[1] - right[1]).abs() < 4.0,
        "wide cells must share top y: left={left:?} right={right:?}"
    );
    let tap_events = tap(&ctx, &mut wide, centre(hits["d-12-req"].tap.unwrap_or(left)));
    assert!(
        matches!(&tap_events[..], [blocks_desktop::Event::Act(a)] if a.action == "open-req" && a.block.as_deref() == Some("d-12-req")),
        "{tap_events:?}"
    );
    let button_events = tap(&ctx, &mut wide, centre(hits["review-rep"].tap.unwrap()));
    assert!(
        matches!(&button_events[..], [blocks_desktop::Event::Act(a)] if a.action == "review-rep" && a.block.as_deref() == Some("d-12-rep")),
        "{button_events:?}"
    );
    let (_, narrow) = render_at(&screen, 390.0, 600.0);
    let narrow_hits = &narrow.drawn().unwrap().hits;
    let (upper, lower) = (narrow_hits["d-12-req"].rect, narrow_hits["d-12-rep"].rect);
    assert!(
        upper[1] + upper[3] <= lower[1] + 2.0,
        "phone cells must stack: upper={upper:?} lower={lower:?}"
    );
    assert!(
        (upper[0] - lower[0]).abs() < 4.0,
        "phone cells must align on x: upper={upper:?} lower={lower:?}"
    );
}

#[test]
fn a_paired_row_with_a_long_rail_stays_within_wide_bounds() {
    let long_list: serde_json::Value =
        serde_json::from_str(include_str!("../../../../fixtures/stress/list-paired-long.json")).unwrap();
    let long_screen = serde_json::json!({"type": "screen", "id": "s", "blocks": [long_list]});
    let (_, stage) = render_at(&long_screen, 900.0, 900.0);
    let hits = &stage.drawn().unwrap().hits;
    let (outer, first, second) = (hits["d-12"].rect, hits["d-12-req"].rect, hits["d-12-rep"].rect);
    assert!(
        second[0] + second[2] <= 901.0 && outer[0] + outer[2] <= 901.0,
        "long rail must not overflow 900px: row={outer:?} first={first:?} second={second:?}"
    );
}

#[test]
fn a_paired_row_with_long_button_labels_stays_within_phone_bounds_and_stacks() {
    let long_list: serde_json::Value =
        serde_json::from_str(include_str!("../../../../fixtures/stress/list-paired-long.json")).unwrap();
    let long_screen = serde_json::json!({"type": "screen", "id": "s", "blocks": [long_list]});
    let (_, stage) = render_at(&long_screen, 390.0, 844.0);
    let hits = &stage.drawn().unwrap().hits;
    for id in ["d-12", "d-12-req", "d-12-rep", "d-13", "d-13-req", "d-13-rep"] {
        let r = hits[id].rect;
        assert!(
            r[0] >= -0.5 && r[0] + r[2] <= 390.5,
            "{id} must fit inside 390px: {r:?}"
        );
    }
    let (first, second) = (hits["d-13-req"].rect, hits["d-13-rep"].rect);
    assert!(
        first[1] + first[3] <= second[1] + 0.5,
        "stacked cells must not overlap: first={first:?} second={second:?}"
    );
}

#[test]
fn a_paired_row_in_an_across_list_keeps_its_rail_and_cells() {
    let screen = serde_json::json!({
        "type": "screen",
        "id": "s",
        "blocks": [{
            "type": "list",
            "id": "across-paired",
            "across": true,
            "rows": [{
                "type": "row",
                "id": "d-12",
                "title": "12 Thu",
                "rail": {"label": "12", "sub": "Thu"},
                "cells": [
                    {"type": "row", "id": "d-12-req", "title": "Request"},
                    {"type": "row", "id": "d-12-rep", "title": "Report"}
                ]
            }]
        }]
    });
    let (_, stage) = render_at(&screen, 900.0, 600.0);
    let hits = &stage.drawn().unwrap().hits;
    assert!(
        hits.contains_key("d-12-req") && hits.contains_key("d-12-rep"),
        "cells dropped: {hits:?}"
    );
}

#[test]
fn a_paired_row_folds_wide_cell_buttons_into_its_menu() {
    use crate::support::run::{sent, sized};
    let long = |label: &str, action: &str| serde_json::json!({"label": label, "action": action});
    let paired = serde_json::json!({
        "type": "list",
        "id": "paired",
        "rows": [{
            "type": "row",
            "id": "d-14",
            "title": "14 Sat",
            "rail": {"label": "14", "sub": "Sat"},
            "cells": [
                {"type": "row", "id": "d-14-req", "title": "Request"},
                {
                    "type": "row",
                    "id": "d-14-rep",
                    "title": "Report",
                    "buttons": [
                        long("Approve this daily site report now", "approve"),
                        long("Send it back to the field engineer", "back"),
                        long("Cancel and archive the report", "cancel")
                    ]
                }
            ]
        }]
    });
    let wide = Some(egui::Rect::from_min_size(egui::Pos2::ZERO, egui::vec2(1024.0, 700.0)));
    let mut r = sized(paired, wide);
    assert!(
        !r.has("Approve this daily site report now"),
        "long buttons in narrow paired cell must fold"
    );
    r.press("More Report");
    assert!(r.has("Send it back to the field engineer"));
    assert_eq!(
        sent(&r.press("Approve this daily site report now")),
        [("d-14-rep".to_owned(), "approve".to_owned(), serde_json::json!({}))]
    );
}

fn walk_shapes(shapes: &[egui::epaint::ClippedShape], f: &mut impl FnMut(&egui::Shape)) {
    fn go(s: &egui::Shape, f: &mut impl FnMut(&egui::Shape)) {
        f(s);
        if let egui::Shape::Vec(v) = s {
            for x in v {
                go(x, f);
            }
        }
    }
    for c in shapes {
        go(&c.shape, f);
    }
}

struct AvatarHook(std::sync::Arc<std::sync::atomic::AtomicUsize>);

impl blocks_desktop::Art for AvatarHook {
    fn figure(&self, f: &blocks_core::Figure, ui: &mut egui::Ui) -> bool {
        if f.avatar.is_some() || f.icon.is_some() {
            self.0.fetch_add(1, std::sync::atomic::Ordering::SeqCst);
            ui.label("HOOK");
            return true;
        }
        false
    }

    fn word(&self, _key: &str) -> Option<&str> {
        None
    }
}

#[test]
fn a_rows_figure_avatar_draws_an_image_for_urls_and_initials_otherwise() {
    use blocks_desktop::{Kit, Pictures};
    use std::path::Path;
    use std::sync::atomic::{AtomicUsize, Ordering};
    use std::sync::{mpsc, Arc};
    use std::time::Duration;

    let png = std::fs::read(Path::new(env!("CARGO_MANIFEST_DIR")).join("tests/pictures/red.png")).unwrap();
    let calls = Arc::new(AtomicUsize::new(0));
    let seen = calls.clone();
    let kit = Kit::default().pictures(Pictures::new(move |src| {
        seen.fetch_add(1, Ordering::SeqCst);
        (src == "https://example.com/nori.png").then(|| png.clone())
    }));
    let ctx = egui::Context::default();
    let (tell, landed) = mpsc::channel();
    ctx.set_request_repaint_callback(move |_| {
        tell.send(()).ok();
    });
    let mut stage = Stage::default();
    let screen = serde_json::json!({"type": "screen", "id": "s", "blocks": [
        {"type": "row", "id": "img", "title": "Nori", "figure": {"avatar": "https://example.com/nori.png"}},
        {"type": "row", "id": "ini", "title": "Jay", "figure": {"avatar": "ana"}}
    ]});
    stage.set(Some(&serde_json::from_value(screen).unwrap()));
    let mut made = vec![];
    let mut pass = |stage: &mut Stage| {
        let mut out = ctx.run_ui(egui::RawInput::default(), |ui| {
            stage.show(ui, &kit, 0.0);
        });
        made.extend(
            out.textures_delta
                .set
                .keys()
                .copied()
                .filter(|id| *id != egui::TextureId::default()),
        );
        out.textures_delta.clear();
        out
    };
    let mut out = pass(&mut stage);
    while stage.loading() > 0 {
        if !ctx.has_requested_repaint() {
            landed.recv_timeout(Duration::from_secs(10)).unwrap();
        }
        out = pass(&mut stage);
    }
    assert_eq!(calls.load(Ordering::SeqCst), 1, "only image URL fetched, not initials");
    let (mut textured, mut texts) = (false, vec![]);
    walk_shapes(&out.shapes, &mut |s| match s {
        egui::Shape::Rect(r) if made.contains(&r.fill_texture_id()) => textured = true,
        egui::Shape::Mesh(m) if made.contains(&m.texture_id) => textured = true,
        egui::Shape::Text(t) => texts.push(t.galley.text().to_owned()),
        _ => {}
    });
    assert!(textured, "avatar image texture painted");
    assert!(texts.iter().any(|t| t == "AN"), "initials monogram drawn: {texts:?}");
}

#[test]
fn a_rows_figure_avatar_honours_a_custom_art_hook() {
    use blocks_desktop::{Kit, Pictures};
    use std::path::Path;
    use std::sync::atomic::{AtomicUsize, Ordering};
    use std::sync::Arc;

    let png = std::fs::read(Path::new(env!("CARGO_MANIFEST_DIR")).join("tests/pictures/red.png")).unwrap();
    let (hook_hits, fetch_hits) = (Arc::new(AtomicUsize::new(0)), Arc::new(AtomicUsize::new(0)));
    let fh = fetch_hits.clone();
    let kit = Kit::default()
        .art(AvatarHook(hook_hits.clone()))
        .pictures(Pictures::new(move |_| {
            fh.fetch_add(1, Ordering::SeqCst);
            Some(png.clone())
        }));
    let ctx = egui::Context::default();
    let mut stage = Stage::default();
    let screen = serde_json::json!({"type": "screen", "id": "s", "blocks": [
        {"type": "row", "id": "img", "title": "Nori", "figure": {"avatar": "https://example.com/nori.png"}},
        {"type": "row", "id": "ic", "title": "Gateway", "figure": {"icon": "layers", "tile": "accent"}}
    ]});
    stage.set(Some(&serde_json::from_value(screen).unwrap()));
    let mut out = ctx.run_ui(egui::RawInput::default(), |ui| {
        stage.show(ui, &kit, 0.0);
    });
    out.textures_delta.clear();
    assert_eq!(hook_hits.load(Ordering::SeqCst), 2);
    assert_eq!(fetch_hits.load(Ordering::SeqCst), 0);
}

fn portraits(r: &crate::support::run::Run) -> egui::accesskit::Rect {
    r.tree_nodes()
        .into_iter()
        .filter(|n| n.role() == egui::accesskit::Role::Image)
        .find_map(egui::accesskit::Node::bounds)
        .unwrap()
}

#[test]
fn actor_and_people_leave_the_subject_on_a_separate_line() {
    use crate::support::run::{sent, sized};
    let title = "Release review for the quarterly design system migration and every follow up";
    for width in [230.0, 390.0] {
        let rect = egui::Rect::from_min_size(egui::Pos2::ZERO, egui::vec2(width, 500.0));
        let mut r = sized(
            serde_json::json!({
                "type":"row","id":"inbox","title":title,"actor":{"name":"Design","avatar":"DS"},
                "figure":{"avatars":[{"name":"Lee"},{"name":"Sam"}]},"value":"2m","meta":["Shared"],
                "tap":{"action":"open","values":{"target":"draft"}}
            }),
            Some(rect),
        );
        let heading = r.text("Design");
        let subject = r.text(title);
        let time = r.text("2m");
        let faces = portraits(&r);
        assert!(heading.y1 <= subject.y0 && heading.x1 <= time.x0 && time.x1 <= f64::from(width));
        assert!(subject.x1 <= faces.x0 && faces.x1 <= f64::from(width));
        assert!(subject.y1 - subject.y0 < 2.0 * (heading.y1 - heading.y0));
        assert!(faces.y0 >= heading.y1 && subject.y1 <= r.text("Shared").y0);
        let actions = sent(&r.hit("inbox"));
        assert!(actions
            .first()
            .is_some_and(|(_, a, v)| a == "open" && v.get("target") == Some(&serde_json::json!("draft"))));
    }
}

#[test]
fn an_actor_row_with_a_button_keeps_the_full_row_and_its_action() {
    use crate::support::run::{sent, sized};
    for width in [230.0, 390.0] {
        let rect = egui::Rect::from_min_size(egui::Pos2::ZERO, egui::vec2(width, 500.0));
        let mut r = sized(
            serde_json::json!({
                "type":"row","id":"inbox","title":"Release review","actor":{"name":"Design","avatar":"DS"},
                "figure":{"avatars":[{"name":"Lee"},{"name":"Sam"}]},
                "button":{"id":"join","label":"Join","action":"join"}
            }),
            Some(rect),
        );
        let faces = portraits(&r);
        assert!(faces.x1 <= r.text("Release review").x0);
        let actions = sent(&r.press("Join"));
        assert!(actions.iter().any(|(_, a, _)| a == "join"));
    }
}
