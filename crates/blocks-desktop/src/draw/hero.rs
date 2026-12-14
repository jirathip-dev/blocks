use blocks::theme::Easing;
use blocks::Hero;
use egui::emath::Numeric;
use egui::{Id, RichText, Ui};

use crate::cx::{Cx, Draw};
use crate::{act, bidi};

pub(super) const DRAW: Option<Draw<Hero>> = Some(draw);

const ENTER: f64 = 0.24;
const STAGGER: f64 = 0.06;
const PARTS: f64 = 3.0;

struct Entrance {
    since: f64,
    motion: f64,
    easing: Easing,
}

impl Entrance {
    fn of(ui: &Ui, cx: &Cx<'_>, id: Option<&str>) -> Self {
        let style = cx.look.style.as_ref();
        let motion = if cx.look.still {
            0.0
        } else {
            style.map_or(1.0, |s| f64::from(s.motion))
        };
        let easing = style.map_or(Easing::Standard, |s| s.easing);
        if motion <= 0.0 {
            return Self {
                since: 0.0,
                motion,
                easing,
            };
        }
        let key = id.map_or_else(|| ui.scope_id().with("hero"), |id| Id::unique(("hero", id)));
        let now = ui.input(|i| i.time);
        let since = now - ui.data_mut(|d| *d.get_temp_mut_or_insert_with(key, || now));
        if since < (ENTER + STAGGER * PARTS) * motion {
            ui.ctx().request_repaint();
        }
        Self { since, motion, easing }
    }

    fn part(&self, n: f64) -> f32 {
        if self.motion <= 0.0 {
            return 1.0;
        }
        let k = ((self.since - STAGGER * n * self.motion) / (ENTER * self.motion)).clamp(0.0, 1.0);
        f32::from_f64(eased(self.easing, k).clamp(0.0, 1.0))
    }
}

fn numbers(s: &str) -> Vec<f64> {
    s.split(',').filter_map(|n| n.trim().parse().ok()).collect()
}

fn bezier([x1, y1, x2, y2]: [f64; 4], k: f64) -> f64 {
    let at = |a: f64, b: f64, t: f64| 3.0 * a * t * (1.0 - t).powi(2) + 3.0 * b * t * t * (1.0 - t) + t.powi(3);
    let (mut lo, mut hi) = (0.0, 1.0);
    for _ in 0..32 {
        let mid = f64::midpoint(lo, hi);
        if at(x1, x2, mid) < k {
            lo = mid;
        } else {
            hi = mid;
        }
    }
    at(y1, y2, f64::midpoint(lo, hi))
}

fn linear(ys: &[f64], k: f64) -> f64 {
    let n = ys.windows(2).fold(0.0, |n, _| n + 1.0);
    let mut from = 0.0;
    for w in ys.windows(2) {
        let to = from + 1.0 / n;
        if let [a, b] = w {
            if k <= to {
                return a + (b - a) * (k - from) * n;
            }
        }
        from = to;
    }
    k
}

fn eased(e: Easing, k: f64) -> f64 {
    let curve = e.curve();
    let inner = |name: &str| curve.strip_prefix(name).and_then(|c| c.strip_suffix(')'));
    if let Some(Ok(points)) = inner("cubic-bezier(").map(|c| <[f64; 4]>::try_from(numbers(c))) {
        return bezier(points, k);
    }
    inner("linear(").map_or(k, |c| linear(&numbers(c), k))
}

fn draw(b: &Hero, ui: &mut Ui, cx: &mut Cx<'_>) {
    let at = Entrance::of(ui, cx, b.id.as_deref());
    let look = cx.look;
    ui.scope(|ui| {
        ui.multiply_opacity(at.part(0.0));
        bidi::label(ui, RichText::new(&b.title).heading().strong().color(look.fg(ui)));
    });
    if let Some(s) = b.subtitle.as_deref().filter(|s| !s.is_empty()) {
        ui.scope(|ui| {
            ui.multiply_opacity(at.part(1.0));
            bidi::label(ui, RichText::new(s).color(look.mute(ui)));
        });
    }
    if let (Some(m), Some(view)) = (&b.media, super::media::DRAW) {
        ui.scope(|ui| {
            ui.multiply_opacity(at.part(2.0));
            view(m, ui, cx);
        });
    }
    let acts = b.actions.as_deref().unwrap_or_default();
    if !acts.is_empty() {
        ui.scope(|ui| {
            ui.multiply_opacity(at.part(PARTS));
            ui.horizontal_wrapped(|ui| {
                for a in acts {
                    act::act(ui, cx, a);
                }
            });
        });
    }
}
