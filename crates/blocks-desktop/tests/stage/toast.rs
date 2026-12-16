use crate::support::{click_at, frame, json, labels, pass};
use blocks_desktop::Stage;

#[test]
fn a_toast_draws_its_title_and_a_click_on_its_undo_sends_the_undo_action_with_its_values() {
    let ctx = egui::Context::default();
    ctx.enable_accesskit();
    let mut stage = Stage::default();
    stage.set(Some(&serde_json::from_value(json("blocks/toast.json")).unwrap()));
    let (update, _) = frame(&ctx, &mut stage, vec![]);
    assert!(
        labels(&update).iter().any(|l| l == "Archived 3 orders"),
        "{:?}",
        labels(&update)
    );
    let undo = update
        .nodes
        .iter()
        .find(|(_, n)| n.author_id() == Some("action:unarchive"))
        .and_then(|(_, n)| n.bounds())
        .expect("an undo button");
    let mid = |a: f64, b: f64| egui::emath::Numeric::from_f64(f64::midpoint(a, b));
    let sent = click_at(
        &ctx,
        &mut stage,
        egui::pos2(mid(undo.x0, undo.x1), mid(undo.y0, undo.y1)),
    );
    let ids = serde_json::from_value(serde_json::json!({"ids": ["o-4821", "o-4822", "o-4825"]})).unwrap();
    assert_eq!(sent, [("archived".to_owned(), "unarchive".to_owned(), ids)]);
}

#[test]
fn an_empty_toast_draws_its_fallback_title_else_done() {
    for (toast, want) in [
        (serde_json::json!({"type": "toast", "id": "e", "title": ""}), "Done"),
        (
            serde_json::json!({"type": "toast", "id": "e", "title": "", "fallback": {"title": "Saved"}}),
            "Saved",
        ),
    ] {
        let mut stage = Stage::default();
        stage.set(Some(&serde_json::from_value(toast).unwrap()));
        let said = labels(&pass(&mut stage));
        assert!(said.iter().any(|l| l == want), "{want}: {said:?}");
    }
}
mod alert {
    use crate::support::{click_at, frame, json, labels, node_at};
    use blocks_desktop::Stage;
    use egui::accesskit::{Live, Role};

    fn staged(path: &str) -> (egui::Context, Stage) {
        let ctx = egui::Context::default();
        ctx.enable_accesskit();
        let mut stage = Stage::default();
        stage.set(Some(&serde_json::from_value(json(path)).unwrap()));
        frame(&ctx, &mut stage, vec![]);
        (ctx, stage)
    }

    #[test]
    fn an_alert_draws_its_title_and_actions_and_a_bad_one_is_an_assertive_alert() {
        let (ctx, mut stage) = staged("blocks/alert.json");
        let (update, _) = frame(&ctx, &mut stage, vec![]);
        let mut said = labels(&update);
        said.extend(update.nodes.iter().filter_map(|(_, n)| n.label().map(String::from)));
        for want in ["Dispatch failed", "Retry dispatch", "Daemon logs"] {
            assert!(said.iter().any(|l| l == want), "{want}: {said:?}");
        }
        let root = update
            .nodes
            .iter()
            .find(|(_, n)| n.role() == Role::Alert)
            .map(|(_, n)| n)
            .expect("an alert node");
        assert_eq!(root.label(), Some("Dispatch failed"));
        let busy = update.nodes.iter().any(|(_, n)| n.live() == Some(Live::Assertive));
        assert!(busy, "a bad alert is announced at once");
        let retry = node_at(&update, "Retry dispatch");
        let sent = click_at(&ctx, &mut stage, retry);
        assert_eq!(
            sent,
            [("failed".to_owned(), "retry".to_owned(), blocks_core::Fields::new())]
        );
    }

    #[test]
    fn a_dismiss_action_sends_its_name_with_the_id_and_hides_the_alert() {
        let (ctx, mut stage) = staged("blocks/alert-stale.json");
        let (update, _) = frame(&ctx, &mut stage, vec![]);
        let x = node_at(
            &update,
            "Dismiss Runner mini-2 offline · showing a snapshot from 3m ago",
        );
        let sent = click_at(&ctx, &mut stage, x);
        let id = serde_json::from_value(serde_json::json!({"id": "stale"})).unwrap();
        assert_eq!(sent, [("stale".to_owned(), "hide-stale".to_owned(), id)]);
        let (update, _) = frame(&ctx, &mut stage, vec![]);
        assert!(
            !labels(&update).iter().any(|l| l == "Reconnect"),
            "{:?}",
            labels(&update)
        );
    }

    #[test]
    fn a_local_dismiss_hides_the_alert_and_sends_nothing() {
        let (ctx, mut stage) = staged("blocks/alert.json");
        let (update, _) = frame(&ctx, &mut stage, vec![]);
        let sent = click_at(&ctx, &mut stage, node_at(&update, "Dismiss Dispatch failed"));
        assert!(sent.is_empty(), "{sent:?}");
        let (update, _) = frame(&ctx, &mut stage, vec![]);
        assert!(
            !labels(&update).iter().any(|l| l == "Retry dispatch"),
            "{:?}",
            labels(&update)
        );
    }
}

mod skeleton {
    use std::sync::atomic::{AtomicUsize, Ordering};
    use std::sync::Arc;

    use crate::support::json;
    use blocks_desktop::{Kit, Look, Stage};
    use egui::accesskit::Role;

    fn repaints(path: &str, still: bool) -> (usize, Vec<String>) {
        let ctx = egui::Context::default();
        ctx.enable_accesskit();
        let asked = Arc::new(AtomicUsize::new(0));
        let seen = asked.clone();
        ctx.set_request_repaint_callback(move |_| {
            seen.fetch_add(1, Ordering::SeqCst);
        });
        let kit = Kit::new(Look {
            still,
            ..Look::default()
        });
        let mut stage = Stage::default();
        stage.set(Some(&serde_json::from_value(json(path)).unwrap()));
        let mut names = vec![];
        for _ in 0..3 {
            let mut out = ctx.run_ui(egui::RawInput::default(), |ui| {
                stage.show(ui, &kit, 0.0);
            });
            out.textures_delta.clear();
            let update = out.platform_output.accesskit_update.unwrap();
            names = update
                .nodes
                .iter()
                .filter(|(_, n)| n.role() == Role::Status && n.is_busy())
                .filter_map(|(_, n)| n.label().map(String::from))
                .collect();
        }
        asked.store(0, Ordering::SeqCst);
        let mut out = ctx.run_ui(egui::RawInput::default(), |ui| {
            stage.show(ui, &kit, 0.0);
        });
        out.textures_delta.clear();
        (
            asked.load(Ordering::SeqCst) + usize::from(ctx.has_requested_repaint()),
            names,
        )
    }

    #[test]
    fn a_skeleton_is_a_busy_status_named_by_its_label_else_loading() {
        assert_eq!(repaints("blocks/skeleton-lanes.json", true).1, ["Loading lanes"]);
        assert_eq!(repaints("blocks/skeleton.json", true).1, ["Loading…"]);
    }

    #[test]
    fn a_skeleton_shimmers_with_motion_and_draws_still_bones_when_motion_is_off() {
        for f in ["skeleton", "skeleton-card", "skeleton-lanes", "skeleton-runs"] {
            let path = format!("blocks/{f}.json");
            assert!(repaints(&path, false).0 > 0, "{f}: the shimmer keeps asking for frames");
            assert_eq!(repaints(&path, true).0, 0, "{f}: a still look asks for no frame");
        }
    }
}
