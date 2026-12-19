use std::path::{Path, PathBuf};

use blocks::{Built, Fault};
use serde_json::{json, Value};

mod backdrop;
mod choice;
mod extensions;
mod footer;
mod gauge;
mod guard_rules;
mod muted;
mod nav;
mod numpad;
mod pager;
mod rich;
mod toggle;

fn root() -> PathBuf {
    Path::new(env!("CARGO_MANIFEST_DIR")).join("../..")
}

fn read(p: &Path) -> Value {
    serde_json::from_str(&std::fs::read_to_string(p).unwrap()).unwrap()
}

fn files(dir: &str) -> Vec<(String, Value)> {
    let mut out: Vec<(String, Value)> = std::fs::read_dir(root().join(dir))
        .unwrap()
        .map(|e| e.unwrap().path())
        .filter(|p| p.extension().is_some_and(|x| x == "json"))
        .map(|p| (format!("{dir}/{}", p.file_name().unwrap().to_string_lossy()), read(&p)))
        .collect();
    out.sort_by(|a, b| a.0.cmp(&b.0));
    out
}

fn blocks_in(v: &Value, out: &mut Vec<Value>) {
    match v {
        Value::Array(a) => a.iter().for_each(|x| blocks_in(x, out)),
        Value::Object(o) if o.contains_key("type") => out.push(v.clone()),
        Value::Object(o) => o.values().for_each(|x| blocks_in(x, out)),
        _ => {}
    }
}

fn row(id: &str) -> Value {
    json!({"type": "row", "id": id, "title": id})
}

