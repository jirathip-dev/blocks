use std::path::Path;

use blocks::{Action, Block, Child, Frame, Have, Hello, MediaType, Mirror, Op, Outdated, Screen, Synced, Text};
use serde_json::{json, Value};

#[path = "support/stream.rs"]
mod stream;
#[path = "protocol/terminal.rs"]
mod terminal;

fn took<T: std::fmt::Debug>(t: T) -> Value {
    Value::String(format!("{t:?}").to_lowercase())
}

fn run(case: &Value) -> Result<(), String> {
    let v = u8::try_from(case["v"].as_u64().unwrap()).unwrap();
    let mut m = Mirror::new(v);
    for (i, step) in case["steps"].as_array().unwrap().iter().enumerate() {
        let at = |what: &str, got: Value, want: &Value| {
            if &got == want {
                Ok(())
            } else {
                Err(format!("step {i}: {what} {got}, want {want}"))
            }
        };
        if let Some(h) = step.get("hello") {
            let h: Hello = serde_json::from_value(h.clone()).unwrap();
            let out = m.hello(&h).err().map(|o| serde_json::to_value(o).unwrap());
            at("outdated", out.unwrap_or(Value::Null), &step["outdated"])?;
        } else if let Some(k) = step.get("open") {
            m.open(k.as_str().unwrap());
        } else if let Some(k) = step.get("close") {
            m.close(k.as_str().unwrap());
        } else if let Some(want) = step.get("have") {
            at("have", serde_json::to_value(m.have()).unwrap(), want)?;
        } else if let Some(f) = step.get("frame") {
            let f: Frame = serde_json::from_value(f.clone()).unwrap();
            at("took", took(m.frame(f)), &step["took"])?;
        } else if let Some(s) = step.get("synced") {
            let sent: Vec<Have> = serde_json::from_value(step["sent"].clone()).unwrap();
            let s: Synced = serde_json::from_value(s.clone()).unwrap();
            let got = m.synced(&sent, s).into_iter().map(took).collect();
            at("took", Value::Array(got), &step["took"])?;
        } else if let Some(a) = step.get("action") {
            let sent: Action = serde_json::from_value(a.clone()).unwrap();
            at("action", serde_json::to_value(sent).unwrap(), a)?;
        } else {
            return Err(format!("step {i}: no such step {step}"));
        }
    }
    for (k, want) in case["screens"].as_object().unwrap() {
        let want: Option<Block> = serde_json::from_value(want.clone()).unwrap();
        if m.screen(k) != want.as_ref() {
            return Err(format!("screen {k}: {:?}, want {want:?}", m.screen(k)));
        }
    }
    Ok(())
}

#[test]
fn the_mirror_runs_every_protocol_fixture() {
    let dir = Path::new(env!("CARGO_MANIFEST_DIR")).join("../../fixtures/protocol");
    let mut n = 0;
    let mut bad = vec![];
    for e in std::fs::read_dir(dir).unwrap() {
        let p = e.unwrap().path();
        let case: Value = serde_json::from_str(&std::fs::read_to_string(&p).unwrap()).unwrap();
        n += 1;
        if let Err(e) = run(&case) {
            bad.push(format!("{}: {e}", p.display()));
        }
    }
    assert!(n >= 8, "only {n} protocol fixtures");
    assert!(bad.is_empty(), "{}", bad.join("\n"));
}

