use blocks_core::Block;
use egui::{vec2, FocusDirection, Id, Key, KeyboardShortcut, Modal, Modifiers, ScrollArea, Ui};

use crate::act::Event;
use crate::kit::Kit;
use crate::stage::Stage;

const KEY: KeyboardShortcut = KeyboardShortcut::new(Modifiers::COMMAND, Key::K);
const WIDE: f32 = 560.0;

/// The command palette: ⌘K (Ctrl K off macOS) opens the app's command screen over the stage, ↑ and ↓ walk its rows, and a run row, Esc, a click outside or the key again closes it.
#[derive(Default)]
pub struct Palette {
    stage: Stage,
    open: bool,
}

impl Palette {
    /// The command screen for the latest query; its search field's action asks the app for the next one.
    pub fn set(&mut self, screen: Option<&Block>) {
        self.stage.set(screen);
    }

    /// Whether the palette is open.
    #[must_use]
    pub fn is_open(&self) -> bool {
        self.open
    }

    /// One pass: reads the key, draws the open palette over `ui` and gives back what the user did in it.
    pub fn show(&mut self, ui: &Ui, kit: &Kit, unix_now: f64) -> Vec<Event> {
        ui.ctx()
            .data_mut(|d| d.insert_temp(Id::NULL.with("blocks-palette"), ()));
        if ui.input_mut(|i| i.consume_shortcut(&KEY)) {
            self.open = !self.open;
        }
        if !self.open {
            return vec![];
        }
        if ui.memory(|m| m.focused().is_none()) {
            ui.memory_mut(|m| m.move_focus(FocusDirection::Next));
        }
        for (key, way) in [
            (Key::ArrowDown, FocusDirection::Next),
            (Key::ArrowUp, FocusDirection::Previous),
        ] {
            if ui.input_mut(|i| i.consume_key(Modifiers::NONE, key)) {
                ui.memory_mut(|m| m.move_focus(way));
            }
        }
        let room = ui.ctx().content_rect().size();
        let (stage, mut out) = (&mut self.stage, vec![]);
        let shown = Modal::new(ui.scope_id().with("palette")).show(ui.ctx(), |ui| {
            ui.set_width(WIDE.min(room.x * 0.9));
            ScrollArea::vertical().max_height(room.y * 0.6).show(ui, |ui| {
                ui.allocate_ui(vec2(ui.available_width(), 0.0), |ui| {
                    out = stage.show(ui, kit, unix_now);
                })
            });
        });
        let ran = !out.is_empty() && ui.input(|i| i.pointer.any_click() || i.key_pressed(Key::Enter));
        if shown.should_close() || ran {
            self.open = false;
        }
        out
    }
}
