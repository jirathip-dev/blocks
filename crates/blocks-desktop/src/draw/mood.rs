use std::f32::consts::FRAC_PI_2;

use blocks_core::theme::Easing;
use blocks_core::{Mood, Pose, BACK};
use egui::emath::{Numeric, Rot2};
use egui::epaint::TextShape;
use egui::{pos2, vec2, Align2, Color32, FontId, Id, Pos2, Rect, Shape, Stroke, Ui};

use crate::cx::Cx;
use crate::look::{RING, RISE};

const BEAT: f64 = 0.16;
const ARC: u16 = 4;

#[derive(Clone)]
struct Seen {
    mood: Mood,
    born: f64,
    was: Option<Pose>,
}

impl Seen {
    fn at(&self, beats: f64, ease: impl Fn(f64) -> f64) -> Pose {
        match self.was {
            Some(was) => self.mood.after(was, beats, ease),
            None => self.mood.pose(beats, ease),
        }
    }

    fn moves(&self, beats: f64) -> bool {
        match self.was {
            Some(_) => beats < BACK || self.mood.moves(beats - BACK),
            None => self.mood.moves(beats),
        }
    }
}

#[derive(Clone, Copy)]
pub(super) struct Turned {
    pivot: Pos2,
    rot: Rot2,
    lift: f32,
}

impl Turned {
    fn of(spot: Rect, p: Pose, rise: f32) -> Self {
        Self {
            pivot: spot.center_bottom(),
            rot: Rot2::from_angle(f32::from_f64(p.turn).to_radians()),
            lift: f32::from_f64(p.lift) * rise,
        }
    }

    pub(super) fn at(self, q: Pos2) -> Pos2 {
        self.pivot + self.rot * (q - self.pivot) + vec2(0.0, self.lift)
    }

    pub(super) fn angle(self) -> f32 {
        self.rot.angle()
    }

    pub(super) fn still(self) -> bool {
        self.lift == 0.0 && self.angle() == 0.0
    }

    pub(super) fn letter(self, ui: &Ui, centre: Pos2, text: String, font: FontId, ink: Color32) {
        if self.still() {
            ui.painter().text(centre, Align2::CENTER_CENTER, text, font, ink);
            return;
        }
        let g = ui.painter().layout_no_wrap(text, font, ink);
        let pos = self.at(centre) - self.rot * (g.size() / 2.0);
        ui.painter().add(TextShape::new(pos, g, ink).with_angle(self.angle()));
    }

    pub(super) fn rounded(self, ui: &Ui, r: Rect, radius: f32, fill: Color32, stroke: Stroke) {
        let radius = radius.min(r.width() / 2.0);
        let corners = [
            (pos2(r.right() - radius, r.bottom() - radius), 0.0),
            (pos2(r.left() + radius, r.bottom() - radius), 1.0),
            (pos2(r.left() + radius, r.top() + radius), 2.0),
            (pos2(r.right() - radius, r.top() + radius), 3.0),
        ];
        let points = corners
            .iter()
            .flat_map(|&(c, q)| {
                (0..=ARC).map(move |i| {
                    let a = (q + f32::from(i) / f32::from(ARC)) * FRAC_PI_2;
                    self.at(c + radius * vec2(a.cos(), a.sin()))
                })
            })
            .collect();
        ui.painter().add(Shape::convex_polygon(points, fill, stroke));
    }
}

pub(super) fn pose(ui: &Ui, cx: &Cx<'_>, key: &str, mood: Option<&Mood>, spot: Rect, half: bool) -> Turned {
    let look = cx.look;
    let rise = if half { RISE / 2.0 } else { RISE };
    let motion = look.style.as_ref().map_or(1.0, |s| f64::from(s.motion));
    let Some(mood) = mood.filter(|_| !look.still && motion > 0.0) else {
        return Turned::of(spot, Pose::default(), rise);
    };
    let easing = look.style.as_ref().map_or(Easing::Standard, |s| s.easing);
    let ease = |k: f64| super::hero::eased(easing, k);
    let beat = BEAT * motion;
    let now = ui.input(|i| i.time);
    let id = Id::unique(("mood", key));
    let seen = match ui.data(|d| d.get_temp::<Seen>(id)) {
        Some(s) if &s.mood == mood => s,
        old => {
            let was = old.map(|o| o.at((now - o.born) / beat, ease));
            let s = Seen {
                mood: mood.clone(),
                born: now,
                was,
            };
            ui.data_mut(|d| d.insert_temp(id, s.clone()));
            s
        }
    };
    let beats = (now - seen.born) / beat;
    if seen.moves(beats) {
        ui.ctx().request_repaint();
    }
    Turned::of(spot, seen.at(beats, ease), rise)
}

pub(super) fn ring(ui: &Ui, cx: &Cx<'_>, mood: Option<&Mood>, spot: Rect, t: Turned, round: bool) {
    if mood != Some(&Mood::NeedsYou) {
        return;
    }
    let look = cx.look;
    let tone = look.tone(ui, Some(&blocks_core::Tone::Warn));
    let gap = RING / 2.0;
    let out = spot.expand(gap + RING / 2.0);
    if round {
        ui.painter()
            .circle_stroke(t.at(spot.center()), out.width() / 2.0, Stroke::new(RING, tone));
        return;
    }
    t.rounded(
        ui,
        out,
        look.radius_px() + gap,
        Color32::TRANSPARENT,
        Stroke::new(RING, tone),
    );
}
