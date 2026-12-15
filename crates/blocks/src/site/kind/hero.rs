use serde_json::Value;

use super::media::figure;
use crate::kind::image_url;
use crate::site::write::{get, list, shown, W};

fn art<'a>(b: &'a Value, key: &str) -> Option<&'a str> {
    get(b, key).map(str::trim).filter(|s| image_url(s))
}

fn masked(url: &str) -> String {
    let safe: String = url
        .chars()
        .map(|c| match c {
            '"' => "%22".into(),
            '\\' => "%5C".into(),
            c if c.is_control() => format!("%{:02X}", u32::from(c)),
            c => c.to_string(),
        })
        .collect();
    format!("--wm:url(\"{safe}\")")
}

pub(super) fn draw(w: &mut W<'_>, b: &Value) {
    w.open_block("header", &super::backdrop::class(b, "hero"), b, &[]);
    super::backdrop::draw(w, b);
    let hidden = [("alt", ""), ("aria-hidden", "true")];
    if let Some(logo) = art(b, "logo") {
        w.open("img", "b-hero__logo", &[[("src", logo)].as_slice(), &hidden].concat());
    }
    let title = shown(b.get("title"));
    if let Some(mark) = art(b, "wordmark") {
        w.open("h1", "b-hero__title has-wordmark", &[]);
        w.el("span", "b-sr", &title);
        w.open("span", "b-hero__wordmark", &[("aria-hidden", "true"), ("style", &masked(mark))]);
        w.open("img", "", &[[("src", mark)].as_slice(), &hidden].concat());
        w.close("span");
        w.close("h1");
    } else {
        w.el("h1", "b-hero__title", &title);
    }
    if let Some(s) = get(b, "subtitle").filter(|s| !s.is_empty()) {
        w.el("p", "b-hero__subtitle", s);
    }
    if let Some(m) = b.get("media").filter(|m| m.is_object()) {
        figure(w, m, None);
    }
    let acts = list(b, "actions");
    if !acts.is_empty() {
        w.open("div", "bar b-hero__actions", &[]);
        for (i, a) in acts.iter().filter(|a| a.is_object()).enumerate() {
            w.act(a, if i == 0 { "primary" } else { "" }, b.get("id"), &[]);
        }
        w.close("div");
    }
    w.close("header");
}
