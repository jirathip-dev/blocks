use std::hash::{DefaultHasher, Hash, Hasher};

use blocks::{Nav, NavBadge, NavLink};
use egui::load::TexturePoll;
use egui::{vec2, Image, ImageSource, RichText, Ui};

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
        for l in footer {
            row(ui, cx, &Link::from(l), true);
        }
    }
}

fn row(ui: &mut Ui, cx: &Cx<'_>, l: &Link<'_>, with_icon: bool) {
    ui.horizontal_wrapped(|ui| {
        if with_icon {
            icon(ui, l);
        }
        let ink = if l.current { cx.look.link(ui) } else { cx.look.fg(ui) };
        let text = RichText::new(l.label).color(ink);
        let text = if l.current { text.strong() } else { text };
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

fn icon(ui: &mut Ui, l: &Link<'_>) {
    let side = ui.spacing().icon_width;
    if let Some(src) = l.image.and_then(raster) {
        let image = Image::new(src).fit_to_exact_size(vec2(side, side)).alt_text(l.label);
        if let Ok(TexturePoll::Ready { .. }) = image.load_for_size(ui.ctx(), vec2(side, side)) {
            ui.add(image);
            return;
        }
    }
    let glyph = l.icon.filter(|i| !i.is_empty()).map_or_else(
        || l.label.chars().take(1).flat_map(char::to_uppercase).collect(),
        str::to_owned,
    );
    bidi::label(ui, glyph);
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
