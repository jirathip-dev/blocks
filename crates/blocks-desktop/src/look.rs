use blocks_core::theme::{
    default, Buttons, Corners, LabelCase, LabelRole, Mode, PerMode, ProseMetrics, ProseRole, Scheme, Sizes, Style,
    Surface, Tokens,
};
use blocks_core::{ProsePreset, ProseRhythm, Tone};
use egui::emath::Numeric;
use egui::epaint::text::{FontData, FontInsert, FontPriority, InsertFontFamily};
use egui::{vec2, Color32, CornerRadius, CursorIcon, FontFamily, Frame, Margin, Shadow, Stroke, TextStyle, Ui};

pub(crate) const TAP: f32 = 44.0;
pub(crate) const FACE: f32 = 28.0;
pub(crate) const FACE_ROW: f32 = 36.0;
pub(crate) const FACE_TOP: f32 = 56.0;
pub(crate) const TILE: f32 = 72.0;
pub(crate) const TILE_TALL: f32 = 88.0;
pub(crate) const RING: f32 = 2.0;
pub(crate) const RISE: f32 = 8.0;
pub(crate) const MARK: f32 = 3.0;
const FS: f32 = 14.0;
const FS_META: f32 = 12.0;
const FS_FIT: f32 = 13.0;
const FS_META_FIT: f32 = 11.0;
const S2: f32 = 8.0;
pub(crate) const S4: f32 = 16.0;
const RADIUS: f32 = 12.0;
const PILL: u8 = 255;
const TITLE: f32 = 1.7;
const GLASS_FILL: u8 = 214;

/// The look a stage draws with: the scheme pair, a mode or the OS's, the app's style, its faces first to last, motion off when `still`, and glass drawn opaque when `opaque`: the app passes its OS's reduce transparency, since egui reports none.
#[derive(Clone, Debug)]
pub struct Look {
    pub schemes: PerMode<Scheme>,
    pub mode: Option<Mode>,
    pub style: Option<Style>,
    pub faces: Vec<FontData>,
    pub still: bool,
    pub opaque: bool,
}

impl Default for Look {
    fn default() -> Self {
        Self {
            schemes: default().clone(),
            mode: None,
            style: None,
            faces: vec![],
            still: false,
            opaque: false,
        }
    }
}

fn color(hex: &str) -> Color32 {
    let byte = |i: usize| {
        hex.get(i..i + 2)
            .and_then(|d| u8::from_str_radix(d, 16).ok())
            .unwrap_or(255)
    };
    Color32::from_rgba_unmultiplied(byte(1), byte(3), byte(5), byte(7))
}

fn mix(a: Color32, b: Color32, t: f32) -> Color32 {
    let blend = |x: u8, y: u8| -> u8 {
        let v = (f32::from(x) * (1.0 - t) + f32::from(y) * t).round().clamp(0.0, 255.0);
        f32_to_u8(v)
    };
    Color32::from_rgba_unmultiplied(blend(a.r(), b.r()), blend(a.g(), b.g()), blend(a.b(), b.b()), a.a())
}

fn f32_to_u8(v: f32) -> u8 {
    let mut lo = 0u8;
    let mut hi = 255u8;
    while lo < hi {
        let mid = lo + (hi - lo).div_ceil(2);
        if f32::from(mid) <= v {
            lo = mid;
        } else {
            hi = mid - 1;
        }
    }
    lo
}

impl Look {
    pub(crate) fn space(&self) -> f32 {
        self.style.as_ref().map_or(1.0, |s| f32::from_f64(f64::from(s.space)))
    }

    pub(crate) fn radius_px(&self) -> f32 {
        let scale = self.style.as_ref().map_or(1.0, |s| f32::from_f64(f64::from(s.radius)));
        RADIUS * scale
    }

    pub(crate) fn is_dark(&self, ui: &Ui) -> bool {
        self.mode.map_or(ui.visuals().dark_mode, |m| m == Mode::Dark)
    }

    fn nested_corners(&self) -> bool {
        self.style.as_ref().is_none_or(|s| s.corners != Corners::One)
    }

    pub(crate) fn radius(&self) -> CornerRadius {
        CornerRadius::from(self.radius_px())
    }

    pub(crate) fn control_radius(&self) -> CornerRadius {
        let r = self.radius_px();
        if self.nested_corners() {
            CornerRadius::from((r * 2.0 / 3.0).round())
        } else {
            CornerRadius::from(r)
        }
    }

