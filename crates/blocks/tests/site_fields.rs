use blocks::site;
use blocks::Built;
use serde_json::json;

fn html(fields: &serde_json::Value, locale: &serde_json::Value) -> String {
    let form = json!({"type": "form", "id": "f", "submit": {"action": "save", "label": "Save"}, "fields": fields});
    site::fragment(
        &Built::new(json!({"type": "screen", "id": "s", "locale": locale, "blocks": [form]})),
        "/act",
    )
}

#[test]
fn a_number_field_is_a_native_number_input_with_its_bounds_step_places_and_units_in_one_frame() {
    let out = html(
        &json!([{"type": "number", "name": "cost", "label": "Cost", "value": 12.5, "min": 0, "max": 100, "step": 0.25, "precision": 2, "prefix": "$", "suffix": "/d", "read_only": true, "required": true}]),
        &json!({}),
    );
    let want = r#"<span class="num"><span class="nx">$</span><input name="cost" form="b-f1" type="number" inputmode="decimal" step="0.25" min="0.00" max="100.00" value="12.50" readonly="" required=""><span class="nx">/d</span></span>"#;
    assert!(out.contains(want), "{out}");
    assert!(out.contains(r#"<label class="fd nm">"#), "{out}");
}

#[test]
fn a_cascader_is_a_select_of_every_path_it_can_send_each_posting_its_path_as_json() {
    let leaf = |v: &str| json!({"value": v, "label": v});
    let options = json!([{"value": "prod", "label": "Prod", "children": [leaf("main"), {"value": "old", "label": "Old", "disabled": true}]}]);
    let out = html(
        &json!([{"type": "cascader", "name": "t", "label": "Target", "options": options, "value": ["prod", "main"], "path_separator": " › "}]),
        &json!({"lang": "th"}),
    );
    let want = r#"<select name="t" form="b-f1"><option value="">เลือก…</option><option value="[&#34;prod&#34;,&#34;main&#34;]" selected="">Prod › main</option></select>"#;
    assert!(out.contains(want), "{out}");
}

#[test]
fn a_range_with_presets_draws_a_chip_each_resolved_against_the_screens_today_and_greys_one_it_cannot_reach() {
    let presets = json!(["last-7-days", "today", {"label": "Q4", "value": "2026-10-01/2026-12-31"}]);
    let field = json!([{"type": "date", "name": "w", "label": "Window", "range": true, "max": "2026-12-13", "value": "2026-12-07/2026-12-13", "presets": presets}]);
    let out = html(&field, &json!({"today": "2026-12-14"}));
    for want in [
        r#"<button class="dtp" type="button" aria-pressed="false" data-range="2026-12-08/2026-12-13">Last 7 days</button>"#,
        r#"<button class="dtp" type="button" aria-pressed="false" disabled="">Today</button>"#,
        r#"<button class="dtp" type="button" aria-pressed="false" data-range="2026-10-01/2026-12-13">Q4</button>"#,
    ] {
        assert!(out.contains(want), "{want}\n{out}");
    }
}