fn faulty() -> Vec<(&'static str, Value, Vec<&'static str>)> {
    let steps = |extra: Value| {
        let mut s =
            json!({"type": "steps", "id": "st", "steps": [{"id": "a", "label": "A"}, {"id": "b", "label": "B"}]});
        s.as_object_mut().unwrap().extend(extra.as_object().unwrap().clone());
        json!({"type": "screen", "id": "s", "blocks": [s]})
    };
    vec![
        (
            "each-fault",
            json!({"type": "screen", "id": "s", "state": {"email": ""}, "blocks": [
                {"type": "row", "id": "a", "title": "one", "colour": "red"},
                {"type": "row", "id": "a", "title": "two"},
                {"type": "row", "id": "b", "title": 3},
                {"type": "text", "id": "", "markdown": "x", "show": {"get": "nope"}},
                {"type": "dial", "id": "g"},
                {"type": "herd", "id": "h"},
                {"type": "island", "name": "x-map", "fallback": {"title": ""}},
                {"type": "form", "id": "f", "fields": [{"type": "text", "name": "email"}]}
            ]}),
            vec!["herd", "row"],
        ),
        (
            "twice-thrice",
            json!({"type": "screen", "id": "s", "blocks": [row("a"), row("a"), {"type": "list", "id": "l", "rows": [row("a"), row("s")]}]}),
            vec![],
        ),
        (
            "act-twice",
            json!({"type": "screen", "id": "s", "blocks": [
                {"type": "row", "id": "r", "title": "R", "tap": {"action": "go"}, "button": {"label": "Go", "action": "go"}},
                {"type": "row", "title": "x", "tap": {"action": "open"}},
                {"type": "row", "title": "y", "tap": {"action": "open"}},
                {"type": "list", "id": "l", "reorder": {"name": "to", "action": "sort"}, "move": {"name": "to", "action": "sort"}, "rows": [row("m")]},
                {"type": "list", "reorder": {"name": "to", "action": "drag"}, "rows": []}
            ]}),
            vec![],
        ),
        (
            "link",
            json!({"type": "screen", "id": "s", "blocks": [
                {"type": "row", "id": "a", "title": "a", "tap": {"url": "javascript:alert(1)"}},
                {"type": "row", "id": "b", "title": "b", "tap": {"open": " JaVa\tscript:x"}},
                {"type": "row", "id": "c", "title": "c", "tap": {"url": "mailto:a@b.c"}},
                {"type": "row", "id": "p", "title": "p", "tap": {"url": "tel:+66812345678"}},
                {"type": "row", "id": "m", "title": "m", "tap": {"url": "sms:+66812345678"}},
                {"type": "row", "id": "d", "title": "d", "tap": {"open": "/next?x=a:b"}},
                {"type": "nav", "id": "n", "label": "n", "variant": "bar", "groups": [{"links": [{"label": "x", "href": "data:text/html,hi"}, {"label": "y", "href": "https://x.y"}]}]}
            ]}),
            vec![],
        ),
        (
            "app-kinds",
            json!({"type": "screen", "id": "s", "blocks": [
                {"type": "herd", "id": "h", "fallback": {"title": "Herd"}},
                {"type": "dial"},
                {"type": "island", "id": "i", "name": "map"},
                {"type": "island", "id": "j", "name": "map", "fallback": {"title": "Map"}}
            ]}),
            vec!["herd", "card", "screen"],
        ),
        (
            "state",
            json!({"type": "screen", "id": "s", "state": {"a": "", "b": 1}, "blocks": [
                {"type": "form", "id": "f", "fields": [{"type": "text", "name": "a"}, {"type": "text", "name": "c"}]},
                {"type": "chips", "id": "ch", "name": "c", "options": [{"value": "x", "label": "X"}]},
                {"type": "text", "id": "t", "markdown": "x", "show": {"all": [{"get": "b"}, {"get": "z"}, {"not": {"get": "y"}}]}}
            ]}),
            vec![],
        ),
        (
            "shape",
            json!({"type": "screen", "id": "s", "subtitle": null, "fallback": {"title": "S"}, "blocks": [
                {"type": "row", "id": "a"},
                {"type": "row", "id": "b", "title": 3},
                {"type": "row", "id": "c", "title": "c", "indent": 300},
                {"type": "row", "id": "d", "title": "d", "indent": -1},
                {"type": "row", "id": "e", "title": "e", "indent": 2.5},
                {"type": "row", "id": "f", "title": "f", "indent": 2, "subtitle": null, "zeta": 1, "alpha": 2},
                {"type": "row", "id": "g", "title": "g", "tap": {"action": "x", "later": true}},
                {"type": "row", "id": "h", "title": "h", "tap": "nowhere"},
                {"type": "section", "id": "i", "blocks": "not a list"},
                {"type": "toast", "id": "j", "title": "Saved", "tone": "a-new-tone"},
                {"type": "config", "id": "k", "fields": [{"type": "text"}]},
                {"type": "card", "id": "l", "title": "x", "buttons": [5, "x"]},
                5,
                "row"
            ]}),
            vec![],
        ),
        (
            "aim",
            json!({"type": "screen", "id": "s", "blocks": [
                {"type": "form", "id": "f", "fields": [
                    {"type": "search", "name": "q", "filters": "people"},
                    {"type": "search", "name": "r", "filters": "nowhere"},
                    {"type": "search", "name": "s", "filters": "t"},
                    {"type": "search", "name": "u", "filters": "l"}
                ]},
                {"type": "table", "id": "people", "columns": [], "rows": []},
                {"type": "section", "id": "sec", "blocks": [{"type": "list", "id": "l", "rows": []}]},
                {"type": "text", "id": "t", "markdown": "x"}
            ]}),
            vec![],
        ),
        ("steps-no-current", steps(json!({"current": "zz"})), vec![]),
        (
            "steps-done-and-current",
            steps(json!({"current": "a", "done": true})),
            vec![],
        ),
        ("steps-neither", steps(json!({})), vec![]),
        ("steps-and-bars", steps(json!({"current": "a", "bars": []})), vec![]),
        ("steps-placed", steps(json!({"current": "b"})), vec![]),
        (
            "side",
            json!({"type": "screen", "id": "s", "blocks": [
                {"type": "section", "id": "a", "side": true, "blocks": [
                    {"type": "section", "id": "b", "side": true, "blocks": []}
                ]},
                {"type": "section", "id": "c", "side": false, "blocks": []},
                {"type": "sheet", "id": "d", "title": "D", "blocks": [
                    {"type": "section", "id": "e", "side": true, "blocks": []},
                    {"type": "section", "id": "f", "blocks": [{"type": "section", "id": "g", "side": true, "blocks": []}]}
                ]}
            ]}),
            vec![],
        ),
        (
            "side-focus",
            json!({"type": "screen", "id": "s", "focus": true, "blocks": [{"type": "section", "id": "a", "side": true, "blocks": []}]}),
            vec![],
        ),
        (
            "option-acts",
            json!({"type": "screen", "id": "s", "blocks": [
                {"type": "choice", "id": "t", "name": "tab", "action": "open", "options": [
                    {"value": "a", "label": "A", "acts": [{"label": "Copy", "action": "copy"}, {"label": "Again", "action": "copy"}]},
                    {"value": "b", "label": "B", "acts": [{"label": "Copy", "action": "copy"}, {"label": "Open", "action": "open"}]}
                ]}
            ]}),
            vec![],
        ),
        (
            "row-hits",
            json!({"type": "screen", "id": "s", "blocks": [
                {"type": "row", "id": "a", "title": "A", "subtitle": {"text": "🚗 drive way", "hits": [[2, 7], [8, 11]]}},
                {"type": "row", "id": "b", "title": "B", "subtitle": {"text": 3, "hits": [[0, 1]]}},
                {"type": "row", "id": "c", "title": "C", "subtitle": {"text": "ab", "hits": [[1, 1]]}},
                {"type": "row", "id": "d", "title": "D", "subtitle": {"text": "🚗ab", "hits": [[1, 4]]}},
                {"type": "row", "id": "e", "title": "E", "badge": {"text": "x", "hits": [[0, 1]]}},
                {"type": "card", "id": "f", "title": "F", "subtitle": {"text": "x", "hits": [[0, 1]]}}
            ]}),
            vec![],
        ),
        (
            "stat-pick",
            json!({"type": "screen", "id": "s", "state": {"dup": null}, "blocks": [
                {"type": "stat", "id": "ok", "items": [{"id": "a", "label": "A", "value": 1}], "pick": {"name": "cert"}},
                {"type": "row", "id": "r", "title": "R", "show": {"eq": [{"get": "cert"}, "a"]}},
                {"type": "stat", "id": "empty-name", "items": [{"id": "a", "label": "A", "value": 1}], "pick": {"name": ""}},
                {"type": "stat", "id": "no-items", "label": "A", "value": 1, "pick": {"name": "k1"}},
                {"type": "stat", "id": "no-id", "items": [{"label": "A", "value": 1}], "pick": {"name": "k2"}},
                {"type": "stat", "id": "dup-id", "items": [{"id": "a", "label": "A", "value": 1}, {"id": "a", "label": "B", "value": 2}], "pick": {"name": "k3"}},
                {"type": "stat", "id": "bad-default", "items": [{"id": "a", "label": "A", "value": 1}], "pick": {"name": "k4", "default": "missing"}},
                {"type": "stat", "id": "dup-key", "items": [{"id": "a", "label": "A", "value": 1}], "pick": {"name": "dup", "default": "a"}}
            ]}),
            vec![],
        ),
        (
            "row-cells",
            json!({"type": "screen", "id": "s", "blocks": [
                {"type": "row", "id": "ok-pair", "rail": {"label": "12", "sub": "Thu"}, "cells": [
                    {"type": "row", "id": "c1", "title": "Request", "tap": {"action": "open"}},
                    {"type": "row", "id": "c2", "title": "Report", "tap": {"action": "open"}}
                ]},
                {"type": "row", "id": "ok-one", "cells": [{"type": "row", "id": "c3", "title": "Only"}]},
                {"type": "row", "id": "empty-cells", "cells": []},
                {"type": "row", "id": "three-cells", "cells": [row("t1"), row("t2"), row("t3")]},
                {"type": "row", "id": "not-row", "cells": [{"type": "text", "id": "tx", "markdown": "x"}]},
                {"type": "row", "id": "nested-cells", "cells": [{"type": "row", "id": "nc", "cells": [row("inner")]}]},
                {"type": "row", "id": "nested-rail", "cells": [{"type": "row", "id": "nr", "title": "R", "rail": {"label": "1"}}]},
                {"type": "row", "id": "empty-rail", "title": "R", "rail": {"label": "  "}},
                {"type": "row", "id": "cells-tap", "tap": {"action": "go"}, "cells": [row("ct")]},
                {"type": "row", "id": "cells-swipe", "swipe": [{"label": "Del", "action": "del"}], "cells": [row("cs")]},
                {"type": "row", "id": "cells-rounds", "rounds": [{"id": "rd", "name": "n", "state": "done"}], "cells": [row("cr")]}
            ]}),
            vec![],
        ),
        ("no-object", json!("screen"), vec![]),
        ("backdrop-land", backdrop::lands(), vec![]),
    ]
}