    pub(crate) fn pill_radius(&self) -> CornerRadius {
        if self.nested_corners() && self.radius_px() > 0.0 {
            CornerRadius::same(PILL)
        } else {
            self.radius()
        }
    }

    pub(crate) fn buttons(&self) -> Buttons {
        self.style.as_ref().map_or(Buttons::Filled, |s| s.buttons)
    }

    fn font_sizes(&self) -> (f32, f32) {
        if self.style.as_ref().is_some_and(|s| s.sizes == Sizes::Fit) {
            (FS_FIT, FS_META_FIT)
        } else {
            (FS, FS_META)
        }
    }

    pub(crate) fn margin(&self) -> f32 {
        (S4 * self.space()).round()
    }

    pub(crate) fn prose_base(&self) -> f64 {
        f64::from(self.font_sizes().0)
    }

    pub(crate) fn prose_metrics(&self, role: ProseRole, rhythm: Option<&ProseRhythm>) -> ProseMetrics {
        let preset_role = |p: &ProsePreset| match p {
            ProsePreset::Compact => Some(ProseRole::Compact),
            ProsePreset::Body => Some(ProseRole::Body),
            ProsePreset::Doc => Some(ProseRole::Doc),
            ProsePreset::Other(_) => None,
        };
        let (explicit, knobs) = match rhythm {
            Some(ProseRhythm::Preset(p)) => (preset_role(p), (None, None, None)),
            Some(ProseRhythm::Knobs(k)) => (
                k.preset.as_ref().and_then(preset_role),
                (
                    k.size.as_ref().and_then(serde_json::Number::as_f64),
                    k.leading.as_ref().and_then(serde_json::Number::as_f64),
                    k.flow.as_ref().and_then(serde_json::Number::as_f64),
                ),
            ),
            None => (None, (None, None, None)),
        };
        let sp = f64::from(self.space());
        ProseMetrics::resolve(
            self.prose_base(),
            role,
            explicit,
            knobs,
            self.style.as_ref().and_then(|s| s.prose.as_ref()),
            (4.0 * sp, f64::from(S2) * sp),
        )
    }

    pub(crate) fn hover(&self, ui: &Ui) -> Color32 {
        mix(self.card(ui), self.fg(ui), 0.08)
    }

    pub(crate) fn well(&self, ui: &Ui) -> Color32 {
        if self.mode.map_or(ui.visuals().dark_mode, |m| m == Mode::Dark) {
            mix(self.bg(ui), Color32::BLACK, 0.3)
        } else {
            self.card(ui)
        }
    }

    pub(crate) fn cat(&self, ui: &Ui, i: usize) -> Color32 {
        let mode = self.mode.unwrap_or(if ui.visuals().dark_mode {
            Mode::Dark
        } else {
            Mode::Light
        });
        let hues = blocks_core::theme::series(mode);
        hues.get(i % hues.len()).map_or_else(|| self.lead(ui), |h| color(h))
    }

    pub(crate) fn accent_tint(&self, ui: &Ui) -> Color32 {
        mix(self.card(ui), self.link(ui), 0.18)
    }

    /// Applies this look's palette, spacing, and widget visuals directly to an egui context.
    pub fn apply(&self, ctx: &egui::Context) {
        ctx.style_mut_of(egui::Theme::Dark, |s| self.apply_style(s, true));
        ctx.style_mut_of(egui::Theme::Light, |s| self.apply_style(s, false));
    }

    pub(crate) fn dress(&self, ui: &mut Ui) {
        for (i, face) in self.faces.iter().enumerate().rev() {
            let first = InsertFontFamily {
                family: FontFamily::Proportional,
                priority: FontPriority::Highest,
            };
            let name = format!("blocks-face-{i}");
            if !ui.ctx().fonts(|f| f.definitions().font_data.contains_key(&name)) {
                ui.ctx().add_font(FontInsert::new(&name, face.clone(), vec![first]));
                ui.ctx().request_repaint();
            }
        }
        let dark = self.mode.map_or(ui.visuals().dark_mode, |m| m == Mode::Dark);
        self.apply_style(ui.style_mut(), dark);
    }

