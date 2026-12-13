use blocks::site;
use blocks::Built;

#[test]
fn thai_locale_words_cover_nav_pin_media_and_table() {
    let th = blocks::Locale {
        lang: Some(blocks::Lang::Th),
        ..blocks::Locale::default()
    };
    for key in [
        "pin",
        "unpin",
        "pinSide",
        "unpinSide",
        "into",
        "intoGroup",
        "delete",
        "columns",
        "colsHidden",
        "row1",
        "rowsN",
        "rowsOf",
        "sort",
        "sortLabel",
        "asSent",
        "sortSent",
        "sortBy",
        "selected",
        "clear",
        "export",
        "exportSel",
        "exportAll",
        "filter",
        "total",
    ] {
        let w = th.word(key);
        assert!(!w.is_empty(), "missing Thai word for {key}");
        let stripped = w
            .replace("{n}", "")
            .replace("{m}", "")
            .replace("{col}", "")
            .replace("{dir}", "");
        assert!(
            !stripped.chars().any(|c| c.is_ascii_alphabetic()),
            "Thai word for {key} has English letters: {w}"
        );
    }
}

#[test]
fn site_renders_thai_nav_pin_and_table_words() {
    let screen = Built::new(serde_json::json!({
        "type": "screen",
        "id": "th",
        "title": "หน้าจอ",
        "locale": { "lang": "th" },
        "blocks": [
            {
                "type": "nav",
                "id": "side",
                "pinned": true,
                "groups": [{ "links": [{ "label": "ภาพรวม", "href": "/", "current": true }] }]
            },
            {
                "type": "table",
                "id": "t",
                "title": "รายการ",
                "columns": [
                    { "id": "name", "label": "ชื่อ", "kind": "text" },
                    { "id": "qty", "label": "จำนวน", "kind": "number", "total": "sum" }
                ],
                "rows": [
                    { "id": "r1", "cells": { "name": "หนึ่ง", "qty": 10 } },
                    { "id": "r2", "cells": { "name": "สอง", "qty": 20 } }
                ]
            }
        ]
    }));
    let html = site::fragment(&screen, "/act");
    assert!(!html.contains("data-fallback"), "unexpected fallback in {html}");
    for want in ["ปักหมุด", "เลิกปักหมุด", "ปักหมุดแถบข้าง", "2 แถว", "รวม"]
    {
        assert!(html.contains(want), "{want} not in {html}");
    }
    for bad in [">pin<", ">unpin<", "pin sidebar", "2 rows", ">Total<"] {
        assert!(!html.contains(bad), "unexpected English {bad} in {html}");
    }
}
