use std::path::{Path, PathBuf};

use blocks::wire::old;
use blocks::{
    apply, diff, ApplyError, Block, Built, Op, Page, Press, TermAt, TermColour, TermCursor, TermEvent, TermRow,
    TermRun, Terminal,
};
use serde_json::Value;

use super::stream::{self, generated, record, screen, Stream};

fn dir() -> PathBuf {
    Path::new(env!("CARGO_MANIFEST_DIR")).join("../../fixtures/terminal")
}

fn read(name: &str) -> Value {
    serde_json::from_str(&std::fs::read_to_string(dir().join(name)).unwrap()).unwrap()
}

fn term_in(s: &Block) -> &Terminal {
    let Block::Screen(s) = s else { panic!("no screen") };
    let Some(Block::Terminal(t)) = s.blocks.as_ref().and_then(|b| b.first()) else {
        panic!("no terminal")
    };
    t
}

fn text(t: &str) -> TermRow {
    TermRow {
        runs: vec![TermRun {
            text: t.into(),
            ..TermRun::default()
        }],
    }
}

fn at(row: u16, col: u16) -> TermCursor {
    TermCursor {
        row,
        col,
        ..TermCursor::default()
    }
}

#[test]
fn paint_runs_every_case_or_changes_nothing() {
    let mut names: Vec<String> = std::fs::read_dir(dir())
        .unwrap()
        .map(|e| e.unwrap().file_name().to_string_lossy().into_owned())
        .filter(|n| n.starts_with("paint-"))
        .collect();
    names.sort();
    assert!(names.len() >= 10, "{names:?}");
    for name in names {
        let case = read(&name);
        let block: Block = serde_json::from_value(case["block"].clone()).unwrap();
        let op: Op = serde_json::from_value(case["op"].clone()).unwrap();
        assert_eq!(
            serde_json::to_value(&op).unwrap(),
            case["op"],
            "{name}: the op round-trips"
        );
        let start = screen(vec![block]);
        let mut got = start.clone();
        let res = apply(&mut got, &[op]);
        if case["want"].is_null() {
            assert!(matches!(res, Err(ApplyError::Shape(_))), "{name}: {res:?}");
            assert_eq!(got, start, "{name}: a paint that does not fit changes nothing");
            continue;
        }
        res.unwrap_or_else(|e| panic!("{name}: {e}"));
        let want: Block = serde_json::from_value(case["want"].clone()).unwrap();
        assert_eq!(got, screen(vec![want]), "{name}");
    }
}

#[test]
fn the_rules_give_every_case_its_answer() {
    for c in read("colour.json")["cases"].as_array().unwrap() {
        let col: TermColour = serde_json::from_value(c["in"].clone()).unwrap();
        assert_eq!(col.shade(), c["out"].as_str().unwrap(), "{c}");
    }
    for c in read("fit.json")["cases"].as_array().unwrap() {
        let n: Vec<f64> = serde_json::from_value(c["in"].clone()).unwrap();
        let got = Terminal::fit(n[0], n[1], n[2], n[3]);
        assert_eq!(serde_json::to_value(got).unwrap(), c["out"], "{c}");
    }
    for c in read("typed.json")["cases"].as_array().unwrap() {
        let p: Press = serde_json::from_value(c["press"].clone()).unwrap();
        assert_eq!(serde_json::to_value(TermEvent::typed(&p)).unwrap(), c["event"], "{c}");
    }
    for c in read("batch.json")["cases"].as_array().unwrap() {
        let events: Vec<TermEvent> = serde_json::from_value(c["in"].clone()).unwrap();
        assert_eq!(
            serde_json::to_value(TermEvent::batch(&events)).unwrap(),
            c["out"],
            "{c}"
        );
    }
    let copied = read("copied.json");
    let rows: Vec<TermRow> = serde_json::from_value(copied["rows"].clone()).unwrap();
    for c in copied["cases"].as_array().unwrap() {
        let (from, to): (TermAt, TermAt) = (
            serde_json::from_value(c["from"].clone()).unwrap(),
            serde_json::from_value(c["to"].clone()).unwrap(),
        );
        assert_eq!(Terminal::copied(&rows, from, to), c["out"].as_str().unwrap(), "{c}");
    }
}

#[test]
fn the_colour_table_is_256_shades_and_the_named_ones_are_tokens() {
    let all: Vec<String> = (0..=255).map(|i| TermColour::Index(i).shade()).collect();
    assert_eq!(all.len(), 256);
    assert!(all.iter().take(16).all(|s| s.starts_with("--")));
    assert!(all.iter().skip(16).all(|s| s.len() == 7 && s.starts_with('#')));
}