fn cases() -> String {
    let mut all: Vec<(String, Value, Vec<&str>)> =
        faulty().into_iter().map(|(n, s, a)| (n.to_string(), s, a)).collect();
    for (name, v) in files("fixtures/blocks").into_iter().chain(files("fixtures/built")) {
        all.push((name, v, vec![]));
    }
    for app in ["sample-chat", "sample-dashboard"] {
        for (name, v) in files(&format!("fixtures/screens/{app}")) {
            let mut found = vec![];
            blocks_in(&v, &mut found);
            let named = found
                .into_iter()
                .enumerate()
                .map(|(i, b)| (format!("{name}#{i}"), b, vec![]));
            all.extend(named);
        }
    }
    let out: Vec<Value> = all
        .into_iter()
        .map(|(name, screen, app)| {
            let faults = Built::new(screen.clone()).check(&app);
            json!({"name": name, "screen": screen, "app": app, "faults": faults})
        })
        .collect();
    serde_json::to_string_pretty(&out).unwrap() + "\n"
}

#[test]
fn generated_cases_are_the_crates_faults() {
    let want = cases();
    let at = root().join("fixtures/check/cases.json");
    if std::env::var_os("BLOCKS_GEN").is_some() {
        std::fs::create_dir_all(at.parent().unwrap()).unwrap();
        std::fs::write(&at, &want).unwrap();
    }
    let got = std::fs::read_to_string(&at).unwrap_or_default();
    assert!(
        got == want,
        "fixtures/check/cases.json is not what Built::check gives: run `just gen`"
    );
}

