use blocks::site;
use blocks::Built;

fn side(n: usize, current: usize) -> String {
    let links: Vec<_> = (0..n - 1)
        .map(|i| serde_json::json!({"label": format!("P{i}"), "href": format!("#p{i}"), "icon": "•", "current": i == current}))
        .collect();
    let b = Built::new(
        serde_json::json!({"type": "sidebar", "id": "side", "label": "main", "groups": [
        {"links": links[..3.min(n - 1)]},
        {"title": "Second", "links": links[3.min(n - 1)..]}
    ], "footer": [{"label": "Help", "href": "#help", "icon": "?"}]}),
    );
    site::fragment(&b, "/act")
}

fn bar(h: &str) -> Vec<String> {
    let start = h.find("<ul class=\"sdtb\">").unwrap();
    let end = start + h[start..].find("</ul>").unwrap();
    h[start..end]
        .split("title=\"")
        .skip(1)
        .map(|t| t.split('"').next().unwrap().to_owned())
        .collect()
}

#[test]
fn the_phone_bar_holds_every_link_up_to_five_else_four_and_more() {
    for (n, want) in [
        (4, vec!["P0", "P1", "P2", "Help"]),
        (5, vec!["P0", "P1", "P2", "P3", "Help"]),
        (6, vec!["P0", "P1", "P2", "P3", "More"]),
        (9, vec!["P0", "P1", "P2", "P3", "More"]),
    ] {
        let h = side(n, 99);
        assert_eq!(bar(&h), want, "{n}: {h}");
    }
    let more = side(9, 99);
    assert!(more.contains("<a class=\"sdk sdm\" href=\"#sd-side\" aria-label=\"More\" title=\"More\" aria-controls=\"sd-side\" aria-haspopup=\"dialog\"><i class=\"sdi\" aria-hidden=\"true\">•••</i><span class=\"sdl\">More</span></a>"), "{more}");
    assert!(
        !more.contains("≡") && !more.contains("class=\"sdn\"") && !more.contains("×"),
        "{more}"
    );
}

#[test]
fn the_current_tab_is_marked_and_a_current_page_behind_more_fills_more() {
    let h = side(6, 1);
    assert!(
        h.contains("<li><a class=\"sdk\" href=\"#p1\" title=\"P1\" aria-current=\"page\">"),
        "{h}"
    );
    assert!(
        h.contains("<a class=\"sdk sdm\" href=\"#sd-side\" aria-label=\"More\""),
        "{h}"
    );
    let h = side(9, 6);
    assert!(
        h.contains("<a class=\"sdk sdm in\" href=\"#sd-side\" aria-label=\"More\""),
        "{h}"
    );
}

#[test]
fn a_named_icon_writes_inline_line_svg_in_the_rail_bar_and_tab_and_an_unknown_name_its_text() {
    let b = Built::new(
        serde_json::json!({"type": "sidebar", "id": "side", "label": "main", "groups": [{"links": [
            {"label": "Inbox", "href": "#inbox", "icon": "inbox", "current": true},
            {"label": "Mail", "href": "#mail", "icon": "mailbox"}
        ]}]}),
    );
    let h = site::fragment(&b, "/act");
    let inbox = "<svg class=\"sdi b-ic\" viewBox=\"0 0 16 16\" aria-hidden=\"true\"><polyline points=\"2.25,9.5 5.25,9.5 6.25,11.25 9.75,11.25 10.75,9.5 13.75,9.5\"></polyline><polygon points=\"3.5,3.25 12.5,3.25 13.75,9.5 13.75,13.75 2.25,13.75 2.25,9.5\"></polygon></svg>";
    assert_eq!(h.matches(inbox).count(), 2, "the rail and the tab: {h}");
    assert_eq!(
        h.matches("<i class=\"sdi\" aria-hidden=\"true\">mailbox</i>").count(),
        2,
        "{h}"
    );
    let bar = Built::new(
        serde_json::json!({"type": "nav", "id": "n", "label": "site", "variant": "bar", "groups": [{"links": [
            {"label": "Docs", "href": "/docs", "icon": "search"}
        ]}]}),
    );
    let h = site::fragment(&bar, "/act");
    assert!(h.contains("<a href=\"/docs\"><svg class=\"b-ic\" viewBox=\"0 0 16 16\" aria-hidden=\"true\"><circle cx=\"7\" cy=\"7\" r=\"4.25\"></circle><polyline points=\"10.25,10.25 13.75,13.75\"></polyline></svg>Docs</a>"), "{h}");
}

#[test]
fn mic_phone_and_send_are_built_in_line_icons_not_their_words() {
    let bar = Built::new(
        serde_json::json!({"type": "nav", "id": "n", "label": "site", "variant": "bar", "groups": [{"links": [
            {"label": "Dictate", "href": "#mic", "icon": "mic"},
            {"label": "Call", "href": "#call", "icon": "phone"},
            {"label": "Send", "href": "#send", "icon": "send"}
        ]}]}),
    );
    let h = site::fragment(&bar, "/act");
    assert_eq!(
        h.matches("<svg class=\"b-ic\" viewBox=\"0 0 16 16\" aria-hidden=\"true\">")
            .count(),
        3,
        "{h}"
    );
    assert!(h.contains("<a href=\"#send\"><svg class=\"b-ic\" viewBox=\"0 0 16 16\" aria-hidden=\"true\"><polyline points=\"8,13.75 8,2.5\"></polyline><polyline points=\"3.75,6.75 8,2.5 12.25,6.75\"></polyline></svg>Send</a>"), "{h}");
    for word in [">mic<", ">phone<", ">send<"] {
        assert!(!h.contains(word), "{word} drawn as text: {h}");
    }
}

