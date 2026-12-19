use std::hash::{DefaultHasher, Hash, Hasher};

use blocks_core::theme::{icon as named, Icon, IconMark, ICON_GRID, ICON_STROKE};
use blocks_core::{Act, Muted, Nav, NavBadge, NavFooter, NavLink};
use egui::epaint::PathShape;
use egui::load::TexturePoll;
use egui::{vec2, Button, Color32, Image, ImageSource, Rect, RichText, Sense, Stroke, StrokeKind, Ui};

use crate::bidi;
use crate::cx::{Cx, Draw};

pub(super) const DRAW: Option<Draw<Nav>> = Some(side);

struct Link<'a> {
    label: &'a str,
    href: Option<&'a str>,
    icon: Option<&'a str>,
    image: Option<&'a str>,
    current: bool,
    badge: Option<&'a NavBadge>,
    muted: Option<&'a Muted>,
}

impl<'a> From<&'a NavLink> for Link<'a> {
    fn from(l: &'a NavLink) -> Self {
        Self {
            label: &l.label,
            href: Some(&l.href),
            icon: l.icon.as_deref(),
            image: l.image.as_deref(),
            current: l.current == Some(true),
            badge: l.badge.as_ref(),
            muted: l.muted.as_ref(),
        }
    }
}

impl<'a> From<&'a NavFooter> for Link<'a> {
    fn from(l: &'a NavFooter) -> Self {
        Self {
            label: &l.label,
            href: l.href.as_deref(),
            icon: l.icon.as_deref(),
            image: l.image.as_deref(),
            current: l.current == Some(true),
            badge: l.badge.as_ref(),
            muted: None,
        }
    }
}

pub(super) fn side(b: &Nav, ui: &mut Ui, cx: &mut Cx<'_>) {
    if let Some(brand) = &b.brand {
        row(ui, cx, &Link::from(brand), true);
        ui.separator();
    }
    for g in &b.groups {
        if let Some(t) = &g.title {
            bidi::label(ui, RichText::new(t).small().color(cx.look.mute(ui)));
        }
        for i in &g.links {
            let parent = Link {
                label: &i.label,
                href: i.href.as_deref(),
                icon: i.icon.as_deref(),
                image: i.image.as_deref(),
                current: i.current == Some(true),
                badge: i.badge.as_ref(),
                muted: i.muted.as_ref(),
            };
            row(ui, cx, &parent, true);
            let Some(kids) = i.children.as_ref().filter(|k| !k.is_empty()) else {
                continue;
            };
            ui.indent(&i.label, |ui| {
                for c in kids {
                    row(ui, cx, &Link::from(c), false);
                }
            });
        }
    }
    if let Some(empty) = b.empty.as_deref().filter(|_| b.groups.iter().all(|g| g.links.is_empty())) {
        bidi::label(ui, RichText::new(empty).color(cx.look.mute(ui)));
    }
    if let Some(footer) = b.footer.as_ref().filter(|f| !f.is_empty()) {
        ui.separator();
        for (fi, l) in footer.iter().enumerate() {
            if let Some(acts) = l.menu.as_deref().filter(|m| !m.is_empty()) {
                foot_menu(ui, cx, fi, l, acts);
            } else {
                row(ui, cx, &Link::from(l), true);
            }
        }
    }
}

fn foot_menu(ui: &mut Ui, cx: &mut Cx<'_>, fi: usize, l: &NavFooter, acts: &[Act]) {
    let item = Link::from(l);
    ui.horizontal_wrapped(|ui| {
        let ink = if item.current { cx.look.link(ui) } else { cx.look.fg(ui) };
        icon(ui, &item, ink);
        let text = RichText::new(&l.label).color(ink);
        let text = if item.current { text.strong() } else { text };
        let b = Button::new(bidi::text(ui, text)).frame(false);
        crate::menu::acts_above(ui, cx, &format!("foot-{fi}"), b, None, acts);
        if let Some(b) = item.badge {
            bidi::label(ui, RichText::new(count(b.count)).small().color(cx.look.tone(ui, b.tone.as_ref())));
        }
    });
}

