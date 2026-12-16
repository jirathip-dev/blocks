use std::io::Write;
use std::process::Command;
use std::thread;

use blocks_core::tree::Step;
use blocks_core::Block;
use blocks_desk::{Desk, Run};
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

struct Host {
    load: f64,
    cpus: u32,
}

impl Host {
    fn parse(loadavg: &str, cpus: u32) -> Option<Self> {
        let load = loadavg.split_whitespace().find_map(|w| w.parse().ok())?;
        Some(Self { load, cpus })
    }

    fn now() -> Option<Self> {
        let cpus = thread::available_parallelism().map_or(1, |n| u32::try_from(n.get()).unwrap_or(u32::MAX));
        let text = std::fs::read_to_string("/proc/loadavg")
            .or_else(|_| {
                Command::new("/usr/sbin/sysctl")
                    .args(["-n", "vm.loadavg"])
                    .output()
                    .map(|o| String::from_utf8_lossy(&o.stdout).into_owned())
            })
            .ok()?;
        Self::parse(&text, cpus)
    }

    fn quiet(&self) -> bool {
        self.load * 2.0 <= f64::from(self.cpus)
    }
}

fn passes_fit(runs_over: usize, host: &Host) -> bool {
    !host.quiet() || runs_over * 2 <= RUNS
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
fn a_busy_host_is_not_judged_and_a_quiet_one_still_trips_on_slow_passes() {
    let busy = Host { load: 8.2, cpus: 10 };
    let quiet = Host { load: 1.3, cpus: 10 };
    assert!(!busy.quiet());
    assert!(quiet.quiet());
    assert!(passes_fit(RUNS, &busy));
    assert!(!passes_fit(RUNS, &quiet));
    assert!(!passes_fit(3, &quiet));
    assert!(passes_fit(2, &quiet));
    assert!(Host::parse("{ 2.41 2.10 1.98 }", 10).is_some_and(|h| (h.load - 2.41).abs() < 1e-9));
    assert!(Host::parse("0.52 0.58 0.59 1/389 12345", 4).is_some_and(|h| (h.load - 0.52).abs() < 1e-9));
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

fn measured(screen: &Block, steps: &[Step], (w, h): (u16, u16), font: Option<&[u8]>) -> (Vec<Run>, Host) {
    let read = || Host::now().unwrap_or(Host { load: 0.0, cpus: 1 });
    let before = read();
    let runs = (0..RUNS)
        .map(|_| {
            let mut desk = Desk::new(screen.clone()).size(w, h);
            if let Some(f) = font {
                desk = desk.font(f.to_vec());
            }
            desk.run(steps)
        })
        .collect();
    let after = read();
    (runs, if before.quiet() { after } else { before })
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
        let (runs, host) = measured(&screen, &steps, (w, h), font);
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
        let busy = if host.quiet() {
            String::new()
        } else {
            format!(", not judged: host busy, load {:.1} on {} cpus", host.load, host.cpus)
        };
        println!("{w}: slowest patch per run {slowest:.2?}, runs with a pass over {PASS_MS:.1} ms: {runs_over}");
        report(
            &format!("desktop: worst pass of {RUNS} runs ({runs_over} runs over), 200 {title} rows at {w}{busy}"),
            longest,
            PASS_MS,
        );
        report(
            &format!("desktop: slowest patch, median of {RUNS} runs, 200 {title} rows at {w}"),
            patch,
            budget,
        );
        assert!(
            passes_fit(runs_over, &host),
            "{w}: {runs_over} of {RUNS} runs had a pass over {PASS_MS} ms, the worst {longest} ms"
        );
        if patch_ms.is_some() && host.quiet() {
            assert!(
                patch_fits(&slowest, budget),
                "{w}: the slowest patch took {patch} ms at the median of {slowest:?}, over {budget} ms"
            );
        }
    }
}
