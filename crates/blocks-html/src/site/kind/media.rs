use serde_json::Value;

use crate::site::write::{get, on, shown, W};
use blocks_core::Media;

pub(super) fn figure(w: &mut W<'_>, m: &Value, hook: Option<&Value>) {
    match hook {
        Some(b) => w.open_block("figure", "media", b, &[]),
        None => w.open("figure", "media", &[]),
    }
    let [src, alt, width, height, poster] = ["src", "alt", "width", "height", "poster"].map(|k| shown(m.get(k)));
    let size = [("width", width.as_str()), ("height", height.as_str())];
    if on(m, "video") {
        let mut at = vec![
            ("src", src.as_str()),
            ("aria-label", alt.as_str()),
            ("controls", ""),
            ("preload", "metadata"),
        ];
        at.extend(size);
        at.extend(m.get("poster").map(|_| ("poster", poster.as_str())));
        w.open("video", "", &at);
        w.close("video");
    } else {
        let marked = serde_json::from_value::<Media>(m.clone())
            .ok()
            .filter(|x| x.marks.as_ref().is_some_and(|l| !l.is_empty()));
        let named = marked.as_ref().map(super::marks::alt);
        let alt = named.as_deref().unwrap_or(&alt);
        let img = [&[("src", src.as_str()), ("alt", alt), ("loading", "lazy")], &size[..]].concat();
        let opens = hook.is_some() && m.get("tools").is_none() && m.get("draw").is_none();
        if opens {
            w.viewed.push(m.clone());
            let id = format!("b-mv{}", w.viewed.len());
            let name = format!("Open full screen: {alt}");
            w.open(
                "button",
                "mfo",
                &[("type", "button"), ("popovertarget", &id), ("aria-label", &name)],
            );
        }
        match &marked {
            Some(x) => super::marks::drawn(w, x, &img),
            None => w.open("img", "", &img),
        }
        if opens {
            w.close("button");
        }
    }
    if let Some(c) = get(m, "caption").filter(|c| !c.is_empty()) {
        w.el("figcaption", "", c);
    }
    w.close("figure");
}

fn step(w: &mut W<'_>, cls: &str, to: usize, name: &str, glyph: &str) {
    let to = format!("b-mv{to}");
    w.open(
        "button",
        cls,
        &[("type", "button"), ("popovertarget", &to), ("aria-label", name)],
    );
    w.text(glyph);
    w.close("button");
}

pub(super) fn viewers(w: &mut W<'_>) {
    let all = std::mem::take(&mut w.viewed);
    let out = std::mem::take(&mut w.out);
    for (i, m) in all.iter().enumerate() {
        let k = i + 1;
        let id = format!("b-mv{k}");
        let [src, alt] = ["src", "alt"].map(|f| shown(m.get(f)));
        w.open(
            "div",
            "mfv",
            &[("popover", ""), ("id", &id), ("role", "dialog"), ("aria-label", &alt)],
        );
        w.open("img", "mfi", &[("src", &src), ("alt", &alt)]);
        if let Some(c) = get(m, "caption").filter(|c| !c.is_empty()) {
            w.el("p", "mfc", c);
        }
        if k > 1 {
            step(w, "mfp", k - 1, "Previous", "\u{2039}");
        }
        if k < all.len() {
            step(w, "mfn", k + 1, "Next", "\u{203a}");
        }
        w.open(
            "button",
            "mfx",
            &[
                ("type", "button"),
                ("popovertarget", &id),
                ("popovertargetaction", "hide"),
                ("aria-label", "Close"),
                ("autofocus", ""),
            ],
        );
        w.text("\u{2715}");
        w.close("button");
        w.close("div");
    }
    let views = std::mem::replace(&mut w.out, out);
    w.forms.push_str(&views);
}

pub(super) fn draw(w: &mut W<'_>, b: &Value) {
    figure(w, b, Some(b));
}
