use std::collections::BTreeMap;

use serde::{Deserialize, Serialize};

use super::brand::over;
use super::css::{axes, prose_vars};
use super::{
    gate, Accent, Brand, Corners, Family, Figures, FontsOver, Format, Hex, Mode, Name, Over, PerMode, Scale, Scheme,
    Sizes, Style, StyleOver, ThemeError, ThemeFormat, ThemeVariant, Tokens, ToneName, ToneOver, TypeDesign,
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
        if !raw.schemes.light.tones.keys().eq(raw.schemes.dark.tones.keys()) {
            return Err(ThemeError::Read(
                "tones: light and dark schemes must declare the same tone names".into(),
            ));
        }
        let mut misses = vec![];
        for (mode, scheme) in [(Mode::Light, &raw.schemes.light), (Mode::Dark, &raw.schemes.dark)] {
            misses.extend(gate(scheme, raw.style.fills).into_iter().map(|m| (mode, m)));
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

type ToneMap = BTreeMap<ToneName, Hex>;

fn scheme(label: &str, mode: Mode, tokens: Tokens, tones: ToneMap) -> Scheme {
    let name = if mode == Mode::Dark { "dark" } else { "light" };
    Scheme {
        label: format!("{label} {name}"),
        mode,
        tokens,
        tones,
    }
}

fn chosen(brand: &Brand, under: &Name, variant: Option<ThemeVariant>) -> Result<ThemeVariant, ThemeError> {
    match variant {
        Some(v) if v.brand != *under => Err(ThemeError::Brand {
            names: v.brand.to_string(),
            under: under.to_string(),
        }),
        Some(v) => Ok(v),
        None => Ok(ThemeVariant {
            format: brand.format,
            brand: under.clone(),
            label: None,
            colours: Over::default(),
            tones: BTreeMap::new(),
            fonts: FontsOver::default(),
            radius: None,
            space: None,
            style: StyleOver::default(),
        }),
    }
}

fn merged_tones(
    base: BTreeMap<ToneName, PerMode<Hex>>,
    over: BTreeMap<ToneName, ToneOver>,
) -> Result<PerMode<ToneMap>, ThemeError> {
    let mut light = BTreeMap::new();
    let mut dark = BTreeMap::new();
    for (name, pair) in base {
        light.insert(name.clone(), pair.light);
        dark.insert(name, pair.dark);
    }
    for (name, patch) in over {
        if let Some(h) = patch.light {
            light.insert(name.clone(), h);
        }
        if let Some(h) = patch.dark {
            dark.insert(name.clone(), h);
        }
        if !light.contains_key(&name) || !dark.contains_key(&name) {
            return Err(ThemeError::Read(format!("tones.{name}: must set both light and dark")));
        }
    }
    Ok(PerMode { dark, light })
}

fn merged(b: StyleOver, o: StyleOver, type_: TypeDesign, space: Scale, radius: Scale) -> Result<Style, ThemeError> {
    let mut labels = b.labels;
    labels.extend(o.labels);
    Ok(Style {
        format: Format::try_from(2).map_err(ThemeError::Read)?,
        type_,
        space,
        radius,
        motion: o.motion.or(b.motion).unwrap_or_default(),
        easing: o.easing.or(b.easing).unwrap_or_default(),
        figures: o.figures.or(b.figures).unwrap_or_else(Figures::omitted),
        page: o.page.or(b.page).unwrap_or_default(),
        current: o.current.or(b.current).unwrap_or_default(),
        frames: o.frames.or(b.frames).unwrap_or_default(),
        corners: o.corners.or(b.corners).unwrap_or_else(Corners::omitted),
        sizes: o.sizes.or(b.sizes).unwrap_or_else(Sizes::omitted),
        surface: o.surface.or(b.surface).unwrap_or_default(),
        fills: o.fills.or(b.fills).unwrap_or_default(),
        buttons: o.buttons.or(b.buttons).unwrap_or_default(),
        marks: o.marks.or(b.marks).unwrap_or_default(),
        sections: o.sections.or(b.sections).unwrap_or_default(),
        labels,
        prose: None,
    })
}

/// `brand`, which sits in the folder `under`, with `variant`'s values over its own, held to the gate in both modes.
pub fn resolve(brand: Brand, under: &Name, variant: Option<ThemeVariant>) -> Result<Pinned, ThemeError> {
    let v = chosen(&brand, under, variant)?;
    let label = v.label.unwrap_or(brand.label);
    let neutral = v.style.accent.or(brand.style.accent) == Some(Accent::Neutral);
    let colours = |base: &Tokens, with| {
        over(base, with).map(|mut t: Tokens| {
            if neutral {
                t.l = t.fg.clone();
                t.fk_l = t.fg.clone();
            }
            t
        })
    };
    let light = colours(&brand.colours.light, &v.colours.light)?;
    let dark = colours(&brand.colours.dark, &v.colours.dark)?;
    let tones = merged_tones(brand.tones, v.tones)?;
    let style = merged(
        brand.style,
        v.style,
        v.fonts.type_.unwrap_or(brand.fonts.type_),
        v.space.unwrap_or(brand.space),
        v.radius.unwrap_or(brand.radius),
    )?;
    Pinned::try_from(Raw {
        format: brand.format,
        schemes: PerMode {
            light: scheme(&label, Mode::Light, light, tones.light),
            dark: scheme(&label, Mode::Dark, dark, tones.dark),
        },
        label,
        style,
        text: v.fonts.text.or(brand.fonts.text),
        code: v.fonts.code.or(brand.fonts.code),
    })
}

fn vars(s: &Scheme, indent: &str) -> String {
    let mut out: String = s
        .tokens
        .all()
        .iter()
        .map(|(k, v)| format!("{indent}{k}: {};\n", v.as_str()))
        .collect();
    for (name, hex) in &s.tones {
        out.push_str(&format!("{indent}--tone-{name}: {};\n", hex.as_str()));
    }
    out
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

    /// The default style with the theme's type, radius, space, axes and labels.
    #[must_use]
    pub const fn style(&self) -> &Style {
        &self.0.style
    }

    /// The extra named tone roles this theme declares.
    #[must_use]
    pub fn tones(&self) -> Vec<String> {
        self.0.schemes.light.tones.keys().map(ToString::to_string).collect()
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
            "  color-scheme: light dark;\n  --space: {};\n  --radius: {}px;\n  --motion: {};\n  --ease: {};\n",
            f64::from(r.style.space),
            f64::from(r.style.radius) * 12.0,
            f64::from(r.style.motion),
            r.style.easing.curve(),
        );
        let font = match (&r.text, text_stack(r.style.type_)) {
            (Some(f), stack) => format!("\"{}\", {}", f.as_str(), stack.unwrap_or(CODE)),
            (None, Some(stack)) => stack.to_owned(),
            (None, None) => format!("var(--font-code, {CODE})"),
        };
        root.push_str(&format!("  --font: {font};\n  font-family: var(--font);\n"));
        if let Some(code) = &r.code {
            root.push_str(&format!("  --font-code: \"{}\", {CODE};\n", code.as_str()));
        }
        root.push_str(&prose_vars(&r.style, "  ", " ", "\n"));
        format!(
            "/* written by `blocks theme write` from the pinned theme: edit the theme and bump the pin, never this file */\n\
             :root {{\n{root}{}}}\n\
             @media (prefers-color-scheme: dark) {{\n  :root:not([data-mode=\"light\"]) {{\n{}  }}\n}}\n\
             :root[data-mode=\"light\"] {{\n  color-scheme: light;\n}}\n\
             :root[data-mode=\"dark\"] {{\n  color-scheme: dark;\n{}}}\n{}",
            vars(&r.schemes.light, "  "),
            vars(&r.schemes.dark, "    "),
            vars(&r.schemes.dark, "  "),
            axes(&r.style, |a| a.name != "type").lines().map(|l| format!("{l}\n")).collect::<String>()
        )
    }
}
