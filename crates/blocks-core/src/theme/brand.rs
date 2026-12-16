use std::collections::BTreeMap;
use std::fmt;

use serde::{Deserialize, Serialize};
use serde_json::Value;

use super::{
    default, Backdrop, Buttons, Corners, Current, Easing, Figures, Fills, Frames, Hex, LabelRole, Marks, Miss, Mode,
    PerMode, Scale, SchemeName, Sections, Sizes, StyleLabel, Surface, Tokens, ToneName, TypeDesign,
};

/// A brand's or a variant's name: `[a-z0-9][a-z0-9-]{0,31}` and never `default`, as a scheme name.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(try_from = "String", into = "String")]
pub struct Name(String);

impl TryFrom<String> for Name {
    type Error = String;

    fn try_from(s: String) -> Result<Self, String> {
        match SchemeName::new(&s) {
            Ok(_) => Ok(Self(s)),
            Err(_) => Err(format!(
                "{s:?}: a name is a-z, 0-9 and -, at most 32, and never default"
            )),
        }
    }
}

impl From<Name> for String {
    fn from(n: Name) -> Self {
        n.0
    }
}

impl fmt::Display for Name {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.write_str(&self.0)
    }
}

/// A font family's name: 1 to 48 letters, digits, spaces, `-` or `_`, so it cannot leave its CSS string.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(try_from = "String", into = "String")]
pub struct Family(String);

impl TryFrom<String> for Family {
    type Error = String;

    fn try_from(s: String) -> Result<Self, String> {
        let ok = (1..=48).contains(&s.chars().count())
            && s.chars().all(|c| c.is_alphanumeric() || matches!(c, ' ' | '-' | '_'));
        if ok {
            Ok(Self(s))
        } else {
            Err(format!("{s:?}: a family is 1 to 48 letters, digits, spaces, - or _"))
        }
    }
}

impl From<Family> for String {
    fn from(f: Family) -> Self {
        f.0
    }
}

impl Family {
    /// The family's name as written.
    #[must_use]
    pub fn as_str(&self) -> &str {
        &self.0
    }
}

/// The theme file format a reader takes: 1.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(try_from = "u8", into = "u8")]
pub struct ThemeFormat(u8);

impl TryFrom<u8> for ThemeFormat {
    type Error = String;

    fn try_from(n: u8) -> Result<Self, String> {
        if n == 1 {
            Ok(Self(n))
        } else {
            Err(format!("format {n}: this reader takes 1"))
        }
    }
}

impl From<ThemeFormat> for u8 {
    fn from(f: ThemeFormat) -> Self {
        f.0
    }
}

/// A brand's fonts: the type design, and the families set first in the text and the code stacks.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Fonts {
    #[serde(rename = "type")]
    pub type_: TypeDesign,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub text: Option<Family>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub code: Option<Family>,
}

pick!(
    /// What the accent tokens `--l` and `--fk-l` are: the colours' own, or each mode's `--fg` for a monochrome look.
    pub Accent { Brand, Neutral }
);

/// A brand's or a variant's style: the accent, the style axes and the labels, each its brand's, else the default, when left out.
#[derive(Debug, Clone, Default, PartialEq, Deserialize)]
#[serde(deny_unknown_fields, default)]
pub struct StyleOver {
    pub accent: Option<Accent>,
    pub buttons: Option<Buttons>,
    pub page: Option<Backdrop>,
    pub figures: Option<Figures>,
    pub current: Option<Current>,
    pub frames: Option<Frames>,
    pub corners: Option<Corners>,
    pub sizes: Option<Sizes>,
    pub motion: Option<Scale>,
    pub easing: Option<Easing>,
    pub surface: Option<Surface>,
    pub fills: Option<Fills>,
    pub marks: Option<Marks>,
    pub sections: Option<Sections>,
    pub labels: BTreeMap<LabelRole, StyleLabel>,
}

/// A brand file, `themes/<brand>/theme.json`: every value a theme sets.
#[derive(Debug, Clone, PartialEq, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Brand {
    pub format: ThemeFormat,
    pub label: String,
    pub colours: PerMode<Tokens>,
    #[serde(default)]
    pub tones: BTreeMap<ToneName, PerMode<Hex>>,
    pub fonts: Fonts,
    pub radius: Scale,
    pub space: Scale,
    #[serde(default)]
    pub style: StyleOver,
}

