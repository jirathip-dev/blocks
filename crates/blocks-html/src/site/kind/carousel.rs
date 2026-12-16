use serde_json::Value;

use super::fallback;
use blocks_core::{Carousel, CarouselIndicator, CarouselWidth};
use crate::site::write::{list, W};

fn width(c: &Carousel) -> &'static str {
    match c.item_width {
        Some(CarouselWidth::Compact) => "compact",
        Some(CarouselWidth::Wide) => "wide",
        Some(CarouselWidth::Full) => "full",
        _ => "medium",
    }
}

fn indicator(w: &mut W<'_>, c: &Carousel, n: usize) {
    match c.indicator() {
        CarouselIndicator::Dots => {
            w.open("div", "car-ind", &[("aria-hidden", "true")]);
            for k in 0..n {
                w.open("i", if k == 0 { "on" } else { "" }, &[]);
                w.close("i");
            }
            w.close("div");
            w.open("span", "b-sr", &[("aria-live", "polite")]);
            w.text(&format!("Item 1 of {n}"));
            w.close("span");
        }
        CarouselIndicator::Counter => w.el("div", "car-ind ct", &format!("1 / {n}")),
        _ => {}
    }
}

pub(super) fn draw(w: &mut W<'_>, b: &Value) {
    let Ok(c) = serde_json::from_value::<Carousel>(b.clone()) else {
        return fallback(w, b);
    };
    let slides: Vec<&Value> = list(b, "blocks").iter().filter(|s| s.is_object()).collect();
    let mut at = vec![("aria-roledescription", "carousel"), ("data-width", width(&c))];
    if c.peek == Some(true) {
        at.push(("data-peek", ""));
    }
    w.open_block("section", "car", b, &at);
    if let Some(l) = c.label.as_deref().filter(|l| !l.trim().is_empty()) {
        w.open("div", "car-h", &[]);
        w.el("span", "car-l", l);
        w.close("div");
    }
    if slides.is_empty() {
        w.el("p", "empty", c.empty.as_deref().filter(|e| !e.is_empty()).unwrap_or("No items"));
        return w.close("section");
    }
    let fade = if slides.len() > 1 { "end" } else { "none" };
    w.open("div", "car-track", &[("tabindex", "0"), ("data-fade-x", fade)]);
    for s in &slides {
        w.open("div", "car-item", &[]);
        w.listed = false;
        super::block(w, s);
        w.close("div");
    }
    w.close("div");
    indicator(w, &c, slides.len());
    w.close("section");
}