#[test]
fn a_media_type_runs_at_the_lower_version_and_refuses_one_more_than_one_apart() {
    let pick = |s: &str| MediaType::pick(s).map(|m| m.to_string());
    let (v2, v3) = (
        Ok("application/vnd.blocks+json;v=2".to_string()),
        Ok("application/vnd.blocks+json;v=3".to_string()),
    );
    assert_eq!(pick("application/vnd.blocks+json;v=2"), v2);
    assert_eq!(pick("text/html, application/vnd.blocks+json; v=3"), v3);
    assert_eq!(pick("application/vnd.blocks+json; v=4"), v3);
    assert_eq!(pick("application/json"), v3);
    assert_eq!(pick(""), v3);
    assert_eq!(pick("application/vnd.blocks+json;v=5"), Err(Outdated::Server));
    assert_eq!(pick("application/vnd.blocks+json;v=1"), Err(Outdated::App));
    assert_eq!(
        pick("application/vnd.blocks+json;v=5, application/vnd.blocks+json;v=2"),
        v2
    );
    let m = MediaType::pick("application/vnd.blocks+json;v=2").unwrap();
    let hello = Hello {
        v: 2,
        sid: "s".into(),
        epoch: "e".into(),
        keys: 16,
    };
    let bytes = m.write(&hello).unwrap();
    assert_eq!(m.read::<Hello>(&bytes).unwrap(), hello);
    assert!(m.read::<Hello>(b"{\"v\": 2}").is_err());
    assert_eq!(Outdated::App.to_string(), "update the app");
}

#[test]
fn a_version_2_client_is_sent_each_old_name_and_today_names_at_3() {
    let parts = Text::read("Shipped on **Monday**.");
    let said = Text::new().id("said").parts(parts.clone()).streaming(true);
    let screen = Screen::new().id("s").blocks(vec![
        Block::Text(Box::new(said.clone())),
        Block::Text(Box::new(Text::new().id("note").markdown("**Hi**"))),
    ]);
    let ops = vec![
        Op::Screen {
            screen: Block::Screen(Box::new(screen)),
        },
        Op::Replace {
            id: "said".into(),
            block: Child::Block(Block::Text(Box::new(said.clone()))),
        },
        Op::Insert {
            into: "s".into(),
            before: None,
            after: None,
            block: Child::Block(Block::Text(Box::new(said))),
        },
    ];
    let at = |v: &str| {
        let m = MediaType::pick(&format!("application/vnd.blocks+json;v={v}")).unwrap();
        serde_json::from_slice::<Value>(&m.write(&ops).unwrap()).unwrap()
    };
    let prose = json!({"type": "prose", "id": "said", "parts": parts, "streaming": true});
    let old = at("2");
    assert_eq!(old[0]["screen"]["blocks"][0], prose);
    assert_eq!(
        old[0]["screen"]["blocks"][1],
        json!({"type": "text", "id": "note", "markdown": "**Hi**"})
    );
    assert_eq!(old[1]["block"], prose);
    assert_eq!(old[2]["block"], prose);
    let back: Vec<Op> = serde_json::from_value(old).unwrap();
    let Op::Replace {
        block: Child::Block(b @ Block::Prose(_)),
        ..
    } = &back[1]
    else {
        panic!("{:?}", back[1]);
    };
    assert_eq!(
        b.clone().current(),
        Block::Text(Box::new(Text::new().id("said").parts(parts).streaming(true)))
    );
    assert_eq!(at("3"), serde_json::to_value(&ops).unwrap());
}

#[test]
fn a_version_2_client_is_sent_a_nav_bar_as_the_old_nav_and_a_side_nav_as_a_sidebar() {
    let bar = json!({"type": "nav", "id": "top", "label": "site", "variant": "bar",
        "brand": {"label": "Blocks", "href": "/", "icon": "◈"},
        "groups": [{"title": "Docs", "links": [
            {"label": "Guides", "href": "/guides", "current": true, "badge": {"count": 2}},
            {"label": "Empty"}
        ]}],
        "footer": [{"label": "Help", "href": "/help"}]});
    let side = json!({"type": "nav", "id": "side", "label": "main", "variant": "side", "groups": []});
    let block = |v: &Value| serde_json::from_value::<Block>(v.clone()).unwrap();
    let screen = Block::Screen(Box::new(Screen::new().id("s").blocks(vec![block(&bar), block(&side)])));
    let m = MediaType::pick("application/vnd.blocks+json;v=2").unwrap();
    let old: Value = serde_json::from_slice(&m.write(&screen).unwrap()).unwrap();
    assert_eq!(
        old["blocks"][0],
        json!({"type": "nav", "id": "top", "brand": {"label": "Blocks", "href": "/"},
            "links": [{"label": "Guides", "href": "/guides", "current": true}, {"label": "Help", "href": "/help"}]})
    );
    assert_eq!(
        old["blocks"][1],
        json!({"type": "sidebar", "id": "side", "label": "main", "groups": []})
    );
}