fn prompt(cmd: &str) -> TermRow {
    TermRow {
        runs: vec![
            TermRun {
                text: "~/blocks ".into(),
                fg: Some(TermColour::Index(4)),
                bold: Some(true),
                ..TermRun::default()
            },
            TermRun {
                text: format!("$ {cmd}"),
                ..TermRun::default()
            },
        ],
    }
}

fn scroll(t: &mut Terminal, row: TermRow) {
    let top = t.rows.remove(0);
    let h = t.history.get_or_insert_with(Vec::new);
    h.push(top);
    if h.len() > 60 {
        h.remove(0);
    }
    t.rows.push(row);
}

fn build(t: &mut Terminal, n: u16) {
    let line = TermRow {
        runs: vec![
            TermRun {
                text: format!("{:>12} ", if n.is_multiple_of(7) { "warning" } else { "Compiling" }),
                fg: Some(TermColour::Index(if n.is_multiple_of(7) { 3 } else { 2 })),
                bold: Some(true),
                ..TermRun::default()
            },
            TermRun {
                text: format!("crate-{n} v0.{n}.0"),
                ..TermRun::default()
            },
        ],
    };
    let next = usize::from(n - 21);
    if next < t.rows.len() {
        t.rows[next] = line;
    } else {
        scroll(t, line);
    }
    let row = u16::try_from(next.min(t.rows.len() - 1)).unwrap();
    t.cursor = at(row, 0);
}

fn top(t: &mut Terminal, n: u16) {
    if n == 122 {
        t.rows = Terminal::blank(&t.title, 100, 30).rows;
        t.rows[0] = TermRow {
            runs: vec![TermRun {
                text: format!("{:<100}", "  PID COMMAND      %CPU"),
                inverse: Some(true),
                ..TermRun::default()
            }],
        };
    }
    let tick = n - 122;
    t.rows[29] = text(&format!("up {}.{} s", tick / 20, tick % 20 * 5));
    let busy = usize::from(1 + tick % 8);
    t.rows[busy] = TermRow {
        runs: vec![TermRun {
            text: format!("{:>5} cargo        {:>4}.{}", 400 + tick, tick % 100, tick % 10),
            fg: Some(TermColour::Rgb([255, u8::try_from(tick % 256).unwrap(), 0])),
            ..TermRun::default()
        }],
    };
    t.cursor = TermCursor {
        hidden: Some(true),
        ..at(29, 0)
    };
}

fn session(t: &mut Terminal, n: u16) {
    let cmd = "cargo build --release";
    if n <= 21 {
        t.rows[0] = prompt(&cmd[..usize::from(n)]);
        t.cursor = at(0, 11 + n);
    } else if n <= 120 {
        build(t, n);
    } else if n == 121 {
        let mut grown = Terminal::blank(&t.title, 100, 30);
        grown.rows[..24].clone_from_slice(&t.rows);
        t.cols = grown.cols;
        t.rows = grown.rows;
        t.rows[24] = prompt("top");
        t.cursor = at(24, 15);
    } else {
        top(t, n);
    }
}

fn stream() -> Stream {
    let mut t = Terminal::blank("Shell", 80, 24).id("term").input("type");
    t.history = Some(vec![]);
    t.rows[0] = prompt("");
    t.cursor = at(0, 11);
    let start = screen(vec![Block::Terminal(Box::new(t.clone()))]);
    record("/terminal", start, 200, |n| {
        session(&mut t, n);
        screen(vec![Block::Terminal(Box::new(t.clone()))])
    })
}

fn played() -> Stream {
    stream::played(&dir().join("stream.json"))
}

#[test]
fn generated_stream_is_what_diff_writes() {
    generated(&dir().join("stream.json"), &stream());
}

#[test]
fn the_stream_applies_to_its_end_with_one_paint_a_frame_and_writes_each_kind_of_paint() {
    let s = played();
    assert_eq!(s.frames.len(), 200);
    let mut now = s.start.clone();
    let (mut sized, mut scrolled, mut dropped) = (0, 0, 0);
    for f in &s.frames {
        let ops = f.ops.as_deref().unwrap();
        let [Op::Paint(p)] = ops else { panic!("{ops:?}") };
        sized += usize::from(p.size.is_some());
        scrolled += usize::from(!p.scrolled.is_empty());
        dropped += usize::from(p.drop.is_some());
        apply(&mut now, ops).unwrap();
        assert!(term_in(&now).history.as_ref().unwrap().len() <= 60);
    }
    assert_eq!(now, s.end);
    assert_eq!(sized, 1);
    assert!(scrolled > 50 && dropped > 10, "{scrolled} {dropped}");
    let typed = serde_json::to_string(&s.frames[3]).unwrap();
    assert!(typed.len() < 400, "a key typed costs one row and the cursor: {typed}");
}