fn row(ui: &mut Ui, cx: &mut Cx<'_>, l: &Link<'_>, with_icon: bool) {
    ui.horizontal_wrapped(|ui| {
        let ink = if l.muted.is_some() {
            cx.look.mute(ui)
        } else if l.current {
            cx.look.link(ui)
        } else {
            cx.look.fg(ui)
        };
        if with_icon {
            icon(ui, l, ink);
        }
        let text = RichText::new(l.label).color(ink);
        let text = if l.current { text.strong() } else { text };
        if let Some(m) = l.muted {
            let r = ui.add(Button::new(bidi::text(ui, text)).frame(false));
            if let Some(t) = &m.tap {
                crate::act::tapped(ui, cx, t, &r);
            }
            return;
        }
        match l.href {
            Some(href) => bidi::link(ui, text, href),
            None => bidi::label(ui, text),
        };
        if let Some(b) = l.badge {
            bidi::label(ui, RichText::new(count(b.count)).small().color(cx.look.tone(ui, b.tone.as_ref())));
        }
    });
}

pub(super) fn count(n: u64) -> String {
    if n > 99 {
        "99+".into()
    } else {
        n.to_string()
    }
}

fn icon(ui: &mut Ui, l: &Link<'_>, ink: Color32) {
    let side = ui.spacing().icon_width;
    if let Some(src) = l.image.and_then(raster) {
        let image = Image::new(src).fit_to_exact_size(vec2(side, side)).alt_text(l.label);
        if let Ok(TexturePoll::Ready { .. }) = image.load_for_size(ui.ctx(), vec2(side, side)) {
            ui.add(image);
            return;
        }
    }
    if let Some(i) = l.icon.and_then(named) {
        return line_icon(ui, i, ink);
    }
    let glyph = l.icon.filter(|i| !i.is_empty()).map_or_else(
        || l.label.chars().take(1).flat_map(char::to_uppercase).collect(),
        str::to_owned,
    );
    bidi::label(ui, glyph);
}

pub(super) fn line_icon(ui: &mut Ui, i: &Icon, ink: Color32) {
    let side = ui.spacing().icon_width;
    let (rect, _) = ui.allocate_exact_size(vec2(side, side), Sense::hover());
    let k = side / ICON_GRID;
    let at = |[x, y]: [f32; 2]| rect.min + vec2(x * k, y * k);
    let stroke = Stroke::new(ICON_STROKE * k, ink);
    let p = ui.painter();
    for m in i.marks {
        match *m {
            IconMark::Line(pts) => p.add(PathShape::line(pts.iter().copied().map(at).collect(), stroke)),
            IconMark::Shape(pts) => p.add(PathShape::closed_line(pts.iter().copied().map(at).collect(), stroke)),
            IconMark::Rect { x, y, w, h, r } => {
                p.rect_stroke(Rect::from_min_size(at([x, y]), vec2(w * k, h * k)), r * k, stroke, StrokeKind::Middle)
            }
            IconMark::Circle { x, y, r } => p.circle_stroke(at([x, y]), r * k, stroke),
        };
    }
}

fn raster(src: &str) -> Option<ImageSource<'static>> {
    let Some(data) = src.strip_prefix("data:") else {
        let path = src.split(['?', '#']).next().unwrap_or(src);
        let svg = path.to_ascii_lowercase().ends_with(".svg");
        return (!svg).then(|| ImageSource::Uri(src.to_owned().into()));
    };
    let (mime, body) = data.split_once(";base64,")?;
    let ext = match mime {
        "image/png" => "png",
        "image/jpeg" => "jpg",
        "image/webp" => "webp",
        _ => return None,
    };
    let mut h = DefaultHasher::new();
    src.hash(&mut h);
    Some(ImageSource::Bytes {
        uri: format!("bytes://blocks-icon/{:016x}.{ext}", h.finish()).into(),
        bytes: base64(body)?.into(),
    })
}

fn base64(text: &str) -> Option<Vec<u8>> {
    let six = |c: u8| match c {
        b'A'..=b'Z' => Some(c - b'A'),
        b'a'..=b'z' => Some(c - b'a' + 26),
        b'0'..=b'9' => Some(c - b'0' + 52),
        b'+' | b'-' => Some(62),
        b'/' | b'_' => Some(63),
        _ => None,
    };
    let digits = text
        .bytes()
        .filter(|c| !c.is_ascii_whitespace() && *c != b'=')
        .map(six)
        .collect::<Option<Vec<u8>>>()?;
    let bytes = digits.chunks(4).flat_map(|q| {
        let n = q.iter().fold(0u32, |n, d| n << 6 | u32::from(*d)) << (6 * (4 - q.len()));
        n.to_be_bytes().into_iter().skip(1).take(q.len().saturating_sub(1))
    });
    Some(bytes.collect())
}
