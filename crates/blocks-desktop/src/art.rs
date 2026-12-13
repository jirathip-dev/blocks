use blocks::theme::Theme;
use blocks::{Figure, Tone};
use egui::{vec2, Align2, Color32, CornerRadius, FontId, RichText, Sense, Ui};

use crate::bidi;

/// The `Theme` port: a figure's art and a pack's words.
pub trait Art {
    fn figure(&self, f: &Figure, ui: &mut Ui) -> bool;
    fn word(&self, key: &str) -> Option<&str>;
}

/// No art: each state's glyph, the plain words.
#[derive(Clone, Copy, Debug, Default)]
pub struct Plain;

/// A pack's words; its sprites wait for an SVG reader.
#[derive(Clone, Debug)]
pub struct Pack(pub Theme);

pub(crate) fn is_picture_src(s: &str) -> bool {
    let ext = std::path::Path::new(s).extension();
    s.starts_with("asset:")
        || s.starts_with("http://")
        || s.starts_with("https://")
        || s.starts_with("data:")
        || ext.is_some_and(|e| {
            e.eq_ignore_ascii_case("png") || e.eq_ignore_ascii_case("webp") || e.eq_ignore_ascii_case("jpg")
        })
}

fn glyph(t: &Tone) -> Option<(&'static str, &'static str)> {
    Some(match t {
        Tone::Working => ("●", "working"),
        Tone::Needs => ("!", "needs you"),
        Tone::Fail => ("✗", "failed"),
        Tone::Done => ("✓", "done"),
        Tone::Idle => ("○", "idle"),
        Tone::Other(s) if s == "merged" => ("✓", "merged"),
        _ => return None,
    })
}

pub(crate) fn coat_palette(coat: Option<&str>, seed: &str) -> (Color32, Color32) {
    const PALETTE: [(Color32, Color32); 6] = [
        (Color32::from_rgb(20, 48, 36), Color32::from_rgb(74, 222, 128)),
        (Color32::from_rgb(20, 44, 52), Color32::from_rgb(45, 212, 191)),
        (Color32::from_rgb(24, 38, 62), Color32::from_rgb(96, 165, 250)),
        (Color32::from_rgb(54, 42, 18), Color32::from_rgb(250, 204, 21)),
        (Color32::from_rgb(56, 32, 22), Color32::from_rgb(251, 146, 60)),
        (Color32::from_rgb(44, 28, 58), Color32::from_rgb(192, 132, 252)),
    ];
    match coat {
        Some("emerald" | "green") => PALETTE[0],
        Some("teal" | "cyan") => PALETTE[1],
        Some("blue" | "indigo") => PALETTE[2],
        Some("amber" | "yellow") => PALETTE[3],
        Some("orange" | "claude") => PALETTE[4],
        Some("violet" | "purple") => PALETTE[5],
        _ => {
            let hash = seed
                .bytes()
                .fold(0usize, |acc, b| acc.wrapping_mul(31).wrapping_add(usize::from(b)));
            PALETTE.get(hash % PALETTE.len()).copied().unwrap_or(PALETTE[0])
        }
    }
}

fn draw_monogram(ui: &mut Ui, text: &str, coat: Option<&str>) {
    let (bg, fg) = coat_palette(coat, text);
    let (rect, _) = ui.allocate_exact_size(vec2(22.0, 22.0), Sense::hover());
    ui.painter().rect_filled(rect, CornerRadius::same(5), bg);
    ui.painter().text(
        rect.center(),
        Align2::CENTER_CENTER,
        text,
        FontId::proportional(10.0),
        fg,
    );
}

pub(crate) fn icon_glyph(icon: &str) -> Option<&str> {
    let named = match icon {
        "plus" => Some("+"),
        "gear" => Some("⚙"),
        "share" => Some("↗"),
        "info" => Some("ℹ"),
        "filter" => Some("⏷"),
        "more" => Some("…"),
        _ => None,
    };
    let word = !icon.is_empty() && icon.chars().all(|c| c.is_ascii_alphanumeric() || c == '-' || c == '_');
    named.or((!word && !icon.is_empty()).then_some(icon))
}

impl Art for Plain {
    fn figure(&self, f: &Figure, ui: &mut Ui) -> bool {
        if let Some(icon) = f.icon.as_deref().filter(|s| !is_picture_src(s)).and_then(icon_glyph) {
            let ink = f
                .coat
                .as_deref()
                .map_or_else(|| ui.visuals().weak_text_color(), |c| coat_palette(Some(c), c).1);
            bidi::label(ui, RichText::new(icon).size(15.0).color(ink));
            return true;
        }
        if let Some((g, word)) = f.state.as_ref().and_then(glyph) {
            bidi::label(ui, g).on_hover_text(word);
            return true;
        }
        if let Some(av) = f.avatar.as_deref().filter(|s| !s.is_empty()) {
            draw_monogram(ui, av, f.coat.as_deref());
            return true;
        }
        false
    }

    fn word(&self, _key: &str) -> Option<&str> {
        None
    }
}

impl Art for Pack {
    fn figure(&self, f: &Figure, ui: &mut Ui) -> bool {
        Plain.figure(f, ui)
    }

    fn word(&self, key: &str) -> Option<&str> {
        self.0.words.get(key).map(String::as_str).filter(|w| !w.is_empty())
    }
}
