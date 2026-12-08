mod support;

use std::io::Write;
use std::time::{Duration, Instant};

use blocks::behave::{start, view};
use blocks::{apply, diff, Block, Built};
use support::{mutate, screen, Rng};

fn time<T>(runs: u32, mut f: impl FnMut() -> T) -> Duration {
    let mut batch = || {
        let start = Instant::now();
        for _ in 0..runs {
            std::hint::black_box(f());
        }
        start.elapsed() / runs
    };
    (0..5).map(|_| batch()).min().unwrap()
}

fn record(line: &str) {
    println!("{line}");
    if let Ok(path) = std::env::var("GITHUB_STEP_SUMMARY") {
        let mut f = std::fs::OpenOptions::new()
            .append(true)
            .create(true)
            .open(path)
            .unwrap();
        writeln!(f, "{line}").unwrap();
    }
}

fn report(what: &str, took: Duration, budget: Duration) {
    record(&format!(
        "| {what} | {:.1} µs | {:.1} µs |",
        took.as_secs_f64() * 1e6,
        budget.as_secs_f64() * 1e6
    ));
    assert!(took <= budget, "{what}: {took:?} is over its budget of {budget:?}");
}

#[test]
#[ignore = "release only: `just perf`"]
fn blocks_cold_and_warm_first_paint_are_tracked() {
    let path = std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("../../docs/bench-blocks.json");
    let bench: serde_json::Value = serde_json::from_str(&std::fs::read_to_string(path).unwrap()).unwrap();
    let date = bench["date"].as_str().unwrap_or("?");
    for (profile, results) in [("desktop", &bench["results"]), ("phone", &bench["phone"])] {
        for (paint, key) in [("cold", "first_paint_cold_ms"), ("warm", "first_paint_warm_ms")] {
            let median = results[key]["median"].as_f64();
            let took = median.map_or_else(|| "missing".to_owned(), |ms| format!("{ms:.1} ms"));
            record(&format!(
                "| blocks {paint} first paint, {profile} (bench {date}) | {took} | tracked |"
            ));
        }
    }
}

fn screens() -> (Block, Block) {
    let mut rng = Rng::new(7);
    let old = screen(&mut rng, 200, 40);
    let new = mutate(&mut rng, &old, &mut 0, 40);
    (old, new)
}

#[test]
#[ignore = "release only: `just perf`"]
fn diffing_a_200_row_screen_stays_under_budget() {
    let (old, new) = screens();
    report(
        "diff a 200-row screen",
        time(400, || diff(&old, &new)),
        Duration::from_micros(150),
    );
}

#[test]
#[ignore = "release only: `just perf`"]
fn applying_the_ops_of_a_200_row_screen_stays_under_budget() {
    let (old, new) = screens();
    let ops = diff(&old, &new);
    let took = time(400, || {
        let mut s = old.clone();
        apply(&mut s, &ops).unwrap();
        s
    });
    report("apply the ops to a 200-row screen", took, Duration::from_micros(150));
}

#[test]
#[ignore = "release only: `just perf`"]
fn a_500_kb_screen_serializes_and_parses_under_budget() {
    let big = screen(&mut Rng::new(9), 5000, 90);
    let json = serde_json::to_string(&big).unwrap();
    assert!(json.len() >= 500_000, "the screen is only {} bytes", json.len());
    report(
        "serialize a 500 KB screen",
        time(10, || serde_json::to_string(&big).unwrap()),
        Duration::from_millis(3),
    );
    let took = time(10, || serde_json::from_str::<Block>(&json).unwrap());
    report("parse a 500 KB screen", took, Duration::from_millis(5));
}

#[test]
#[ignore = "release only: `just perf`"]
fn writing_a_500_kb_screen_as_a_site_fragment_stays_under_budget() {
    let big = blocks::Built::new(serde_json::to_value(screen(&mut Rng::new(9), 5000, 90)).unwrap());
    let took = time(10, || blocks::site::fragment(&big, "/act"));
    report("write a 500 KB screen as HTML", took, Duration::from_millis(10));
}