#[test]
fn the_cases_cover_every_fault() {
    let all: Value = serde_json::from_str(&cases()).unwrap();
    let mut seen: Vec<&str> = all
        .as_array()
        .unwrap()
        .iter()
        .flat_map(|c| c["faults"].as_array().unwrap())
        .map(|f| f["fault"].as_str().unwrap())
        .collect();
    seen.sort_unstable();
    seen.dedup();
    let want = [
        "act-twice",
        "aim",
        "bare",
        "clash",
        "extra",
        "land",
        "link",
        "shape",
        "state",
        "twice",
        "unknown",
        "unnamed",
    ];
    assert_eq!(seen, want);
}

#[test]
fn a_search_aimed_at_no_list_or_table_is_an_aim_fault() {
    let (_, screen, _) = faulty().into_iter().find(|(n, ..)| *n == "aim").unwrap();
    let faults = serde_json::to_value(Built::new(screen).check(&[])).unwrap();
    assert_eq!(
        faults,
        json!([{"fault": "aim", "field": "r", "id": "nowhere"}, {"fault": "aim", "field": "s", "id": "t"}])
    );
}

#[test]
fn side_counts_only_on_a_non_focus_screens_or_a_modals_own_section() {
    let sides = |name: &str| {
        let (_, screen, _) = faulty().into_iter().find(|(n, ..)| *n == name).unwrap();
        let faults = serde_json::to_value(Built::new(screen).check(&[])).unwrap();
        let why = |f: &&Value| f["why"].as_str().is_some_and(|w| w.starts_with("side is set"));
        faults.as_array().unwrap().iter().filter(why).count()
    };
    assert_eq!(sides("side"), 2);
    assert_eq!(sides("side-focus"), 1);
}