    fn apply_style(&self, s: &mut egui::Style, dark: bool) {
        let t = self.tokens_for(dark);
        let gap = (S2 * self.space()).round();
        let (r, rc, bg, fg, card, edge, rule, link) = (
            self.radius(),
            self.control_radius(),
            color(t.bg.as_str()),
            color(t.fg.as_str()),
            color(t.card.as_str()),
            color(t.edge.as_str()),
            color(t.line.as_str()),
            color(t.link.as_str()),
        );
        let (fs, fs_meta) = self.font_sizes();
        let hover = mix(card, fg, 0.08);
        let active = mix(card, fg, 0.14);
        s.spacing.item_spacing = vec2(gap, gap);
        s.spacing.button_padding = vec2((S2 * self.space() + 2.0).round(), (4.0 * self.space()).round());
        s.visuals.interact_cursor = Some(CursorIcon::PointingHand);
        let v = &mut s.visuals;
        v.panel_fill = bg;
        v.window_fill = card;
        v.window_stroke = Stroke::new(1.0, edge);
        v.window_shadow = Shadow::NONE;
        if let Some((fill, stroke, shadow)) = self.glass(dark, card, fg, edge) {
            (v.window_fill, v.window_stroke, v.window_shadow) = (fill, stroke, shadow);
        }
        v.faint_bg_color = card;
        v.extreme_bg_color = bg;
        v.code_bg_color = mix(card, fg, 0.06);
        v.hyperlink_color = link;
        v.window_corner_radius = r;
        v.menu_corner_radius = r;
        v.text_edit_bg_color = Some(card);
        v.selection.bg_fill = mix(card, link, 0.30);
        v.selection.stroke = Stroke::new(1.0, link);
        dress_widgets(&mut v.widgets, (bg, fg, card, edge, rule, link, hover, active), rc);
        if self
            .style
            .as_ref()
            .is_some_and(|s| s.frames == blocks_core::theme::Frames::Fill)
        {
            v.widgets.inactive.bg_stroke = Stroke::NONE;
            v.widgets.hovered.bg_stroke = Stroke::new(1.0, edge);
            v.widgets.active.bg_stroke = v.selection.stroke;
            v.widgets.hovered.weak_bg_fill = hover;
            v.widgets.inactive.weak_bg_fill = card;
            v.text_edit_bg_color = Some(mix(bg, fg, 0.055));
        }
        for (style, font) in &mut s.text_styles {
            font.size = match style {
                TextStyle::Heading => fs * TITLE,
                TextStyle::Small => fs_meta,
                _ => fs,
            };
        }
    }

    fn scheme_for(&self, dark: bool) -> &Scheme {
        let dark = self.mode.map_or(dark, |m| m == Mode::Dark);
        if dark {
            &self.schemes.dark
        } else {
            &self.schemes.light
        }
    }

    fn tokens_for(&self, dark: bool) -> &Tokens {
        &self.scheme_for(dark).tokens
    }

    fn scheme(&self, ui: &Ui) -> &Scheme {
        self.scheme_for(ui.visuals().dark_mode)
    }

    fn tokens(&self, ui: &Ui) -> &Tokens {
        &self.scheme(ui).tokens
    }

    pub(crate) fn bg(&self, ui: &Ui) -> Color32 {
        color(self.tokens(ui).bg.as_str())
    }

    pub(crate) fn fg(&self, ui: &Ui) -> Color32 {
        color(self.tokens(ui).fg.as_str())
    }

    pub(crate) fn mute(&self, ui: &Ui) -> Color32 {
        color(self.tokens(ui).mute.as_str())
    }

    pub(crate) fn line(&self, ui: &Ui) -> Color32 {
        color(self.tokens(ui).line.as_str())
    }

    pub(crate) fn edge(&self, ui: &Ui) -> Color32 {
        color(self.tokens(ui).edge.as_str())
    }

    pub(crate) fn scrim(&self, ui: &Ui) -> Color32 {
        color(self.tokens(ui).scrim.as_str())
    }

    pub(crate) fn card(&self, ui: &Ui) -> Color32 {
        color(self.tokens(ui).card.as_str())
    }

    pub(crate) fn surface(&self, ui: &Ui, tone: Option<&Tone>) -> Frame {
        let width = match self.style.as_ref().map(|s| s.surface) {
            Some(Surface::Solid) => 2.0,
            _ => 1.0,
        };
        let edge = tone.map_or_else(|| self.edge(ui), |t| self.tone(ui, Some(t)));
        let fill = if matches!(tone, Some(Tone::Bad)) {
            self.card(ui).lerp_to_gamma(self.tone(ui, tone), 0.08)
        } else {
            self.card(ui)
        };
        Frame::group(ui.style())
            .fill(fill)
            .stroke((width, edge))
            .corner_radius(self.radius())
            .inner_margin(Margin::symmetric(12, 10))
    }