#[test]
fn phone_labelled_marks_the_nav_so_the_tab_bar_shows_labels_and_tabs_or_none_mark_nothing() {
    let nav = |phone: serde_json::Value| {
        let mut b = serde_json::json!({"type": "nav", "id": "side", "label": "main", "groups": [{"links": [{"label": "Inbox", "href": "#inbox"}]}]});
        if !phone.is_null() {
            b["phone"] = phone;
        }
        site::fragment(&Built::new(b), "/act")
    };
    let h = nav("labelled".into());
    assert!(h.contains("data-phone=\"labelled\""), "{h}");
    assert!(h.contains("<ul class=\"sdtb\">"), "{h}");
    for phone in [serde_json::Value::Null, "tabs".into()] {
        let h = nav(phone);
        assert!(!h.contains("data-phone"), "{h}");
    }
}

#[test]
fn a_footer_item_with_a_menu_writes_a_popover_menu_in_the_rail_and_an_opener_in_the_tab_bar() {
    let b = Built::new(serde_json::json!({
        "type": "nav",
        "id": "side",
        "label": "main",
        "groups": [{"links": [{"label": "Home", "href": "#home", "icon": "H"}]}],
        "footer": [{
            "label": "Account",
            "icon": "AC",
            "menu": [
                {"label": "Settings", "tap": {"url": "#settings"}},
                {"label": "OneDrive · connected", "action": "onedrive"},
                {"label": "Sign out", "action": "sign-out", "tone": "bad"}
            ]
        }]
    }));
    let h = site::fragment(&b, "/act");
    assert!(
        h.contains("<button class=\"sdk mnb\" type=\"button\" popovertarget=\"m-side-side-foot-0\" aria-haspopup=\"menu\" data-menu=\"foot-0\" aria-expanded=\"false\" title=\"Account\">"),
        "{h}"
    );
    assert!(
        h.contains("<span class=\"mnu as-surface\" id=\"m-side-side-foot-0\" popover=\"\" role=\"menu\" aria-label=\"Account\">"),
        "{h}"
    );
    assert!(
        h.contains("<a class=\"btn mni\" role=\"menuitem\" href=\"#settings\"") && h.contains(">Settings</span></a>"),
        "{h}"
    );
    assert!(
        h.contains("<button class=\"mni\" role=\"menuitem\" type=\"submit\"")
            && h.contains("data-action=\"onedrive\"")
            && h.contains(">OneDrive · connected</span></button>"),
        "{h}"
    );
    assert!(
        h.contains("<span class=\"mnr\" role=\"separator\"></span>")
            && h.contains("class=\"mni bad\"")
            && h.contains("Sign out"),
        "{h}"
    );
    assert!(
        h.contains("<a class=\"sdk sdm\" href=\"#sd-side\" aria-label=\"Account\" title=\"Account\" aria-controls=\"sd-side\" aria-haspopup=\"dialog\">"),
        "{h}"
    );
}

#[test]
fn gate_gauge_and_pulse_are_built_in_line_icons_not_their_words() {
    let bar = Built::new(
        serde_json::json!({"type": "nav", "id": "n", "label": "site", "variant": "bar", "groups": [{"links": [
            {"label": "Gates", "href": "#gates", "icon": "gate"},
            {"label": "Load", "href": "#load", "icon": "gauge"},
            {"label": "Activity", "href": "#activity", "icon": "pulse"}
        ]}]}),
    );
    let h = site::fragment(&bar, "/act");
    assert_eq!(
        h.matches("<svg class=\"b-ic\" viewBox=\"0 0 16 16\" aria-hidden=\"true\">")
            .count(),
        3,
        "{h}"
    );
    assert!(h.contains("<a href=\"#activity\"><svg class=\"b-ic\" viewBox=\"0 0 16 16\" aria-hidden=\"true\"><polyline points=\"2.25,8.5 5,8.5 6.5,3.75 9.5,12.25 11,8.5 13.75,8.5\"></polyline></svg>Activity</a>"), "{h}");
    for word in [">gate<", ">gauge<", ">pulse<"] {
        assert!(!h.contains(word), "{word} drawn as text: {h}");
    }
}

#[test]
fn a_wide_only_group_stays_out_of_the_phone_bar_and_is_marked_for_wide_alone() {
    let link = |l: String| serde_json::json!({"label": l, "href": format!("#{l}"), "icon": "•"});
    let b = Built::new(
        serde_json::json!({"type": "nav", "id": "side", "label": "main", "groups": [
        {"links": (0..4).map(|i| link(format!("P{i}"))).collect::<Vec<_>>()},
        {"title": "Recent", "wide": true, "links": (0..6).map(|i| link(format!("T{i}"))).collect::<Vec<_>>()}
    ], "footer": (["Code", "Load", "Settings"].map(|l| link(l.into())))}),
    );
    let h = site::fragment(&b, "/act");
    assert_eq!(bar(&h), ["P0", "P1", "P2", "P3", "More"], "{h}");
    assert!(
        h.contains("<section class=\"sdgr\" aria-labelledby=\"sd-side-t1\" data-wide=\"\">"),
        "{h}"
    );
    assert!(h.contains("title=\"T5\""), "{h}");
}
