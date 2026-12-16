use serde_json::Value;

use crate::site::write::{kbds_html, W};
use blocks_core::{kbd_aria_shortcuts, Affix};

pub(super) enum AffixKind {
    Text { text: String, id: String },
    Icon(String),
    Kbd(Vec<String>),
}

pub(super) struct AffixPair {
    pub(super) pre: Option<AffixKind>,
    pub(super) suf: Option<AffixKind>,
    pub(super) described_by: Option<String>,
    pub(super) key_shortcuts: Option<String>,
}

impl AffixPair {
    pub(super) fn from_field(w: &mut W<'_>, x: &Value, allow_pre: bool) -> Self {
        let pre = if allow_pre {
            parse_one(w, x.get("prefix"), "pre")
        } else {
            None
        };
        let suf = parse_one(w, x.get("suffix"), "suf");
        let mut ids = Vec::new();
        if let Some(AffixKind::Text { id, .. }) = &pre {
            ids.push(id.as_str());
        }
        if let Some(AffixKind::Text { id, .. }) = &suf {
            ids.push(id.as_str());
        }
        let described_by = if ids.is_empty() { None } else { Some(ids.join(" ")) };
        let key_shortcuts = match (&suf, &pre) {
            (Some(AffixKind::Kbd(keys)), _) | (_, Some(AffixKind::Kbd(keys))) => Some(kbd_aria_shortcuts(keys, true)),
            _ => None,
        };
        Self {
            pre,
            suf,
            described_by,
            key_shortcuts,
        }
    }

    pub(super) fn has_any(&self) -> bool {
        self.pre.is_some() || self.suf.is_some()
    }

    pub(super) fn suf_is_kbd(&self) -> bool {
        matches!(self.suf, Some(AffixKind::Kbd(_)))
    }

    pub(super) fn push_attrs<'a>(&'a self, attrs: &mut Vec<(&'a str, &'a str)>) {
        if let Some(ids) = self.described_by.as_deref() {
            attrs.push(("aria-describedby", ids));
        }
        if let Some(kbd) = self.key_shortcuts.as_deref() {
            attrs.push(("aria-keyshortcuts", kbd));
        }
    }

    pub(super) fn draw_pre(&self, w: &mut W<'_>) {
        if let Some(a) = &self.pre {
            draw_one(w, a, "fda fda-pre", false);
        }
    }

    pub(super) fn draw_suf(&self, w: &mut W<'_>, hidden: bool) {
        if let Some(a) = &self.suf {
            draw_one(w, a, "fda fda-suf", hidden);
        }
    }
}

fn parse_one(w: &mut W<'_>, v: Option<&Value>, side: &str) -> Option<AffixKind> {
    let raw = v.filter(|v| !v.is_null())?;
    let affix: Affix = serde_json::from_value(raw.clone()).ok()?;
    if let Some(t) = affix.text().filter(|s| !s.trim().is_empty()) {
        let id = format!("b-fda-{}-{side}", w.next_id());
        return Some(AffixKind::Text { text: t.to_owned(), id });
    }
    if let Some(name) = affix.icon() {
        let svg = blocks_core::theme::icon(name)?.svg("");
        return Some(AffixKind::Icon(svg));
    }
    if let Some(keys) = affix.kbd().filter(|k| !k.is_empty()) {
        return Some(AffixKind::Kbd(keys.to_vec()));
    }
    None
}

fn draw_one(w: &mut W<'_>, a: &AffixKind, cls: &str, hidden: bool) {
    match a {
        AffixKind::Text { text, id } => {
            let mut at = vec![("id", id.as_str())];
            if hidden {
                at.push(("hidden", ""));
            }
            w.open("span", cls, &at);
            w.text(text);
            w.close("span");
        }
        AffixKind::Icon(svg) => {
            let at: &[(&str, &str)] = if hidden {
                &[("aria-hidden", "true"), ("hidden", "")]
            } else {
                &[("aria-hidden", "true")]
            };
            w.open("span", cls, at);
            w.raw(svg);
            w.close("span");
        }
        AffixKind::Kbd(keys) => {
            let at: &[(&str, &str)] = if hidden {
                &[("aria-hidden", "true"), ("hidden", "")]
            } else {
                &[("aria-hidden", "true")]
            };
            w.open("span", cls, at);
            kbds_html(w, keys, true, None);
            w.close("span");
        }
    }
}
