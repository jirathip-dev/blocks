use blocks_desktop::{Kit, Stage};
use egui::{RawInput, Shape};

use crate::support::{pass, staged};

fn node_bounds(update: &egui::accesskit::TreeUpdate, text: &str) -> egui::accesskit::Rect {
    update
        .nodes
        .iter()
        .find_map(|(_, n)| {
            (n.label() == Some(text) || n.value() == Some(text))
                .then(|| n.bounds())
                .flatten()
        })
        .unwrap_or_else(|| panic!("no bounds for {text}"))
}

#[test]
fn locked_affixed_text_and_currency_fields_keep_adornments_unified_and_non_overlapping() {
    let mut stage = staged(serde_json::json!({
        "type": "screen",
        "id": "s",
        "blocks": [{
            "type": "form",
            "id": "f",
            "fields": [
                {
                    "type": "text",
                    "name": "url",
                    "label": "Endpoint",
                    "value": "api.blocks.dev",
                    "prefix": "https://",
                    "suffix": "/v3",
                    "enabled": false
                },
                {
                    "type": "text",
                    "name": "rate",
                    "label": "Rate",
                    "value": 49,
                    "currency": "$",
                    "suffix": "/mo"
                }
            ]
        }]
    }));
    let update = pass(&mut stage);
    let hits = &stage.drawn().unwrap().hits;

    let url_rect = hits.get("url").and_then(|h| h.field).expect("url field rect");
    let suf = node_bounds(&update, "/v3");
    let copy = node_bounds(&update, "Copy");
    assert!(
        copy.x0 >= suf.x1 - 1.0,
        "Copy {copy:?} overlaps suffix {suf:?} inside {url_rect:?}"
    );
    assert!(
        suf.x1 <= url_rect[0] + url_rect[2] + 1.0 && copy.x1 <= url_rect[0] + url_rect[2] + 1.0,
        "adornments escaped frame {url_rect:?}"
    );

    let rate_rect = hits.get("rate").and_then(|h| h.field).expect("rate field rect");
    let cur = node_bounds(&update, "$");
    let per = node_bounds(&update, "/mo");
    assert!(
        cur.x0 >= rate_rect[0] - 1.0 && per.x1 <= rate_rect[0] + rate_rect[2] + 1.0,
        "currency {cur:?} or suffix {per:?} outside unified frame {rate_rect:?}"
    );
}

#[test]
fn joined_button_group_paints_focus_ring_after_neighbor_buttons() {
    let mut stage = Stage::default();
    let block = serde_json::from_value(serde_json::json!({
        "type": "screen",
        "id": "s",
        "blocks": [
            {"type": "button", "id": "b1", "label": "Day", "action": "day", "group": "range", "pressed": true},
            {"type": "button", "id": "b2", "label": "Week", "action": "week", "group": "range"}
        ]
    }))
    .unwrap();
    stage.set(Some(&block));
    let ctx = egui::Context::default();
    let kit = Kit::default();
    let mut out = ctx.run_ui(RawInput::default(), |ui| {
        stage.show(ui, &kit, 0.0);
    });
    out.textures_delta.clear();

    let tab = |pressed| egui::Event::Key {
        key: egui::Key::Tab,
        physical_key: None,
        pressed,
        repeat: false,
        modifiers: egui::Modifiers::NONE,
    };
    let mut raw = RawInput::default();
    raw.events.extend([tab(true), tab(false)]);
    let mut focused_out = ctx.run_ui(raw, |ui| {
        stage.show(ui, &kit, 0.0);
    });
    focused_out.textures_delta.clear();

    let hits = &stage.drawn().unwrap().hits;
    let b1_rect = hits.get("b1").and_then(|h| h.tap).expect("b1 tap rect");
    let b2_rect = hits.get("b2").and_then(|h| h.tap).expect("b2 tap rect");

    let mut b2_paint_idx = None;
    let mut focus_ring_idx = None;
    for (idx, clipped) in focused_out.shapes.iter().enumerate() {
        if let Shape::Rect(r) = &clipped.shape {
            if (f64::from(r.rect.left()) - b2_rect[0]).abs() < 2.0
                && (f64::from(r.rect.width()) - b2_rect[2]).abs() < 2.0
            {
                b2_paint_idx = Some(idx);
            }
            if r.stroke.width >= 1.9
                && (f64::from(r.rect.left()) - b1_rect[0]).abs() < 4.0
                && (f64::from(r.rect.width()) - b1_rect[2]).abs() < 6.0
            {
                focus_ring_idx = Some(idx);
            }
        }
    }
    let b2_idx = b2_paint_idx.expect("neighbor button shape");
    let ring_idx = focus_ring_idx.expect("second-pass focus ring shape");
    assert!(
        ring_idx > b2_idx,
        "focus ring at {ring_idx} must paint after neighbor button at {b2_idx}"
    );
}

#[test]
fn disabled_split_and_menu_buttons_disable_their_menu_triggers() {
    let mut stage = staged(serde_json::json!({
        "type": "screen",
        "id": "s",
        "blocks": [
            {
                "type": "button",
                "id": "split-off",
                "label": "Merge",
                "action": "merge",
                "enabled": false,
                "menu": [{"label": "Squash", "action": "squash"}]
            },
            {
                "type": "button",
                "id": "menu-off",
                "label": "Export",
                "enabled": false,
                "menu": [{"label": "CSV", "action": "csv"}]
            }
        ]
    }));
    pass(&mut stage);
    let hits = &stage.drawn().unwrap().hits;
    assert!(!hits["split-off"].live, "split primary should be disabled");
    let split_menu = hits
        .iter()
        .find(|(k, _)| k.contains("split-off") && k.contains("menu"))
        .map(|(_, h)| h)
        .expect("split menu hit");
    assert!(!split_menu.live, "split menu trigger should be disabled");
    let menu_only = hits
        .iter()
        .find(|(k, _)| k.contains("menu-off") && k.contains("Export"))
        .map(|(_, h)| h)
        .expect("menu-only hit");
    assert!(!menu_only.live, "menu-only trigger should be disabled");
}