#[test]
fn a_column_counts_only_in_a_columns_section_and_a_stretch_needs_an_id_and_a_width() {
    let stretch = json!({"action": "resize", "name": "width"});
    let lane = |id: Option<&str>, column: Value, stretches: bool| {
        let mut s = json!({"type": "section", "header": "Lane", "column": column, "blocks": []});
        if let Some(id) = id {
            s["id"] = id.into();
        }
        if stretches {
            s["stretch"] = stretch.clone();
        }
        s
    };
    let screen = |blocks: Vec<Value>| json!({"type": "screen", "id": "s", "blocks": [{"type": "section", "id": "board", "columns": true, "blocks": blocks}]});
    let faults = |v: Value| serde_json::to_value(Built::new(v).check(&[])).unwrap();
    let fine = screen(vec![
        lane(Some("a"), json!({"width": 300}), false),
        lane(Some("b"), json!({"fill": 2, "min": 240}), false),
        lane(Some("c"), json!({"width": 500, "min": 280, "max": 900}), true),
    ]);
    assert_eq!(faults(fine), json!([]));
    let stray = json!({"type": "screen", "id": "s", "blocks": [{"type": "section", "id": "board", "blocks": [lane(Some("a"), json!({"width": 300}), false)]}]});
    let why = "column is set on a section that is not a columns section's own block";
    assert_eq!(
        faults(stray),
        json!([{"fault": "shape", "kind": "section", "why": why}])
    );
    let bad = screen(vec![
        lane(None, json!({"width": 500}), true),
        lane(Some("b"), json!({"min": 280}), true),
        lane(Some("c"), json!({"width": 500, "min": 900, "max": 280}), false),
    ]);
    assert_eq!(
        faults(bad),
        json!([
            {"fault": "unnamed", "kind": "section"},
            {"fault": "shape", "kind": "section", "why": "stretch is set on a section with no column width to start from"},
            {"fault": "shape", "kind": "section", "why": "a column from 900 px up to 280 px"},
        ])
    );
}

#[test]
fn a_message_with_one_emoji_twice_and_a_token_bar_with_one_id_twice_or_a_non_row_are_shape_faults() {
    let faults = |b: Value| Built::new(json!({"type": "screen", "id": "s", "blocks": [b]})).check(&[]);
    let shape = |kind: &str, why: &str| {
        vec![Fault::Shape {
            kind: kind.into(),
            why: why.into(),
        }]
    };
    let chip = |emoji: &str| json!({"emoji": emoji, "count": 1});
    let message = |reactions: Value| json!({"type": "message", "id": "m", "role": "agent", "name": "Mira", "reactions": reactions});
    assert_eq!(faults(message(json!([chip("👍"), chip("🎉")]))), vec![]);
    assert_eq!(
        faults(message(json!([chip("👍"), chip("👍")]))),
        shape("message", "two reactions with the emoji 👍")
    );
    let token = |id: &str| json!({"id": id, "name": id});
    let bar = |tokens: Value, rows: Value| json!({"type": "tokens", "id": "to", "label": "To:", "action": "to", "tokens": tokens, "rows": rows});
    assert_eq!(faults(bar(json!([token("a"), token("b")]), json!([row("k")]))), vec![]);
    assert_eq!(
        faults(bar(json!([token("a"), token("a")]), json!([]))),
        shape("tokens", "two tokens with the id a")
    );
    let text = json!({"type": "text", "id": "t", "markdown": "x"});
    assert_eq!(
        faults(bar(json!([]), json!([text]))),
        shape("tokens", "a block other than a `row` in `rows`")
    );
}

