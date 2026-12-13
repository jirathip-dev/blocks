mod decode;
mod store;
mod work;

use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::Arc;

use egui::accesskit::Role;
use egui::load::SizedTexture;
use egui::{pos2, vec2, Color32, Context, Image, Rect, Sense, Ui, Vec2, WidgetInfo};

use crate::look::Look;

type Fetch = Arc<dyn Fn(&str) -> Option<Vec<u8>> + Send + Sync>;

#[derive(Clone, Copy, PartialEq, Eq, PartialOrd, Ord)]
struct Source(u64);

static NEXT: AtomicU64 = AtomicU64::new(0);

/// Where a kit's pictures come from, and how many decoded bytes a context keeps.
#[derive(Clone)]
pub struct Pictures {
    fetch: Fetch,
    source: Source,
    budget: usize,
}

impl Pictures {
    /// Pictures fetched by `fetch`, which may block: it runs off the UI thread and gets a block's `src` as written.
    pub fn new(fetch: impl Fn(&str) -> Option<Vec<u8>> + Send + Sync + 'static) -> Self {
        Self {
            fetch: Arc::new(fetch),
            source: Source(NEXT.fetch_add(1, Ordering::Relaxed)),
            budget: 128 << 20,
        }
    }

    /// The same pictures with at most `bytes` of them kept decoded; 128 MB when not set.
    #[must_use]
    pub fn budget(self, bytes: usize) -> Self {
        Self { budget: bytes, ..self }
    }
}

#[derive(Clone, Copy, PartialEq, Eq, PartialOrd, Ord)]
pub(crate) enum Fit {
    Thumb,
    Full,
}

impl Fit {
    fn side(self) -> u32 {
        match self {
            Self::Thumb => 512,
            Self::Full => 2048,
        }
    }
}

pub(crate) enum Crop {
    Cover,
    Contain,
}

pub(crate) enum Size {
    Exact(Vec2),
    Tall { height: f32, most: f32 },
}

pub(crate) struct Frame {
    pub(crate) size: Size,
    pub(crate) fit: Fit,
    pub(crate) crop: Crop,
}

pub(crate) enum Have {
    Ready(SizedTexture),
    Loading,
    Missing,
}

impl Frame {
    pub(crate) fn room(&self, have: &Have, room: f32) -> Vec2 {
        match self.size {
            Size::Exact(v) if v.x > room => v * (room / v.x),
            Size::Exact(v) => v,
            Size::Tall { height, most } => {
                let wide = match have {
                    Have::Ready(t) if t.size.y > 0.0 => height * t.size.x / t.size.y,
                    _ => height,
                };
                vec2(wide.min(most).min(room), height)
            }
        }
    }

    fn place(&self, t: Vec2, rect: Rect) -> (Rect, Rect) {
        let full = Rect::from_min_max(pos2(0.0, 0.0), pos2(1.0, 1.0));
        if t.x <= 0.0 || t.y <= 0.0 || rect.height() <= 0.0 {
            return (rect, full);
        }
        let (want, got) = (rect.width() / rect.height(), t.x / t.y);
        match self.crop {
            Crop::Cover if got > want => {
                let span = want / got;
                (
                    rect,
                    Rect::from_min_max(pos2((1.0 - span) / 2.0, 0.0), pos2(f32::midpoint(1.0, span), 1.0)),
                )
            }
            Crop::Cover => {
                let span = got / want;
                (
                    rect,
                    Rect::from_min_max(pos2(0.0, (1.0 - span) / 2.0), pos2(1.0, f32::midpoint(1.0, span))),
                )
            }
            Crop::Contain => {
                let scale = (rect.width() / t.x).min(rect.height() / t.y);
                (Rect::from_center_size(rect.center(), t * scale), full)
            }
        }
    }

    pub(crate) fn image(&self, t: SizedTexture, size: Vec2) -> Image<'static> {
        let (_, uv) = self.place(t.size, Rect::from_min_size(pos2(0.0, 0.0), size));
        Image::from_texture(t).fit_to_exact_size(size).uv(uv)
    }
}

pub(crate) fn have(ui: &Ui, pictures: Option<&Pictures>, src: &str, frame: &Frame) -> Have {
    let Some(p) = pictures.filter(|_| !src.is_empty()) else {
        return Have::Missing;
    };
    let size = frame.room(&Have::Loading, ui.available_width());
    let cur = ui.cursor();
    let at = if ui.layout().main_dir() == egui::Direction::RightToLeft {
        pos2(cur.max.x - size.x, cur.min.y)
    } else if ui.layout().is_vertical() && ui.layout().cross_align() == egui::Align::Center {
        pos2(cur.center().x - size.x / 2.0, cur.min.y)
    } else {
        cur.min
    };
    let ask = ui.is_rect_visible(Rect::from_min_size(at, size));
    store::have(ui.ctx(), p, src, frame.fit, ask)
}

pub(crate) fn boxed(ui: &mut Ui, look: &Look, have: &Have, frame: &Frame, name: &str) {
    let size = frame.room(have, ui.available_width());
    let (rect, r) = ui.allocate_exact_size(size, Sense::hover());
    r.widget_info(|| WidgetInfo::labeled(Role::Image, true, name));
    if let Have::Ready(t) = have {
        let (at, uv) = frame.place(t.size, rect);
        ui.painter().image(t.id, at, uv, Color32::WHITE);
    } else {
        ui.painter().rect_filled(rect, 0.0, look.card(ui));
    }
}

pub(crate) fn loading(ctx: &Context) -> usize {
    store::waiting(ctx)
}
