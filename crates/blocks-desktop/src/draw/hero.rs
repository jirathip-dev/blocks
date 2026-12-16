use blocks_core::theme::Easing;
use blocks_core::{Act, Hero, HeroLayout};
use egui::emath::Numeric;
use egui::{pos2, Button, Id, Rect, RichText, Role, Sense, Stroke, Ui, WidgetInfo};

use crate::act;
use crate::bidi;
use crate::cx::{Cx, Draw};
use crate::picture::{Crop, Fit, Frame, Have, Size};

pub(super) const DRAW: Option<Draw<Hero>> = Some(draw);

const S4: f32 = 16.0;
const TITLE: f32 = 28.0;
const PHONE: f32 = 600.0;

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

pub(super) fn eased(e: Easing, k: f64) -> f64 {
    let curve = e.curve();
    let inner = |name: &str| curve.strip_prefix(name).and_then(|c| c.strip_suffix(')'));
    if let Some(Ok(points)) = inner("cubic-bezier(").map(|c| <[f64; 4]>::try_from(numbers(c))) {
        return bezier(points, k);
    }
    inner("linear(").map_or(k, |c| linear(&numbers(c), k))
}

struct Sizes {
    logo: f32,
    mark: f32,
    title: f32,
    sub: f32,
    pad: f32,
}

fn sizes(centred: bool, wide: bool) -> Sizes {
    match (centred, wide) {
        (false, _) => Sizes {
            logo: 3.0 * S4,
            mark: 2.5 * S4,
            title: TITLE,
            sub: 15.0,
            pad: S4,
        },
        (true, true) => Sizes {
            logo: 5.0 * S4,
            mark: 3.5 * S4,
            title: 2.0 * TITLE,
            sub: 17.5,
            pad: 4.0 * S4,
        },
        (true, false) => Sizes {
            logo: 4.0 * S4,
            mark: 2.5 * S4,
            title: 1.4 * TITLE,
            sub: 15.75,
            pad: 3.0 * S4,
        },
    }
}

fn draw(b: &Hero, ui: &mut Ui, cx: &mut Cx<'_>) {
    let centred = b.layout == Some(HeroLayout::Center);
    let s = sizes(centred, ui.available_width() >= PHONE);
    if !centred {
        ui.vertical(|ui| body(b, &s, false, ui, cx));
        return;
    }
    let key = ui.scope_id().with(("hero-tall", b.id.as_deref(), &b.title));
    let room = ui.clip_rect().height();
    let had = ui.data(|d| d.get_temp::<f32>(key)).unwrap_or(room);
    let pad = ((room - had) / 2.0).max(s.pad);
    ui.vertical_centered(|ui| {
        ui.add_space(pad);
        let tall = ui.vertical_centered(|ui| body(b, &s, true, ui, cx)).response.rect.height();
        ui.data_mut(|d| d.insert_temp(key, tall));
        ui.add_space(pad);
    });
}

fn body(b: &Hero, s: &Sizes, centred: bool, ui: &mut Ui, cx: &mut Cx<'_>) {
    let at = Entrance::of(ui, cx, b.id.as_deref());
    let look = cx.look;
    ui.scope(|ui| {
        ui.multiply_opacity(at.part(0.0));
        if let Some(logo) = b.logo.as_deref() {
            let frame = Frame {
                size: Size::Tall {
                    height: s.logo,
                    most: ui.available_width(),
                },
                fit: Fit::Thumb,
                crop: Crop::Contain,
            };
            if cx.picture(ui, logo.trim(), "", &frame) {
                ui.add_space(S4 / 2.0);
            }
        }
        let marked = b.wordmark.as_deref().is_some_and(|m| wordmark(ui, cx, m.trim(), &b.title, s.mark));
        if !marked {
            let r = bidi::label(ui, RichText::new(&b.title).size(s.title).strong().color(look.fg(ui)));
            r.widget_info(|| WidgetInfo::labeled(Role::Heading, true, &b.title));
        }
    });
    if let Some(sub) = b.subtitle.as_deref().filter(|t| !t.is_empty()) {
        ui.add_space(S4 * 0.75);
        ui.scope(|ui| {
            ui.multiply_opacity(at.part(1.0));
            bidi::label(ui, RichText::new(sub).size(s.sub).color(look.mute(ui)));
        });
    }
    if let (Some(m), Some(view)) = (&b.media, super::media::DRAW) {
        ui.add_space(S4 / 2.0);
        ui.scope(|ui| {
            ui.multiply_opacity(at.part(2.0));
            view(m, ui, cx);
        });
    }
    let acts = b.actions.as_deref().unwrap_or_default();
    if !acts.is_empty() {
        ui.add_space(S4 * if centred { 1.5 } else { 1.0 });
        ui.scope(|ui| {
            ui.multiply_opacity(at.part(PARTS));
            actions(b, acts, centred, ui, cx);
        });
    }
}

fn wordmark(ui: &mut Ui, cx: &Cx<'_>, src: &str, title: &str, height: f32) -> bool {
    let frame = Frame {
        size: Size::Tall {
            height,
            most: ui.available_width(),
        },
        fit: Fit::Full,
        crop: Crop::Contain,
    };
    let have = cx.have(ui, src, &frame);
    if matches!(have, Have::Missing) {
        return false;
    }
    let (rect, r) = ui.allocate_exact_size(frame.room(&have, ui.available_width()), Sense::hover());
    r.widget_info(|| WidgetInfo::labeled(Role::Heading, true, title));
    if let Have::Ready(t) = have {
        let whole = Rect::from_min_max(pos2(0.0, 0.0), pos2(1.0, 1.0));
        ui.painter().image(t.id, rect, whole, cx.look.fg(ui));
    }
    true
}

fn actions(b: &Hero, acts: &[Act], centred: bool, ui: &mut Ui, cx: &mut Cx<'_>) {
    let key = ui.scope_id().with(("hero-acts", b.id.as_deref(), &b.title));
    let had = ui.data(|d| d.get_temp::<f32>(key)).unwrap_or_default();
    ui.horizontal_wrapped(|ui| {
        if centred {
            ui.add_space(((ui.available_width() - had) / 2.0).max(0.0));
        }
        let from = ui.cursor().left();
        for (i, a) in acts.iter().enumerate() {
            if i == 0 {
                primary(ui, cx, a);
            } else {
                act::act(ui, cx, a);
            }
        }
        let wide = ui.min_rect().right() - from;
        ui.data_mut(|d| d.insert_temp(key, wide));
    });
}

fn primary(ui: &mut Ui, cx: &mut Cx<'_>, a: &Act) {
    let action = act::sends(a);
    let key = action.unwrap_or(&a.label);
    let on = cx.act_on(action);
    let look = cx.look;
    let text = RichText::new(&a.label).color(look.bg(ui)).strong();
    let press = Button::new(bidi::text(ui, text)).fill(look.lead(ui)).stroke(Stroke::NONE);
    if act::press_as(ui, cx, Some(key), on, action, press) {
        act::run(ui, cx, a);
    }
}