#[test]
fn a_toolbar_with_nothing_in_it_or_a_bad_group_and_a_pairs_list_out_of_range_are_shape_faults() {
    let faults = |b: Value| Built::new(json!({"type": "screen", "id": "s", "blocks": [b]})).check(&[]);
    let shape = |kind: &str, why: &str| {
        vec![Fault::Shape {
            kind: kind.into(),
            why: why.into(),
        }]
    };
    let item = |label: &str| json!({"label": label, "tap": {"action": label}});
    let bar = |start: Value| json!({"type": "toolbar", "id": "t", "label": "Lanes", "start": start});
    assert_eq!(faults(bar(json!([item("a")]))), vec![]);
    assert_eq!(
        faults(bar(json!([]))),
        shape("toolbar", "no item in `start`, `center`, `end` or `overflow`")
    );
    let one = json!([{"label": "View", "group": [item("list")]}]);
    assert_eq!(
        faults(bar(one)),
        shape("toolbar", "the group \"View\" with fewer than two items")
    );
    let on = |label: &str| json!({"label": label, "pressed": true, "tap": {"action": label}});
    let two = json!([{"label": "View", "group": [on("list"), on("board")]}]);
    assert_eq!(
        faults(bar(two)),
        shape("toolbar", "more than one `pressed` item in the group \"View\"")
    );
    let pairs = |columns: Value, rows: Value| json!({"type": "list", "id": "p", "style": "pairs", "columns": columns, "rows": rows});
    let pair = json!({"type": "row", "id": "b", "title": "Branch", "value": "staging"});
    assert_eq!(faults(pairs(json!(3), json!([pair.clone()]))), vec![]);
    assert_eq!(
        faults(pairs(json!(4), json!([pair.clone()]))),
        shape("list", "4 `columns`, not 1 to 3")
    );
    let text = json!({"type": "text", "id": "x", "markdown": "x"});
    assert_eq!(
        faults(pairs(json!(2), json!([text]))),
        shape("list", "a block other than a `row` in a pairs list")
    );
    let plain = json!({"type": "list", "id": "l", "columns": 2, "rows": [pair]});
    assert_eq!(
        faults(plain),
        shape("list", "`columns` on a list that is not `style: \"pairs\"`")
    );
}

#[test]
fn tab_columns_need_an_id_and_titled_sections_and_a_pane_needs_tab_columns() {
    let pane = |id: &str, header: &str| json!({"type": "section", "id": id, "header": header, "blocks": []});
    let faults = |s: Value| {
        serde_json::to_value(Built::new(json!({"type": "screen", "id": "s", "blocks": [s]})).check(&[])).unwrap()
    };
    let tabs = |extra: Value| {
        let mut s = json!({"type": "section", "id": "crew", "columns": "tabs", "blocks": [pane("seats", "Seats"), pane("needs", "Requirements")]});
        s.as_object_mut().unwrap().extend(extra.as_object().unwrap().clone());
        s
    };
    assert_eq!(faults(tabs(json!({}))), json!([]));
    assert_eq!(faults(tabs(json!({"pane": "needs"}))), json!([]));
    assert_eq!(faults(tabs(json!({"columns": "stack"}))), json!([]));
    let mut nameless = tabs(json!({}));
    nameless.as_object_mut().unwrap().remove("id");
    assert_eq!(faults(nameless), json!([{"fault": "unnamed", "kind": "section"}]));
    let why = |w: &str| json!([{"fault": "shape", "kind": "section", "why": w}]);
    assert_eq!(
        faults(tabs(json!({"columns": "stack", "pane": "needs"}))),
        why("pane is set on a section whose columns are not \"tabs\"")
    );
    assert_eq!(
        faults(tabs(json!({"blocks": [pane("seats", "Seats"), pane("needs", " ")]}))),
        why("columns is \"tabs\" on a section whose blocks are not each a section with an id and a header")
    );
}
