use serde::{Deserialize, Serialize};
use serde_json::Value;

wire! {
    /// One inline field adornment: short `text`, a built-in `icon` name, or a `kbd` shortcut chord.
    pub struct AffixPart {
        text: Option<String>,
        icon: Option<String>,
        kbd: Option<Vec<String>>,
    }
}

/// An inline field prefix or suffix adornment: short text, or a structured text, icon or keycap part.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[serde(untagged)]
pub enum Affix {
    Text(String),
    Part(AffixPart),
}

impl From<&str> for Affix {
    fn from(s: &str) -> Self {
        Self::Text(s.into())
    }
}

impl From<String> for Affix {
    fn from(s: String) -> Self {
        Self::Text(s)
    }
}

impl From<AffixPart> for Affix {
    fn from(p: AffixPart) -> Self {
        Self::Part(p)
    }
}

pub(crate) fn unfit_kbd(keys: &[String]) -> Option<String> {
    if keys.is_empty() {
        return Some("empty `kbd` list".into());
    }
    if keys.len() > 4 {
        return Some("more than 4 keys in `kbd`".into());
    }
    if keys.iter().any(|k| k.trim().is_empty()) {
        return Some("blank key in `kbd`".into());
    }
    None
}

pub(crate) fn astray_kbd(block: &super::Fields) -> Option<String> {
    if let Some(kbd) = block.get("kbd").and_then(Value::as_array) {
        let keys: Vec<String> = kbd.iter().filter_map(Value::as_str).map(ToOwned::to_owned).collect();
        if keys.len() == kbd.len() {
            if let Some(why) = unfit_kbd(&keys) {
                return Some(why);
            }
        }
    }
    block.values().find_map(unfit_kbd_val)
}

fn unfit_kbd_val(v: &Value) -> Option<String> {
    match v {
        Value::Object(o) if o.contains_key("type") => None,
        Value::Object(o) => {
            if let Some(kbd) = o.get("kbd").and_then(Value::as_array) {
                let keys: Vec<String> = kbd.iter().filter_map(Value::as_str).map(ToOwned::to_owned).collect();
                if keys.len() == kbd.len() {
                    if let Some(why) = unfit_kbd(&keys) {
                        return Some(why);
                    }
                }
            }
            o.values().find_map(unfit_kbd_val)
        }
        Value::Array(a) => a.iter().find_map(unfit_kbd_val),
        _ => None,
    }
}

impl Affix {
    pub(crate) fn unfit(&self) -> Option<String> {
        match self {
            Self::Text(s) => s.trim().is_empty().then(|| "blank affix text".into()),
            Self::Part(p) => {
                let count =
                    usize::from(p.text.is_some()) + usize::from(p.icon.is_some()) + usize::from(p.kbd.is_some());
                if count == 0 {
                    return Some("affix sets none of `text`, `icon` and `kbd`".into());
                }
                if count > 1 {
                    return Some("affix sets more than one of `text`, `icon` and `kbd`".into());
                }
                if let Some(t) = &p.text {
                    if t.trim().is_empty() {
                        return Some("blank affix `text`".into());
                    }
                }
                if let Some(i) = &p.icon {
                    if i.trim().is_empty() {
                        return Some("blank affix `icon`".into());
                    }
                }
                if let Some(k) = &p.kbd {
                    return unfit_kbd(k);
                }
                None
            }
        }
    }

    /// Plain text carried by the affix, if it is a text adornment.
    #[must_use]
    pub fn text(&self) -> Option<&str> {
        match self {
            Self::Text(s) => Some(s.as_str()),
            Self::Part(p) => p.text.as_deref(),
        }
    }

    /// Built-in icon name carried by the affix, if it is an icon adornment.
    #[must_use]
    pub fn icon(&self) -> Option<&str> {
        match self {
            Self::Text(_) => None,
            Self::Part(p) => p.icon.as_deref(),
        }
    }

    /// Keycap chord carried by the affix, if it is a `kbd` adornment.
    #[must_use]
    pub fn kbd(&self) -> Option<&[String]> {
        match self {
            Self::Text(_) => None,
            Self::Part(p) => p.kbd.as_deref(),
        }
    }
}

/// Resolves the `"mod"` keycap token for Apple or non-Apple platforms.
#[must_use]
pub fn kbd_resolve(key: &str, apple: bool) -> &str {
    match (key, apple) {
        ("mod", true) => "⌘",
        ("mod" | "ctrl", false) => "Ctrl",
        ("ctrl", true) => "⌃",
        ("alt", true) => "⌥",
        ("alt", false) => "Alt",
        ("shift", _) => "⇧",
        _ => key,
    }
}

fn aria_key(key: &str, apple: bool) -> &str {
    match key {
        "mod" => {
            if apple {
                "Meta"
            } else {
                "Control"
            }
        }
        "⌘" | "Cmd" | "Command" | "Meta" => "Meta",
        "⌃" | "Ctrl" | "ctrl" | "Control" => "Control",
        "⌥" | "Opt" | "Option" | "Alt" | "alt" => "Alt",
        "⇧" | "Shift" | "shift" => "Shift",
        "↩" | "↵" | "Return" | "Enter" => "Enter",
        "⌫" | "Backspace" => "Backspace",
        "⌦" | "Del" | "Delete" => "Delete",
        "Esc" | "Escape" => "Escape",
        "⇥" | "Tab" => "Tab",
        "␣" | "Space" => "Space",
        "↑" => "ArrowUp",
        "↓" => "ArrowDown",
        "←" => "ArrowLeft",
        "→" => "ArrowRight",
        other => other,
    }
}

/// Formats a keycap chord for the ARIA `aria-keyshortcuts` attribute.
#[must_use]
pub fn kbd_aria_shortcuts(keys: &[String], apple: bool) -> String {
    keys.iter().map(|k| aria_key(k, apple)).collect::<Vec<_>>().join("+")
}

fn spoken_key(key: &str, apple: bool) -> &str {
    match key {
        "mod" => {
            if apple {
                "Command"
            } else {
                "Control"
            }
        }
        "⌘" => "Command",
        "⇧" | "shift" => "Shift",
        "⌥" => "Option",
        "alt" => {
            if apple {
                "Option"
            } else {
                "Alt"
            }
        }
        "⌃" | "Ctrl" | "ctrl" => "Control",
        "↩" | "↵" => "Return",
        "⌫" => "Delete",
        "Esc" => "Escape",
        "⇥" => "Tab",
        "␣" => "Space",
        other => other,
    }
}

/// Expands keycap symbols into a readable accessible label for prose keycaps.
#[must_use]
pub fn kbd_aria_label(keys: &[String], apple: bool) -> String {
    keys.iter().map(|k| spoken_key(k, apple)).collect::<Vec<_>>().join(" ")
}
