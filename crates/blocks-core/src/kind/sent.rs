use std::str::FromStr;

use serde_json::{Number, Value};

use super::{Field, FieldValue};

/// Why one sent value did not fit its field.
#[derive(Clone, Debug, PartialEq, Eq)]
pub enum Misfit {
    Required,
    Number,
    Whole,
    Range,
    Choice,
    Shape,
    Other(String),
}

impl Misfit {
    /// The finding in `lang`: Thai for `"th"`, else English; an app's own text as written.
    #[must_use]
    pub fn said(&self, lang: &str) -> String {
        let (en, th) = match self {
            Self::Required => ("required", "ต้องกรอก"),
            Self::Number => ("not a number", "ต้องเป็นตัวเลข"),
            Self::Whole => ("not a whole number", "ต้องเป็นจำนวนเต็ม"),
            Self::Range => ("out of range", "อยู่นอกช่วง"),
            Self::Choice => ("not one of the options", "ไม่อยู่ในตัวเลือก"),
            Self::Shape => ("not what this field sends", "ค่าไม่ตรงกับช่อง"),
            Self::Other(text) => return text.clone(),
        };
        if lang == "th" { th } else { en }.into()
    }
}

/// A field type as an input reads it.
pub trait Sends: Into<Field> {
    fn nothing(sent: &Value) -> bool {
        blank(sent)
    }

    fn refuses(&self, _sent: &Value) -> Option<Misfit> {
        None
    }

    fn keep(&mut self, _sent: &Value) {}
}

#[diagnostic::on_unimplemented(
    message = "a `{K}` does not send a `{Self}`",
    label = "this field's type and its `#[input(..)]` do not fit"
)]
pub trait FromField<K: Sends>: Sized {
    fn read(sent: &Value) -> Result<Self, Misfit>;

    fn absent() -> Option<Self> {
        None
    }

    fn missing() -> Option<Self> {
        Self::absent()
    }
}

/// A live form's field: the action was about it, or was not.
#[derive(Clone, Debug, PartialEq, Eq)]
pub enum Sometimes<T> {
    Unsent,
    Sent(T),
}

impl<K: Sends, T: FromField<K>> FromField<K> for Option<T> {
    fn read(sent: &Value) -> Result<Self, Misfit> {
        T::read(sent).map(Some)
    }

    fn absent() -> Option<Self> {
        Some(None)
    }
}

impl<K: Sends, T: FromField<K>> FromField<K> for Sometimes<T> {
    fn read(sent: &Value) -> Result<Self, Misfit> {
        T::read(sent).map(Self::Sent)
    }

    fn absent() -> Option<Self> {
        T::absent().map(Self::Sent)
    }

    fn missing() -> Option<Self> {
        Some(Self::Unsent)
    }
}

pub(crate) fn blank(v: &Value) -> bool {
    match v {
        Value::Null => true,
        Value::String(s) => s.trim().is_empty(),
        Value::Array(a) => a.is_empty(),
        _ => false,
    }
}

pub(crate) fn text(v: &Value) -> Result<String, Misfit> {
    match v {
        Value::String(s) => Ok(s.clone()),
        Value::Number(n) => Ok(n.to_string()),
        Value::Bool(b) => Ok(b.to_string()),
        _ => Err(Misfit::Shape),
    }
}

fn digits(v: &Value) -> Result<String, Misfit> {
    match v {
        Value::Number(n) => Ok(n.to_string()),
        Value::String(s) => Ok(s.trim().to_string()),
        _ => Err(Misfit::Shape),
    }
}

pub(crate) fn day(v: &Value) -> Result<String, Misfit> {
    let s = v.as_str().map(str::trim).ok_or(Misfit::Shape)?;
    let (a, b) = s.split_once('/').unwrap_or((s, s));
    super::day(a)
        .and(super::day(b))
        .map(|_| s.to_string())
        .ok_or(Misfit::Shape)
}

pub(crate) fn time(v: &Value) -> Result<String, Misfit> {
    let s = v.as_str().map(str::trim).ok_or(Misfit::Shape)?;
    super::TimeField::minutes(s).map(|_| s.to_string()).ok_or(Misfit::Shape)
}

pub(crate) fn number(v: &Value) -> Result<f64, Misfit> {
    let n: f64 = digits(v)?.parse().map_err(|_| Misfit::Number)?;
    if n.is_finite() {
        Ok(n)
    } else {
        Err(Misfit::Number)
    }
}

pub(crate) fn whole<T: FromStr>(v: &Value) -> Result<T, Misfit> {
    if let Ok(t) = digits(v)?.parse() {
        return Ok(t);
    }
    let n = number(v)?;
    if n.fract() != 0.0 {
        return Err(Misfit::Whole);
    }
    format!("{n}").parse().map_err(|_| Misfit::Range)
}

pub(crate) fn float<T: FromStr + Into<f64> + Copy>(v: &Value) -> Result<T, Misfit> {
    number(v)?;
    let t: T = digits(v)?.parse().map_err(|_| Misfit::Number)?;
    if t.into().is_finite() {
        Ok(t)
    } else {
        Err(Misfit::Range)
    }
}

pub(crate) fn flag(v: &Value) -> Result<bool, Misfit> {
    match v {
        Value::Bool(b) => Ok(*b),
        Value::String(s) if s == "on" || s == "true" => Ok(true),
        Value::String(s) if s == "false" => Ok(false),
        _ => Err(Misfit::Shape),
    }
}

pub(crate) fn ids(v: &Value) -> Result<Vec<String>, Misfit> {
    v.as_array()
        .ok_or(Misfit::Shape)?
        .iter()
        .map(|id| id.as_str().map(String::from).ok_or(Misfit::Shape))
        .collect()
}

pub(crate) fn path(v: &Value) -> Result<Vec<String>, Misfit> {
    match v {
        Value::String(s) => ids(&serde_json::from_str(s).map_err(|_| Misfit::Shape)?),
        _ => ids(v),
    }
}

pub(crate) fn leaf(v: &Value) -> Result<String, Misfit> {
    path(v)?.pop().ok_or(Misfit::Shape)
}

pub(crate) fn held(v: &Value) -> Option<FieldValue> {
    match v {
        Value::String(s) => Some(FieldValue::Text(s.clone())),
        Value::Number(n) => Some(FieldValue::Number(n.clone())),
        Value::Bool(b) => Some(FieldValue::Flag(*b)),
        _ => None,
    }
}

pub(crate) fn count(v: &Value) -> Option<Number> {
    match v {
        Value::Number(n) => Some(n.clone()),
        _ => digits(v).ok()?.parse().ok(),
    }
}