    fn glass(&self, dark: bool, card: Color32, fg: Color32, edge: Color32) -> Option<(Color32, Stroke, Shadow)> {
        if self.style.as_ref().is_none_or(|s| s.surface != Surface::Glass) {
            return None;
        }
        if self.opaque {
            return Some((card, Stroke::new(1.0, edge), Shadow::NONE));
        }
        let (rim, lift) = if dark { (0.16, 92) } else { (0.12, 22) };
        let shadow = Shadow {
            offset: [0, 6],
            blur: 20,
            spread: 0,
            color: Color32::from_black_alpha(lift),
        };
        let fill = Color32::from_rgba_unmultiplied(card.r(), card.g(), card.b(), GLASS_FILL);
        Some((fill, Stroke::new(1.0, fg.gamma_multiply(rim)), shadow))
    }

    pub(crate) fn floating(&self, ui: &Ui) -> Option<Frame> {
        let dark = self.mode.map_or(ui.visuals().dark_mode, |m| m == Mode::Dark);
        let (fill, stroke, shadow) = self.glass(dark, self.card(ui), self.fg(ui), self.edge(ui))?;
        Some(
            Frame::group(ui.style())
                .fill(fill)
                .stroke(stroke)
                .shadow(shadow)
                .corner_radius(CornerRadius::from(TAP / 2.0))
                .inner_margin(Margin::symmetric(12, 10)),
        )
    }

    pub(crate) fn shade(&self, ui: &Ui, shade: &str) -> Color32 {
        let t = self.tokens(ui);
        let hex = match shade {
            "--bg" => &t.bg,
            "--fg" => &t.fg,
            "--mute" => &t.mute,
            "--link" => &t.link,
            "--r" => &t.r,
            "--g" => &t.g,
            "--a" => &t.a,
            "--p" => &t.p,
            "--c" => &t.c,
            "--fk-p" => &t.fk_p,
            "--fk-g" => &t.fk_g,
            "--fk-a" => &t.fk_a,
            "--fk-c" => &t.fk_c,
            _ => return color(shade),
        };
        color(hex.as_str())
    }

    pub(crate) fn link(&self, ui: &Ui) -> Color32 {
        color(self.tokens(ui).link.as_str())
    }

    pub(crate) fn tone(&self, ui: &Ui, tone: Option<&Tone>) -> Color32 {
        let s = self.scheme(ui);
        let t = &s.tokens;
        let hex = match tone {
            Some(Tone::Ok | Tone::Done) => &t.g,
            Some(Tone::Warn | Tone::Needs) => &t.a,
            Some(Tone::Bad | Tone::Fail) => &t.r,
            Some(Tone::Info | Tone::Working) => &t.c,
            Some(Tone::Accent) => &t.p,
            Some(Tone::Mute | Tone::Idle) => &t.mute,
            Some(Tone::Other(name)) => s.tones.get(name.as_str()).unwrap_or(&t.fg),
            None => &t.fg,
        };
        color(hex.as_str())
    }

    pub(crate) fn tint(&self, ui: &Ui, ink: Color32, amount: f32) -> Color32 {
        mix(self.card(ui), ink, amount)
    }

    pub(crate) fn bg_tint(&self, ui: &Ui, ink: Color32, amount: f32) -> Color32 {
        mix(self.bg(ui), ink, amount)
    }

    pub(crate) fn badge_pill(&self, ui: &mut Ui, text: &str, tone: Option<&Tone>) -> egui::Response {
        self.badge_pill_styled(ui, text, tone, false)
    }

    pub(crate) fn chip_pill(&self, ui: &mut Ui, text: &str, fill: Color32, dark: bool, mono: bool) -> egui::Response {
        let night = self.mode.map_or(ui.visuals().dark_mode, |m| m == Mode::Dark);
        let ink = if dark == night { self.fg(ui) } else { self.bg(ui) };
        let mut rt = egui::RichText::new(text).small().color(ink);
        if mono {
            rt = rt.monospace();
        }
        Frame::new()
            .fill(fill)
            .stroke(Stroke::new(1.0, fill))
            .corner_radius(self.pill_radius())
            .inner_margin(Margin::symmetric(6, 2))
            .show(ui, |ui| crate::bidi::label(ui, rt))
            .inner
    }

