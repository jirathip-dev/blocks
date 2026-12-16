use serde_json::Value;

use super::super::fallback;
use crate::site::write::{go_tag, list, tone_style, W};
use blocks_core::{Steps, StepsTick, Tone};

fn word(t: Option<&Tone>) -> Option<String> {
    let v = serde_json::to_value(t?).ok()?;
    v.as_str().map(str::to_owned)
}

fn segment(w: &mut W<'_>, b: &Value, (i, raw): (&StepsTick, &Value), tappable: bool) {
    let tone = word(i.tone.as_ref());
    let style = tone.as_deref().and_then(|t| tone_style("--tc", t, None));
    let reading = i.reading();
    let mut at: Vec<(&str, &str)> = vec![("title", &reading)];
    at.extend(tone.as_deref().map(|t| ("data-tone", t)));
    at.extend(style.as_deref().map(|s| ("style", s)));
    if i.current == Some(true) {
        at.push(("aria-current", "step"));
    }
    let tap = raw.get("tap").filter(|t| t.is_object());
    if !tappable {
        w.open("li", "tqi", &at);
        w.close("li");
        return;
    }
    at.push(("aria-label", &reading));
    let go = tap.map(|t| w.tap(Some(t), b.get("id")));
    let tag = go.as_ref().map_or("span", |g| go_tag(g, &mut at));
    w.open("li", "", &[]);
    w.open(tag, "tqi", &at);
    w.close(tag);
    w.close("li");
}

pub(in crate::site::kind) fn draw(w: &mut W<'_>, b: &Value) {
    let Ok(t) = serde_json::from_value::<Steps>(b.clone()) else {
        return fallback(w, b);
    };
    let compact = t.compact == Some(true);
    w.open_block("div", if compact { "tqk cmp" } else { "tqk as-surface" }, b, &[]);
    let title = t.title.as_deref().filter(|s| !s.is_empty());
    let summary = t.summary.as_deref().filter(|s| !s.is_empty());
    if title.is_some() || summary.is_some() {
        w.open("div", "tqh", &[]);
        if let Some(s) = title {
            w.el("span", "tqt", s);
        }
        if let Some(s) = summary {
            w.el("span", "tqs", s);
        }
        w.close("div");
    }
    if t.tick_items().is_empty() {
        if !compact {
            w.el("p", "empty", t.empty_text());
        }
        return w.close("div");
    }
    let tappable = t.tappable();
    let items = t.tick_items();
    let shown = items.iter().rfind(|i| i.current == Some(true)).or(items.last());
    let reading = shown.map(StepsTick::reading).unwrap_or_default();
    let name = format!("{}: {} segments", t.name(), t.tick_items().len());
    let dense = if t.tick_items().len() > 12 { " dense" } else { "" };
    if tappable {
        w.open("ol", &format!("tqb tap{dense}"), &[("aria-label", &name)]);
    } else {
        let said = format!("{name}, {reading}");
        w.open("ol", &format!("tqb{dense}"), &[("tabindex", "0"), ("aria-label", &said)]);
    }
    for i in t.tick_items().iter().zip(list(b, "items")) {
        segment(w, b, i, tappable);
    }
    w.close("ol");
    if !tappable && !compact {
        w.open("p", "tqr", &[("aria-live", "polite")]);
        w.text(&reading);
        w.close("p");
    }
    let (from, to) = (t.from.as_deref().unwrap_or_default(), t.to.as_deref().unwrap_or_default());
    if !from.is_empty() || !to.is_empty() {
        w.open("div", "tqf", &[]);
        w.el("span", "", from);
        w.el("span", "", to);
        w.close("div");
    }
    w.close("div");
}