#[test]
#[ignore = "release only: `just perf`"]
fn checking_a_200_node_layout_stays_under_budget() {
    let contract = blocks::layout::Contract {
        components: &[],
        locked: &[],
    };
    let rows: Vec<String> = (0..199)
        .map(|i| format!(r#"{{"type": "screen", "source": "core", "path": "/screens/r{i}", "place": "push"}}"#))
        .collect();
    let text = format!(
        r#"{{"format": 1, "root": {{"type": "nav", "slots": {{"main": [{}]}}}}}}"#,
        rows.join(",")
    );
    let took = time(200, || blocks::layout::check(&text, &contract).unwrap());
    report("check a 200-node layout", took, Duration::from_micros(300));
}

#[test]
#[ignore = "release only: `just perf`"]
fn viewing_a_200_row_screen_with_a_show_on_every_block_stays_under_budget() {
    fn shows(v: &mut serde_json::Value) {
        if let Some(o) = v.as_object_mut() {
            o.insert("show".into(), serde_json::json!({"not": {"eq": [{"get": "q"}, "x"]}}));
        }
        for k in ["blocks", "rows"] {
            v.get_mut(k)
                .and_then(|l| l.as_array_mut())
                .into_iter()
                .flatten()
                .for_each(shows);
        }
    }
    let mut v = serde_json::to_value(screens().0).unwrap();
    shows(&mut v);
    let screen = Built::new(v);
    let state = start(&screen);
    report(
        "behave::view of a 200-row screen",
        time(400, || view(&screen, &state)),
        Duration::from_micros(1000),
    );
}

#[test]
#[ignore = "release only: `just perf`"]
fn linting_the_42_goldens_stays_under_budget() {
    let root = std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("../../fixtures/screens");
    let goldens: Vec<Built> = ["sample-chat", "sample-dashboard"]
        .iter()
        .flat_map(|app| std::fs::read_dir(root.join(app)).unwrap())
        .map(|e| Built::new(serde_json::from_str(&std::fs::read_to_string(e.unwrap().path()).unwrap()).unwrap()))
        .collect();
    assert_eq!(goldens.len(), 42);
    let lint = || goldens.iter().map(|g| blocks::guard::lint(g, &[]).len()).sum::<usize>();
    report(
        "guard::lint of the 42 goldens",
        time(20, lint),
        Duration::from_millis(50),
    );
}

#[test]
#[ignore = "release only: `just perf`"]
fn reading_a_16000_character_model_reply_stays_under_budget() {
    let catalog = blocks::catalog::Catalog::read(
        r#"{"name": "say", "kinds": {"prose": {}, "row": {}, "button": {"actions": ["pick"]}}, "links": ["https://"]}"#,
    )
    .unwrap();
    let md = "A **plan** with [docs](https://docs.example/) and a list:\n\n- one\n- two\n\n".repeat(13);
    let mut blocks = vec![];
    for i in 0..13 {
        blocks.push(serde_json::json!({"type": "prose", "markdown": md}));
        blocks.push(serde_json::json!({"type": "row", "title": format!("Row {i}"), "subtitle": "A plan"}));
    }
    for i in 0..3 {
        blocks.push(serde_json::json!({"type": "button", "label": format!("Pick {i}"), "action": "pick"}));
    }
    let text = serde_json::json!({ "blocks": blocks }).to_string();
    assert!((14_000..=16_000).contains(&text.len()), "{} characters", text.len());
    let cut = &text[..text.len() - 40];
    let fit = blocks::model::read(&catalog, "r", &text)
        .map_err(|no| no.say())
        .unwrap();
    assert_eq!(fit.blocks.len(), 29);
    report(
        "model::read a 16,000-character reply",
        time(20, || blocks::model::read(&catalog, "r", &text).is_ok()),
        Duration::from_millis(6),
    );
    report(
        "model::read the same reply cut short",
        time(20, || blocks::model::read(&catalog, "r", cut).is_ok()),
        Duration::from_millis(6),
    );
}

#[test]
fn the_server_drawn_page_paints_from_its_first_response_alone_in_the_bench() {
    let path = std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("../../bench/results.json");
    let bench: serde_json::Value = serde_json::from_str(&std::fs::read_to_string(path).unwrap()).unwrap();
    let date = bench["date"].as_str().unwrap_or("?");
    let got = |name: &str, key: &str| &bench["results"][name]["desktop"][key]["median"];
    let count = |name: &str, key: &str| {
        got(name, key)
            .as_u64()
            .unwrap_or_else(|| panic!("bench/results.json has no {name} desktop {key}"))
    };
    for name in ["blocks-ssr", "topcoat"] {
        for paint in ["cold", "warm"] {
            record(&format!(
                "| {name} {paint} first paint, desktop (bench {date}) | {:.1} ms | tracked |",
                got(name, &format!("first_paint_{paint}_ms")).as_f64().unwrap()
            ));
        }
        for key in ["first_paint_requests", "first_paint_blocking_scripts"] {
            let n = count(name, key);
            let budget = if name == "topcoat" { "tracked" } else { "0" };
            record(&format!("| {name} {key} (bench {date}) | {n} | {budget} |"));
        }
    }
    for key in ["first_paint_requests", "first_paint_blocking_scripts"] {
        let n = count("blocks-ssr", key);
        assert_eq!(
            n, 0,
            "blocks-ssr's first paint waits on {n} {key} beyond its first response"
        );
    }
    assert!(
        count("blocks", "first_paint_requests") > 0,
        "the client-drawn blocks row should need a request before first paint"
    );
}