    pub(crate) fn badge_pill_styled(&self, ui: &mut Ui, text: &str, tone: Option<&Tone>, mono: bool) -> egui::Response {
        let ink = self.tone(ui, tone);
        let mut chars = text.chars();
        let single_icon = chars
            .next()
            .is_some_and(|ch| chars.next().is_none() && matches!(ch, '✓' | '✔' | '\u{e000}'..='\u{f8ff}'));
        if single_icon {
            return crate::bidi::label(ui, egui::RichText::new(text).strong().color(ink));
        }
        let colored = matches!(
            tone,
            Some(
                Tone::Ok
                    | Tone::Done
                    | Tone::Warn
                    | Tone::Needs
                    | Tone::Bad
                    | Tone::Fail
                    | Tone::Info
                    | Tone::Working
                    | Tone::Accent
            )
        ) || matches!(tone, Some(Tone::Other(name)) if self.scheme(ui).tones.contains_key(name.as_str()));
        let fill = if colored {
            self.tint(ui, ink, 0.14)
        } else {
            self.tint(ui, self.mute(ui), 0.10)
        };
        let border = if colored {
            self.tint(ui, ink, 0.28)
        } else {
            self.line(ui)
        };
        let mut rt = egui::RichText::new(text).small().color(ink);
        if mono {
            rt = rt.monospace();
        }
        Frame::new()
            .fill(fill)
            .stroke(Stroke::new(1.0, border))
            .corner_radius(self.pill_radius())
            .inner_margin(Margin::symmetric(6, 2))
            .show(ui, |ui| crate::bidi::label(ui, rt))
            .inner
    }

    pub(crate) fn lead(&self, ui: &Ui) -> Color32 {
        color(self.tokens(ui).l.as_str())
    }

    pub(crate) fn series(&self, ui: &Ui, tone: Option<&Tone>, i: usize) -> Color32 {
        let s = self.scheme(ui);
        let t = &s.tokens;
        let order = [&t.l, &t.c, &t.a, &t.p, &t.g];
        let hex = match tone {
            Some(Tone::Ok) => &t.g,
            Some(Tone::Warn) => &t.a,
            Some(Tone::Bad) => &t.r,
            Some(Tone::Info) => &t.c,
            Some(Tone::Accent) => &t.p,
            Some(Tone::Mute) => &t.mute,
            Some(Tone::Other(name)) => s
                .tones
                .get(name.as_str())
                .unwrap_or_else(|| order.get(i % order.len()).copied().unwrap_or(&t.l)),
            _ => order.get(i % order.len()).copied().unwrap_or(&t.l),
        };
        color(hex.as_str())
    }

    pub(crate) fn label(&self, role: LabelRole, text: &str) -> String {
        let Some(l) = self.style.as_ref().and_then(|s| s.labels.get(&role)) else {
            return text.into();
        };
        let text = match l.case {
            LabelCase::Upper => text.to_uppercase(),
            LabelCase::Lower => text.to_lowercase(),
            LabelCase::AsIs => text.into(),
        };
        format!(
            "{}{text}{}",
            String::from(l.prefix.clone()),
            String::from(l.suffix.clone())
        )
    }
}

fn dress_widgets(
    w: &mut egui::style::Widgets,
    (bg, fg, card, edge, rule, link, hover, active): (
        Color32,
        Color32,
        Color32,
        Color32,
        Color32,
        Color32,
        Color32,
        Color32,
    ),
    r: CornerRadius,
) {
    w.noninteractive.bg_fill = bg;
    w.noninteractive.weak_bg_fill = Color32::TRANSPARENT;
    w.noninteractive.bg_stroke = Stroke::new(1.0, rule);
    w.noninteractive.fg_stroke = Stroke::new(1.0, fg);
    w.inactive.bg_fill = card;
    w.inactive.weak_bg_fill = Color32::TRANSPARENT;
    w.inactive.bg_stroke = Stroke::new(1.0, edge);
    w.inactive.fg_stroke = Stroke::new(1.0, fg);
    w.hovered.bg_fill = hover;
    w.hovered.weak_bg_fill = hover;
    w.hovered.bg_stroke = Stroke::new(1.0, edge);
    w.hovered.fg_stroke = Stroke::new(1.0, fg);
    w.hovered.expansion = 0.0;
    for s in [&mut w.active, &mut w.open] {
        s.bg_fill = active;
        s.weak_bg_fill = active;
        s.bg_stroke = Stroke::new(1.0, link);
        s.fg_stroke = Stroke::new(1.0, fg);
        s.expansion = 0.0;
    }
    for s in [
        &mut w.noninteractive,
        &mut w.inactive,
        &mut w.hovered,
        &mut w.active,
        &mut w.open,
    ] {
        s.corner_radius = r;
    }
}
