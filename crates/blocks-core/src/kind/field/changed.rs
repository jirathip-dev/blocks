use super::super::{FieldDefault, FieldValue, Locale};
use super::{Field, TextField};

impl Field {
    /// Whether the field's current value differs from its default or is explicitly marked `changed`.
    #[must_use]
    pub fn is_changed(&self, current: Option<&serde_json::Value>) -> bool {
        let (flag, def) = self.change_spec();
        if let Some(flag) = flag {
            return flag;
        }
        let Some(def) = def else {
            return false;
        };
        let owned;
        let now = match current {
            Some(v) if !v.is_null() => Some(v),
            _ => {
                owned = self.initial_value();
                owned.as_ref()
            }
        };
        let currency = matches!(self, Self::Text(t) if t.currency.is_some());
        !matches_default(now, def.value(), currency)
    }

    /// The short note naming the default when this field is changed and carries `default`.
    #[must_use]
    pub fn default_note(&self, current: Option<&serde_json::Value>, locale: &Locale) -> Option<String> {
        if !self.is_changed(current) {
            return None;
        }
        let def = self.change_spec().1?;
        if let Some(label) = def.label() {
            return Some(label.to_owned());
        }
        let shown = match (self, def.value()) {
            (Self::Slider(s), FieldValue::Number(n)) => s.said(n.as_f64().unwrap_or_default()),
            (Self::Number(f), FieldValue::Number(n)) => f.shown(n.as_f64().unwrap_or_default()),
            (Self::Text(t), FieldValue::Number(n)) if t.currency.is_some() => {
                format!(
                    "{} {}",
                    t.currency.as_deref().unwrap_or_default(),
                    TextField::grouped(&n.to_string())
                )
            }
            _ => def.shown(),
        };
        Some(format!("{} {shown}", locale.word("default")))
    }

    fn change_spec(&self) -> (Option<bool>, Option<&FieldDefault>) {
        match self {
            Self::Text(f) => (f.changed, f.default.as_ref()),
            Self::Toggle(f) => (f.changed, f.default.as_ref()),
            Self::Picker(f) => (f.changed, f.default.as_ref()),
            Self::Secret(f) => (f.changed, f.default.as_ref()),
            Self::Search(f) => (f.changed, f.default.as_ref()),
            Self::Upload(f) => (f.changed, f.default.as_ref()),
            Self::Scan(f) => (f.changed, f.default.as_ref()),
            Self::Slider(f) => (f.changed, f.default.as_ref()),
            Self::Tick(f) => (f.changed, f.default.as_ref()),
            Self::Date(f) => (f.changed, f.default.as_ref()),
            Self::Time(f) => (f.changed, f.default.as_ref()),
            Self::Colour(f) => (f.changed, f.default.as_ref()),
            Self::Signature(f) => (f.changed, f.default.as_ref()),
            Self::Number(f) => (f.changed, f.default.as_ref()),
            Self::Cascader(f) => (f.changed, f.default.as_ref()),
            Self::Other(f) => (f.changed, f.default.as_ref()),
        }
    }

    fn initial_value(&self) -> Option<serde_json::Value> {
        match self {
            Self::Text(f) => f.value.as_ref().and_then(|v| serde_json::to_value(v).ok()),
            Self::Toggle(f) => Some(serde_json::Value::Bool(matches!(f.value, Some(FieldValue::Flag(true))))),
            Self::Picker(f) => f.value.as_ref().and_then(|v| serde_json::to_value(v).ok()),
            Self::Secret(f) => f.value.clone().map(serde_json::Value::String),
            Self::Search(f) => f.value.clone().map(serde_json::Value::String),
            Self::Slider(f) => serde_json::Number::from_f64(f.start()).map(serde_json::Value::Number),
            Self::Tick(f) => {
                if f.on == Some(true) {
                    f.value.as_ref().and_then(|v| serde_json::to_value(v).ok())
                } else {
                    Some(serde_json::Value::Bool(false))
                }
            }
            Self::Date(f) => f.value.clone().map(serde_json::Value::String),
            Self::Time(f) => f.value.clone().map(serde_json::Value::String),
            Self::Colour(f) => f.value.as_ref().map(|c| serde_json::Value::String(c.name())),
            Self::Number(f) => f.value.as_ref().map(|n| serde_json::Value::Number(n.0.clone())),
            Self::Cascader(f) => f
                .value
                .as_ref()
                .map(|p| p.iter().cloned().map(serde_json::Value::String).collect()),
            Self::Upload(_) | Self::Scan(_) | Self::Signature(_) | Self::Other(_) => None,
        }
    }
}

fn matches_default(now: Option<&serde_json::Value>, def: &FieldValue, currency: bool) -> bool {
    match def {
        FieldValue::Flag(b) => now.and_then(serde_json::Value::as_bool).unwrap_or(false) == *b,
        FieldValue::Number(d) => {
            let Some(want) = d.as_f64() else {
                return false;
            };
            let got = match now {
                Some(serde_json::Value::Number(n)) => n.as_f64(),
                Some(serde_json::Value::String(s)) if currency => TextField::ungrouped(s),
                Some(serde_json::Value::String(s)) => {
                    let t = s.trim();
                    (!t.is_empty()).then(|| t.parse::<f64>().ok()).flatten()
                }
                _ => None,
            };
            got.is_some_and(|n| n.is_finite() && (n + 0.0).total_cmp(&(want + 0.0)).is_eq())
        }
        FieldValue::Text(want) => {
            let got = match now {
                Some(serde_json::Value::String(s)) => s.clone(),
                Some(serde_json::Value::Number(n)) => n.to_string(),
                Some(serde_json::Value::Bool(b)) => b.to_string(),
                _ => String::new(),
            };
            got == *want
        }
    }
}
