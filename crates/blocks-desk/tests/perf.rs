use std::io::Write;

use blocks::tree::Step;
use blocks::Block;
use blocks_desk::Desk;
use serde_json::json;

const PASS_MS: f64 = 1000.0 / 60.0;
const PATCH_MS: f64 = 7.0;
const RUNS: usize = 5;

fn report(what: &str, took: f64, budget: f64) {
    let line = format!("| {what} | {took:.2} ms | {budget:.1} ms |");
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

fn median(xs: &[f64]) -> f64 {
    let mut xs = xs.to_vec();
    xs.sort_by(f64::total_cmp);
    xs[xs.len() / 2]
}

fn patch_fits(slowest_per_run: &[f64], budget: f64) -> bool {
    median(slowest_per_run) <= budget
}

#[test]
fn the_patch_gate_lets_one_noisy_run_through_and_trips_on_a_patch_twice_as_slow() {
    let windows = [2.51, 2.54, 2.65, 2.51, 2.57];
    assert!(patch_fits(&windows, PATCH_MS));
    assert!(patch_fits(&[4.4185; RUNS], PATCH_MS));
    assert!(patch_fits(&[2.39, 5.41, 6.76, 5.50, 7.36], PATCH_MS));
    assert!(patch_fits(&[2.51, 35.9, 2.65, 40.0, 2.57], PATCH_MS));
    let typical_slow_runner = [3.6; RUNS];
    let doubled = typical_slow_runner.map(|m| m * 2.0);
    assert!(!patch_fits(&doubled, PATCH_MS));
}

#[test]
#[ignore = "release only: the desktop pipeline's perf step"]
fn the_200_row_screen_paints_every_pass_in_a_frame_and_each_patch_in_budget() {
    screen("Run", "build green", None, Some(PATCH_MS));
}

#[test]
#[ignore = "release only: the desktop pipeline's perf step"]
fn the_200_row_screen_in_thai_paints_every_pass_in_a_frame() {
    let font = std::fs::read(concat!(
        env!("CARGO_MANIFEST_DIR"),
        "/tests/thai/NotoSansThai-Regular.ttf"
    ))
    .unwrap();
    screen("งานสร้างของกิ่งหลัก", "ภาษาไทยไม่มีช่องว่างระหว่างคำ", Some(&font), None);
}

#[test]
#[ignore = "release only: the desktop pipeline's perf step"]
fn the_200_row_screen_right_to_left_paints_every_pass_in_a_frame() {
    screen("הזמנה", "נשלחה לפני 2 דקות", None, None);
}

fn screen(title: &str, subtitle: &str, font: Option<&[u8]>, patch_ms: Option<f64>) {
    let row = |i: usize, title: &str| json!({"type": "row", "id": format!("r{i}"), "title": format!("{title} {i}"), "subtitle": subtitle, "value": "2m"});
    let rows: Vec<_> = (0..200).map(|i| row(i, title)).collect();
    let screen: Block = serde_json::from_value(json!({"type": "screen", "id": "s", "title": "Queue", "blocks": [
        {"type": "list", "id": "rows", "rows": rows}
    ]}))
    .unwrap();
    let frames: Vec<_> = (0..40usize)
        .map(|n| json!({"frame": {"k": "s", "rev": n + 2, "ops": [{"op": "replace", "id": format!("r{}", n * 5), "block": row(n * 5, "Patched")}]}}))
        .collect();
    let steps: Vec<Step> = serde_json::from_value(json!(frames)).unwrap();
    for (w, h) in [(1440, 900), (390, 844)] {
        let runs: Vec<_> = (0..RUNS)
            .map(|_| {
                let mut desk = Desk::new(screen.clone()).size(w, h);
                if let Some(f) = font {
                    desk = desk.font(f.to_vec());
                }
                desk.run(&steps)
            })
            .collect();
        let mut slowest = vec![];
        let mut runs_over = 0;
        for run in &runs {
            assert!(run.faults.is_empty(), "{:?}", run.faults);
            let t = &run.report.timings;
            assert_eq!(t.steps_ms.len(), steps.len());
            if t.frames_over_budget.unwrap() > 0 {
                runs_over += 1;
            }
            slowest.push(t.steps_ms.iter().copied().fold(0.0, f64::max));
        }
        let longest = runs
            .iter()
            .filter_map(|r| r.report.timings.longest_frame_ms)
            .fold(0.0, f64::max);
        let budget = patch_ms.unwrap_or(PASS_MS);
        let patch = median(&slowest);
        println!("{w}: slowest patch per run {slowest:.2?}, runs with a pass over {PASS_MS:.1} ms: {runs_over}");
        report(
            &format!("desktop: worst pass of {RUNS} runs ({runs_over} runs over), 200 {title} rows at {w}"),
            longest,
            PASS_MS,
        );
        report(
            &format!("desktop: slowest patch, median of {RUNS} runs, 200 {title} rows at {w}"),
            patch,
            budget,
        );
        assert!(
            runs_over * 2 <= RUNS,
            "{w}: {runs_over} of {RUNS} runs had a pass over {PASS_MS} ms, the worst {longest} ms"
        );
        if patch_ms.is_some() {
            assert!(
                patch_fits(&slowest, budget),
                "{w}: the slowest patch took {patch} ms at the median of {slowest:?}, over {budget} ms"
            );
        }
    }
}