#[test]
fn each_old_name_reads_as_the_kind_that_took_it_and_goes_back_to_its_sample_one_version_behind() {
    let m = MediaType::pick("application/vnd.blocks+json;v=2").unwrap();
    for old in Block::OLD.iter().filter(|o| o.field.is_none()) {
        let samples: Vec<Block> = blocks::samples()
            .into_iter()
            .filter(|(k, _)| *k == old.was)
            .map(|(_, b)| b)
            .collect();
        assert!(!samples.is_empty(), "{}: no sample", old.was);
        for b in samples {
            let now = b.clone().current();
            assert_ne!(now.kind(), old.was, "{}", old.was);
            let before: Value = serde_json::from_slice(&m.write(&now).unwrap()).unwrap();
            assert_eq!(before, serde_json::to_value(&b).unwrap(), "{}", old.was);
        }
        let retired = old.gone <= blocks::SCHEMA_VERSION;
        assert_eq!(
            Block::KINDS.contains(&old.was),
            !retired,
            "{}: gone at {}",
            old.was,
            old.gone
        );
    }
}

#[test]
fn steps_with_bars_reads_as_a_section_of_rows_each_with_its_bar_and_a_stepper_stays_a_stepper() {
    let old = Block::OLD.iter().find(|o| o.was == "steps").unwrap();
    assert_eq!(old.field, Some("bars"));
    let bars: Block = serde_json::from_value(json!({"type": "steps", "id": "load", "title": "Load",
        "bars": [{"label": "CPU", "value": 62, "tone": "warn", "sub": "4 of 8 cores"}, {"label": "Disk", "value": 10}]}))
    .unwrap();
    assert_eq!(
        serde_json::to_value(bars.current()).unwrap(),
        json!({"type": "section", "id": "load", "header": "Load", "blocks": [
            {"type": "row", "title": "CPU", "subtitle": "4 of 8 cores", "value": "62%",
                "bar": {"label": "CPU", "value": 62, "tone": "warn", "sub": "4 of 8 cores"}},
            {"type": "row", "title": "Disk", "value": "10%", "bar": {"label": "Disk", "value": 10}}]})
    );
    let stepper = blocks::samples().into_iter().find(|(k, _)| *k == "steps").unwrap().1;
    assert_eq!(stepper.clone().current(), stepper);
    let warned = |b: Value| {
        let screen = json!({"type": "screen", "id": "s", "title": "S", "blocks": [b]});
        blocks::guard::lint(&blocks::Built::new(screen), &[])
            .into_iter()
            .filter(|s| s.rule == "lint/old-kind")
            .map(|s| s.detail)
            .collect::<Vec<_>>()
    };
    assert_eq!(
        warned(json!({"type": "steps", "id": "load", "bars": [{"label": "CPU", "value": 62}]})),
        ["a `steps` block with `bars`: write a `section` of rows, each with its `bar`; `bars` is gone in 4.0"]
    );
    assert_eq!(warned(serde_json::to_value(&stepper).unwrap()), Vec::<String>::new());
}

#[test]
fn an_action_reads_null_values_as_empty_and_keeps_a_null_inside_them() {
    let read = |v: Value| serde_json::from_value::<Action>(v).map(|a| a.values);
    let empty = serde_json::Map::new();
    assert_eq!(
        read(json!({"screen": "s", "action": "a", "block": null, "values": null})).unwrap(),
        empty
    );
    assert_eq!(read(json!({"screen": "s", "action": "a"})).unwrap(), empty);
    assert_eq!(
        read(json!({"screen": "s", "action": "a", "values": {}})).unwrap(),
        empty
    );
    let kept = read(json!({"screen": "s", "action": "a", "values": {"note": null}})).unwrap();
    assert_eq!(kept.get("note"), Some(&Value::Null));
}