/// A variant's colours: any tokens of either mode, by their CSS names.
#[derive(Debug, Clone, Default, PartialEq, Eq, Deserialize)]
#[serde(deny_unknown_fields, default)]
pub struct Over {
    pub dark: BTreeMap<String, Hex>,
    pub light: BTreeMap<String, Hex>,
}

/// One extra tone role in a variant: either or both modes, each its brand's when left out.
#[derive(Debug, Clone, Default, PartialEq, Eq, Deserialize)]
#[serde(deny_unknown_fields, default)]
pub struct ToneOver {
    pub dark: Option<Hex>,
    pub light: Option<Hex>,
}

/// A variant's fonts: each key its brand's when left out.
#[derive(Debug, Clone, Default, PartialEq, Eq, Deserialize)]
#[serde(deny_unknown_fields, default)]
pub struct FontsOver {
    #[serde(rename = "type")]
    pub type_: Option<TypeDesign>,
    pub text: Option<Family>,
    pub code: Option<Family>,
}

/// A variant file, `themes/<brand>/variants/<variant>.json`: its brand's name and the values it changes.
#[derive(Debug, Clone, PartialEq, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct ThemeVariant {
    pub format: ThemeFormat,
    pub brand: Name,
    #[serde(default)]
    pub label: Option<String>,
    #[serde(default)]
    pub colours: Over,
    #[serde(default)]
    pub tones: BTreeMap<ToneName, ToneOver>,
    #[serde(default)]
    pub fonts: FontsOver,
    #[serde(default)]
    pub radius: Option<Scale>,
    #[serde(default)]
    pub space: Option<Scale>,
    #[serde(default)]
    pub style: StyleOver,
}

/// Why a theme was refused.
#[derive(Debug, Clone, PartialEq)]
pub enum ThemeError {
    Read(String),
    Brand { names: String, under: String },
    Empty,
    Gate(Vec<(Mode, Miss)>),
}

impl fmt::Display for ThemeError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::Read(e) => f.write_str(e),
            Self::Brand { names, under } => write!(f, "names brand {names:?}, it sits under {under}"),
            Self::Empty => f.write_str("sets nothing"),
            Self::Gate(misses) => {
                let each: Vec<String> = misses
                    .iter()
                    .map(|(mode, m)| {
                        let mode = if *mode == Mode::Dark { "dark" } else { "light" };
                        format!("{mode}: {} is {:.2}, under {}", m.what, m.got, m.min)
                    })
                    .collect();
                write!(f, "fails the gate: {}", each.join("; "))
            }
        }
    }
}

impl std::error::Error for ThemeError {}

fn read<T: serde::de::DeserializeOwned>(json: &[u8]) -> Result<T, ThemeError> {
    serde_json::from_slice(json).map_err(|e| ThemeError::Read(e.to_string()))
}

pub(super) fn over(base: &Tokens, with: &BTreeMap<String, Hex>) -> Result<Tokens, ThemeError> {
    let mut v = serde_json::to_value(base).map_err(|e| ThemeError::Read(e.to_string()))?;
    if let Some(map) = v.as_object_mut() {
        for (k, hex) in with {
            map.insert(k.clone(), Value::String(hex.as_str().to_owned()));
        }
    }
    serde_json::from_value(v).map_err(|e| ThemeError::Read(format!("colours: {e}")))
}

impl Brand {
    /// A brand file's bytes; any key outside the format is refused by name.
    pub fn read(json: &[u8]) -> Result<Self, ThemeError> {
        read(json)
    }
}

impl ThemeVariant {
    /// A variant file's bytes; any key outside the format, or a token outside the 19, is refused by name.
    pub fn read(json: &[u8]) -> Result<Self, ThemeError> {
        let v: Self = read(json)?;
        let any = &default().light.tokens;
        over(any, &v.colours.light)?;
        over(any, &v.colours.dark)?;
        for (name, tone) in &v.tones {
            if tone.light.is_none() && tone.dark.is_none() {
                return Err(ThemeError::Read(format!("tones.{name}: sets neither light nor dark")));
            }
        }
        let fonts = &v.fonts;
        let set = v.label.is_some()
            || !v.colours.light.is_empty()
            || !v.colours.dark.is_empty()
            || !v.tones.is_empty()
            || fonts.type_.is_some()
            || fonts.text.is_some()
            || fonts.code.is_some()
            || v.radius.is_some()
            || v.space.is_some()
            || v.style != StyleOver::default();
        if set {
            Ok(v)
        } else {
            Err(ThemeError::Empty)
        }
    }
}
