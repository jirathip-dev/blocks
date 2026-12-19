use blocks::site;
use blocks::Built;

fn bar(query: &str, empty: Option<&str>) -> String {
    let row = |id: &str, title: &str, subtitle: &str| serde_json::json!({"type": "row", "id": id, "title": title, "subtitle": subtitle, "tap": {"action": "pick"}});
    let mut b = serde_json::json!({"type": "tokens", "id": "to", "label": "To:", "action": "to", "query": query,
    "tokens": [{"id": "mira", "name": "Mira", "color": 7}, {"id": "scout", "name": "Scout"}],
    "rows": [
        row("mira", "Mira", "agent · picked already"),
        row("kit", "Kit", "agent · builds"),
        row("ana", "Ana", "owner · kit lead"),
        row("bo", "Bo", "agent · reviews")
    ]});
    if let Some(e) = empty {
        b["empty"] = e.into();
    }
    site::fragment(&Built::new(b), "/act")
}

#[test]
fn each_token_is_a_pill_whose_remove_button_posts_the_tokens_left() {
    let out = bar("", None);
    let mira = r#"<span class="tok"><span class="tav" aria-hidden="true" style="--who:var(--cat-7)">M</span><span class="tkn">Mira</span><button class="tkx" aria-label="Remove Mira" type="submit" form="b-f1" data-action="to"><span class="as-button-label">×</span></button></span>"#;
    assert!(out.contains(mira), "{out}");
    let scout = format!(r#"style="--who:var(--cat-{})">S</span>"#, blocks::slot("Scout"));
    assert!(out.contains(&scout), "{out}");
    let form = out.split(r#"<form id="b-f1""#).nth(1).unwrap_or_default();
    let form = form.split("</form>").next().unwrap_or_default();
    assert!(
        form.contains(r#"name="removed" value="mira""#) && form.contains(r#"name="tokens" value="[&#34;scout&#34;]""#),
        "{out}"
    );
}

#[test]
fn the_pick_list_holds_every_row_as_an_option_hiding_picked_and_unmatched_ones() {
    let out = bar("KIT", None);
    assert!(
        out.contains(r#"<input class="tki" type="text" name="query" value="KIT" autocomplete="off" aria-label="To:">"#),
        "{out}"
    );
    assert!(
        out.contains(r#"<div class="tkr" id="m-to-to-list" role="listbox" aria-label="To:">"#),
        "{out}"
    );
    let option = |i: usize, name: &str, on: bool, hidden: bool| {
        format!(
            r#"<div class="tko" role="option" aria-label="{name}" id="m-to-to-list-{i}" aria-selected="{on}"{}><span class="rav" aria-hidden="true" style="--who:var(--cat-{})">"#,
            if hidden { r#" hidden="""# } else { "" },
            blocks::slot(name)
        )
    };
    assert!(out.contains(&option(0, "Mira", false, true)), "{out}");
    assert!(out.contains(&option(1, "Kit", true, false)), "{out}");
    assert!(out.contains(&option(2, "Ana", false, false)), "{out}");
    assert!(out.contains(&option(3, "Bo", false, true)), "{out}");
    let kit = out.split(&option(1, "Kit", true, false)).nth(1).unwrap_or_default();
    assert!(kit.contains(r#"<div class="row tap b b-row" data-block="row" data-id="kit" tabindex="0" data-action="pick" role="button" aria-label="Kit">"#), "{out}");
    assert!(out.contains(r#"<p class="tpe" hidden=""></p>"#), "{out}");
}

#[test]
fn no_match_shows_the_empty_text_or_no_matches() {
    assert!(bar("zz", Some("Nobody")).contains(r#"<p class="tpe">Nobody</p>"#));
    assert!(bar("zz", None).contains(r#"<p class="tpe">No matches</p>"#));
}
