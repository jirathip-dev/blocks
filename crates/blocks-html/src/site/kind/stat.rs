use serde_json::Value;

use crate::site::write::{get, list, shown, ticked, W};

pub(super) fn draw(w: &mut W<'_>, b: &Value) {
    w.open_block("div", "stats", b, &[]);
    let items = b.get("items").and_then(Value::as_array);
    let pick = items.and(
        b.get("pick")
            .and_then(|p| Some((get(p, "name").filter(|n| !n.is_empty())?, get(p, "default")))),
    );
    for i in items
        .map_or(std::slice::from_ref(b), Vec::as_slice)
        .iter()
        .filter(|i| i.is_object())
    {
        let fig = i
            .get("figure")
            .filter(|f| f.is_object() && super::row::figure_has_tile(f));
        let tone = shown(i.get("tone"));
        let cls = format!(
            "st as-surface{} {tone}",
            if fig.is_some() { " has-fig" } else { "" }
        );
        let style = crate::site::write::tone_style("--st-c", &tone, None);
        let tile_pick = pick.and_then(|(name, def)| Some((name, def, get(i, "id").filter(|id| !id.is_empty())?)));
        let tag = if let Some((name, def, id)) = tile_pick {
            let pressed = if def == Some(id) { "true" } else { "false" };
            let mut attrs = vec![
                ("type", "button"),
                ("data-pick", name),
                ("data-tile", id),
                ("aria-pressed", pressed),
            ];
            attrs.extend(style.as_deref().map(|s| ("style", s)));
            w.open("button", &cls, &attrs);
            "button"
        } else {
            let attrs: Vec<(&str, &str)> = style.iter().map(|s| ("style", s.as_str())).collect();
            w.open("div", &cls, &attrs);
            "div"
        };
        if let Some(f) = fig {
            super::row::figure_tile(w, f, " st-it");
        }
        ticked(w, "b", "b-stat__value", i.get("value"));
        if let Some(u) = get(i, "unit").filter(|u| !u.is_empty()) {
            w.raw(" ");
            w.el("small", "", u);
        }
        w.el("span", "m", &shown(i.get("label")));
        spark(w, i);
        w.close(tag);
    }
    w.close("div");
}

fn spark(w: &mut W<'_>, i: &Value) {
    let sp: Vec<f64> = list(i, "spark")
        .iter()
        .map(|v| v.as_f64().unwrap_or(f64::NAN))
        .collect();
    let hi = sp.iter().copied().fold(1.0, f64::max);
    if sp.len() <= 1 {
        return;
    }
    let points: Vec<String> = sp
        .iter()
        .enumerate()
        .map(|(x, v)| format!("{x},{}", 10.0 - (v / hi) * 10.0))
        .collect();
    w.raw(&format!(
        "<svg class=\"spark\" viewBox=\"0 0 {} 10\" preserveAspectRatio=\"none\" aria-hidden=\"true\"><polyline points=\"{}\"></polyline></svg>",
        sp.len() - 1,
        points.join(" ")
    ));
}