#[test]
fn old_turns_a_frames_paints_into_one_replace_of_the_terminal() {
    let s = played();
    let mut before = s.start.clone();
    for f in s.frames.iter().take(100) {
        apply(&mut before, f.ops.as_deref().unwrap()).unwrap();
    }
    let mut after = before.clone();
    let ops: Vec<Op> = s
        .frames
        .iter()
        .skip(100)
        .take(30)
        .flat_map(|f| f.ops.clone().unwrap())
        .collect();
    apply(&mut after, &ops).unwrap();
    let back = old(ops, &after);
    assert!(
        matches!(back.as_slice(), [Op::Replace { id, .. }] if id == "term"),
        "{back:?}"
    );
    apply(&mut before, &back).unwrap();
    assert_eq!(before, after);
}

#[test]
fn diff_paints_then_merges_a_page_put_in_front_and_the_fields_paint_does_not_carry() {
    let mut a = Terminal::blank("Shell", 4, 2).id("term");
    a.history = Some(vec![text("b")]);
    let mut b = a.clone();
    b.history = Some(vec![text("a"), text("b")]);
    b.earlier = Some(Page {
        action: "earlier".into(),
        cursor: "9".into(),
    });
    b.title = "Shell 2".into();
    b.cursor = at(1, 3);
    let (old_s, new_s) = (
        screen(vec![Block::Terminal(Box::new(a))]),
        screen(vec![Block::Terminal(Box::new(b))]),
    );
    let ops = diff(&old_s, &new_s);
    let [Op::Paint(p), Op::Merge { fields, .. }] = ops.as_slice() else {
        panic!("{ops:?}")
    };
    let mut keys: Vec<&str> = fields.keys().map(String::as_str).collect();
    keys.sort_unstable();
    assert_eq!(keys, ["earlier", "history", "title"]);
    assert_eq!((p.cursor.clone(), p.drop, p.scrolled.len()), (Some(at(1, 3)), None, 0));
    let mut got = old_s;
    apply(&mut got, &ops).unwrap();
    assert_eq!(got, new_s);
}

#[test]
fn unfit_names_each_terminal_that_cannot_be_sent() {
    let ok = Terminal::blank("Shell", 80, 24);
    assert_eq!(ok.unfit(), None);
    let why = |t: Terminal| t.unfit().unwrap();
    assert!(why(Terminal::blank("Shell", 0, 24)).contains("0 by 24"));
    assert!(why(Terminal::blank("Shell", 80, 501)).contains("80 by 501"));
    let mut off = ok.clone();
    off.cursor = at(24, 0);
    assert!(why(off).contains("off the 80 by 24 grid"));
    let mut long = ok.clone();
    long.history = Some(vec![TermRow::default(); Terminal::HISTORY + 1]);
    assert!(why(long).contains("2001 rows of history"));
    let mut link = ok.clone();
    link.rows[0].runs.push(TermRun {
        text: "x".into(),
        link: Some("javascript:alert(1)".into()),
        ..TermRun::default()
    });
    assert!(why(link.clone()).contains("javascript:alert(1)"));
    let built = Built::new(serde_json::to_value(screen(vec![Block::Terminal(Box::new(link))])).unwrap());
    assert!(built
        .check(&[])
        .iter()
        .any(|f| format!("{f:?}").contains("javascript:alert(1)")));
}

#[test]
fn an_older_client_reads_the_title_and_the_cursors_row_or_the_last_row_with_text() {
    let mut t = Terminal::blank("Shell", 20, 3);
    t.rows[0] = text("make");
    t.rows[1] = text("done   ");
    assert_eq!(t.fallback().title, "Shell");
    assert_eq!(t.fallback().subtitle.as_deref(), Some("make"));
    t.cursor = at(2, 0);
    assert_eq!(t.fallback().subtitle.as_deref(), Some("done"));
    assert_eq!(Terminal::blank("Shell", 20, 3).fallback().subtitle, None);
}
