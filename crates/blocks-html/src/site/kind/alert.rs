use serde_json::Value;

use super::fallback;
use crate::site::md::md;
use crate::site::write::W;
use blocks_core::{Alert, AlertDismiss};

pub(super) fn draw(w: &mut W<'_>, b: &Value) {
    let Ok(a) = serde_json::from_value::<Alert>(b.clone()) else {
        return fallback(w, b);
    };
    let tone = b.get("tone").and_then(Value::as_str).unwrap_or("info");
    w.open_block("div", &format!("al {tone}"), b, &[]);
    w.open("i", "alg", &[("aria-hidden", "true")]);
    let icon = a.icon.as_deref().filter(|i| !i.trim().is_empty());
    w.text(icon.unwrap_or_else(|| a.tone.clone().unwrap_or_default().mark()));
    w.close("i");
    w.open("div", "alc", &[]);
    w.el("div", "alt b-alert__title", &a.title);
    if let Some(body) = a.body.as_deref().filter(|s| !s.is_empty()) {
        w.open("div", "alb b-alert__body", &[]);
        let html = md(body, w.locale.word("copy"));
        w.raw(&html);
        w.close("div");
    }
    let acts = b.get("actions").and_then(Value::as_array).filter(|l| !l.is_empty());
    if let Some(acts) = acts {
        w.open("div", "bar ala b-alert__actions", &[]);
        for (i, x) in acts.iter().enumerate() {
            w.act(x, if i == 0 { "primary" } else { "" }, b.get("id"), &[]);
        }
        w.close("div");
    }
    w.close("div");
    if let Some(x) = a.dismiss.as_ref().and_then(AlertDismiss::action) {
        let name = w.locale.word("dismissNamed").replace("{title}", &a.title);
        let id = b.get("id").cloned().unwrap_or_default();
        let f = w.post(b.get("id"), x, &serde_json::Map::from_iter([("id".into(), id)]));
        w.open("button", "alx", &[("type", "submit"), ("form", &f), ("data-action", x), ("aria-label", &name)]);
        w.close("button");
    }
    w.close("div");
}
