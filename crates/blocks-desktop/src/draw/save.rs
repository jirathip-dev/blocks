use std::time::Duration;

use blocks_core::{Autosave, Fields, SaveState, Tone};
use egui::{RichText, Ui};
use serde_json::Value;

use crate::act;
use crate::bidi;
use crate::cx::Cx;

const WAIT: u32 = 800;

#[derive(Clone, Default)]
struct Saving {
    wire: Option<(Option<SaveState>, Option<String>)>,
    shown: Option<SaveState>,
    values: Fields,
    due: Option<f64>,
}

fn said(s: &SaveState) -> &str {
    match s {
        SaveState::Dirty => "Unsaved changes",
        SaveState::Saving => "Saving…",
        SaveState::Saved => "Saved",
        SaveState::Conflict => "Not saved: changed elsewhere, reload to see it",
        SaveState::Other(s) => s,
    }
}

pub(super) fn save(a: &Autosave, values: Fields, ui: &mut Ui, cx: &mut Cx<'_>) {
    let key = ui.scope_id().with("autosave");
    let mut s: Saving = ui.data_mut(|d| d.get_temp(key)).unwrap_or_default();
    let wire = (a.state.clone(), a.version.clone());
    if s.wire.as_ref() != Some(&wire) {
        s = Saving {
            wire: Some(wire),
            shown: a.state.clone(),
            values: values.clone(),
            due: None,
        };
    }
    cx.rec.action(&a.action);
    let now = ui.input(|i| i.time);
    let conflict = s.shown == Some(SaveState::Conflict);
    if s.values != values && !conflict {
        s.shown = Some(SaveState::Dirty);
        s.due = Some(now + f64::from(a.wait.unwrap_or(WAIT)) / 1000.0);
    }
    s.values.clone_from(&values);
    match s.due {
        Some(due) if now >= due => {
            s.due = None;
            if cx.act_on(Some(&a.action)) {
                s.shown = Some(SaveState::Saving);
                let mut all = values;
                all.extend(a.version.clone().map(|v| ("version".to_owned(), Value::from(v))));
                act::send(cx, &a.action, all);
            }
        }
        Some(due) => ui
            .ctx()
            .request_repaint_after(Duration::from_secs_f64((due - now).max(0.0))),
        None => {}
    }
    if let Some(shown) = &s.shown {
        let ink = if conflict {
            cx.look.tone(ui, Some(&Tone::Bad))
        } else {
            cx.look.mute(ui)
        };
        bidi::label(ui, RichText::new(said(shown)).small().color(ink));
    }
    ui.data_mut(|d| d.insert_temp(key, s));
}
