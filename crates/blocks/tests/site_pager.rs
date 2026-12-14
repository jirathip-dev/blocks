use blocks::site;
use blocks::Built;
use serde_json::json;

fn html(b: serde_json::Value) -> String {
    site::fragment(&Built::new(b), "/act")
}

#[test]
fn a_pager_posts_each_page_with_its_values_and_disables_prev_on_the_first() {
    let out = html(
        json!({"type": "pagination", "id": "p", "page": 1, "pages": 20, "per_page": 50,
        "action": "page", "values": {"q": "open"}}),
    );
    assert!(
        out.contains(r#"<button class="pnb" type="button" aria-label="Previous page" disabled="">‹</button>"#),
        "{out}"
    );
    assert!(
        out.contains(r#"<span class="pnp" aria-current="page">1</span>"#),
        "{out}"
    );
    assert!(
        out.contains(r#"<li class="pnz" aria-hidden="true">…</li><li><button class="pnp" aria-label="Page 20""#),
        "{out}"
    );
    let form = out.split(r#"<form id="b-f5""#).nth(1).unwrap_or_default();
    let form = form.split("</form>").next().unwrap_or_default();
    for want in [
        r#"name="page" value="20""#,
        r#"name="per_page" value="50""#,
        r#"name="q" value="open""#,
    ] {
        assert!(form.contains(want), "{want} in {out}");
    }
    assert!(out.contains(r#"<span class="pno">Page 1 of 20</span>"#), "{out}");
}

#[test]
fn a_pager_tap_fills_page_and_disables_next_on_the_last() {
    let out = html(
        json!({"type": "pagination", "id": "p", "page": 9, "total": 90, "per_page": 10,
        "tap": {"url": "/q?page={page}&n={per_page}"}}),
    );
    assert!(out.contains(r#"href="/q?page=8&#38;n=10""#), "{out}");
    assert!(out.contains(r#"aria-label="Next page" disabled="""#), "{out}");
    assert!(out.contains(r#"<span class="pnr">81–90 of 90</span>"#), "{out}");
}

#[test]
fn a_deep_trail_folds_its_middle_into_a_menu_and_marks_the_current_page() {
    let level = |l: &str| json!({"label": l, "tap": {"open": l.to_lowercase()}});
    let out = html(
        json!({"type": "nav", "variant": "trail", "label": "Trail", "groups": [], "id": "b", "items": [level("A"), level("B"), level("C"), level("D"), level("E"), {"label": "F"}]}),
    );
    let wide = out.split(r#"<div class="crp">"#).next().unwrap_or_default();
    assert!(
        wide.contains(r#"<summary class="crk" aria-label="3 more levels" aria-haspopup="menu">…</summary>"#),
        "{out}"
    );
    assert!(wide.contains(r#"<a class="cro" role="menuitem" href="b">"#), "{out}");
    assert!(
        wide.contains(r#"<span class="crc" aria-current="page" title="F"><span class="crt">F</span></span>"#),
        "{out}"
    );
    assert!(
        out.contains(r#"<a class="crk crx" aria-label="Back to E" href="e">"#),
        "{out}"
    );
}

#[test]
fn a_ticks_strip_without_taps_is_one_focusable_strip_and_with_taps_each_segment_is_a_link() {
    let seg = |l: &str, tone: &str| json!({"label": l, "tone": tone, "meta": "up"});
    let out = html(
        json!({"type": "steps", "style": "ticks", "id": "t", "title": "Uptime", "items": [seg("Mon", "ok"), seg("Tue", "bad")]}),
    );
    assert!(
        out.contains(r#"<ol class="tqb" tabindex="0" aria-label="Uptime: 2 segments, Tue · up">"#),
        "{out}"
    );
    assert!(
        out.contains(r#"<li class="tqi" title="Mon · up" data-tone="ok"></li>"#),
        "{out}"
    );
    assert!(
        out.contains(r#"<p class="tqr" aria-live="polite">Tue · up</p>"#),
        "{out}"
    );
    let out = html(
        json!({"type": "steps", "style": "ticks", "id": "t", "items": [seg("Mon", "ok"), {"label": "Tue", "tap": {"open": "tue"}}]}),
    );
    assert!(
        out.contains(r#"<ol class="tqb tap" aria-label="Status tracker: 2 segments">"#),
        "{out}"
    );
    assert!(
        out.contains(r#"<li><span class="tqi" title="Mon · up" data-tone="ok" aria-label="Mon · up"></span></li>"#),
        "{out}"
    );
    assert!(
        out.contains(r#"<li><a class="tqi" title="Tue" aria-label="Tue" href="tue"></a></li>"#),
        "{out}"
    );
    let empty = html(json!({"type": "steps", "style": "ticks", "id": "t", "items": []}));
    assert!(empty.contains(r#"<p class="empty">No status history</p>"#), "{empty}");
}
