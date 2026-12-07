use std::collections::BTreeMap;

use serde::{Deserialize, Serialize};

use super::brand::over;
use super::{
    gate, Backdrop, Brand, Buttons, Corners, Current, Easing, Family, Figures, Fills, FontsOver, Format, Frames, Marks,
    Mode, Name, Over, PerMode, Scale, Scheme, Sections, Sizes, Style, Surface, ThemeError, ThemeFormat, ThemeVariant,
    Tokens, TypeDesign,
};

const CODE: &str = "ui-monospace, SFMono-Regular, Menlo, monospace";

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
struct Raw {
    format: ThemeFormat,
    label: String,
    schemes: PerMode<Scheme>,
    style: Style,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    text: Option<Family>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    code: Option<Family>,
}

/// A theme that resolved and passed the gate: `resolve` and `read` are the only ways to make one.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(try_from = "Raw", into = "Raw")]
pub struct Pinned(Raw);

impl TryFrom<Raw> for Pinned {
    type Error = ThemeError;

    fn try_from(raw: Raw) -> Result<Self, ThemeError> {
        let mut misses = vec![];
        for (mode, scheme) in [(Mode::Light, &raw.schemes.light), (Mode::Dark, &raw.schemes.dark)] {
            misses.extend(gate(scheme, Fills::Tint).into_iter().map(|m| (mode, m)));
        }
        if misses.is_empty() {
            Ok(Self(raw))
        } else {
            Err(ThemeError::Gate(misses))
        }
    }
}

impl From<Pinned> for Raw {
    fn from(p: Pinned) -> Self {
        p.0
    }
}

fn scheme(label: &str, mode: Mode, tokens: Tokens) -> Scheme {
    let name = if mode == Mode::Dark { "dark" } else { "light" };
    Scheme {
        label: format!("{label} {name}"),
        mode,
        tokens,
    }
}

/// `brand`, which sits in the folder `under`, with `variant`'s values over its own, held to the gate in both modes.
pub fn resolve(brand: Brand, under: &Name, variant: Option<ThemeVariant>) -> Result<Pinned, ThemeError> {
    let v = match variant {
        Some(v) if v.brand != *under => {
            return Err(ThemeError::Brand {
                names: v.brand.to_string(),
                under: under.to_string(),
            })
        }
        Some(v) => v,
        None => ThemeVariant {
            format: brand.format,
            brand: under.clone(),
            label: None,
            colours: Over::default(),
            fonts: FontsOver::default(),
            radius: None,
            space: None,
        },
    };
    let label = v.label.unwrap_or(brand.label);
    let light = over(&brand.colours.light, &v.colours.light)?;
    let dark = over(&brand.colours.dark, &v.colours.dark)?;
    let style = Style {
        format: Format::try_from(2).map_err(ThemeError::Read)?,
        type_: v.fonts.type_.unwrap_or(brand.fonts.type_),
        space: v.space.unwrap_or(brand.space),
        radius: v.radius.unwrap_or(brand.radius),
        motion: Scale::default(),
        easing: Easing::default(),
        figures: Figures::default(),
        page: Backdrop::default(),
        current: Current::default(),
        frames: Frames::default(),
        corners: Corners::default(),
        sizes: Sizes::default(),
        surface: Surface::default(),
        fills: Fills::default(),
        buttons: Buttons::default(),
        marks: Marks::default(),
        sections: Sections::default(),
        labels: BTreeMap::new(),
    };
    Pinned::try_from(Raw {
        format: brand.format,
        schemes: PerMode {
            light: scheme(&label, Mode::Light, light),
            dark: scheme(&label, Mode::Dark, dark),
        },
        label,
        style,
        text: v.fonts.text.or(brand.fonts.text),
        code: v.fonts.code.or(brand.fonts.code),
    })
}

fn vars(s: &Scheme, indent: &str) -> String {
    s.tokens
        .all()
        .iter()
        .map(|(k, v)| format!("{indent}{k}: {};\n", v.as_str()))
        .collect()
}

fn text_stack(type_: TypeDesign) -> Option<&'static str> {
    match type_ {
        TypeDesign::Default => Some("system-ui, -apple-system, \"Segoe UI\", Roboto, sans-serif"),
        TypeDesign::Serif => Some("ui-serif, Georgia, Cambria, serif"),
        TypeDesign::Inter => Some("Inter, -apple-system, BlinkMacSystemFont, \"Segoe UI\", sans-serif"),
        TypeDesign::Mono => None,
    }
}

impl Pinned {
    /// A resolved theme as `json` wrote it, held to the gate again.
    pub fn read(json: &str) -> Result<Self, ThemeError> {
        let raw: Raw = serde_json::from_str(json).map_err(|e| ThemeError::Read(e.to_string()))?;
        Self::try_from(raw)
    }

    /// The light and dark schemes, labelled `<label> light` and `<label> dark`.
    #[must_use]
    pub const fn schemes(&self) -> &PerMode<Scheme> {
        &self.0.schemes
    }

    /// The default style with the theme's type, radius and space.
    #[must_use]
    pub const fn style(&self) -> &Style {
        &self.0.style
    }

    /// The resolved theme as JSON, for code that cannot read CSS.
    #[must_use]
    pub fn json(&self) -> String {
        serde_json::to_string_pretty(self).map(|s| s + "\n").unwrap_or_default()
    }

    /// The app's `tokens.css`: only what a theme sets, the device's mode unless the root's `data-mode` forces one.
    #[must_use]
    pub fn css(&self) -> String {
        let r = &self.0;
        let mut root = format!(
            "  color-scheme: light dark;\n  --space: {};\n  --radius: {}px;\n",
            f64::from(r.style.space),
            f64::from(r.style.radius) * 12.0
        );
        let font = match (&r.text, text_stack(r.style.type_)) {
            (Some(f), stack) => Some(format!("\"{}\", {}", f.as_str(), stack.unwrap_or(CODE))),
            (None, stack) => stack.map(str::to_owned),
        };
        if let Some(font) = font {
            root.push_str(&format!("  --font: {font};\n  font-family: var(--font);\n"));
        }
        if let Some(code) = &r.code {
            root.push_str(&format!("  --font-code: \"{}\", {CODE};\n", code.as_str()));
        }
        format!(
            "/* written by `blocks theme write` from the pinned theme: edit the theme and bump the pin, never this file */\n\
             :root {{\n{root}{}}}\n\
             @media (prefers-color-scheme: dark) {{\n  :root:not([data-mode=\"light\"]) {{\n{}  }}\n}}\n\
             :root[data-mode=\"light\"] {{\n  color-scheme: light;\n}}\n\
             :root[data-mode=\"dark\"] {{\n  color-scheme: dark;\n{}}}\n",
            vars(&r.schemes.light, "  "),
            vars(&r.schemes.dark, "    "),
            vars(&r.schemes.dark, "  ")
        )
    }
}
