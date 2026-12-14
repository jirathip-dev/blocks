use std::path::Path;

use serde_json::Value;

use crate::check::{Repo, CONFIG, OK};

const HARNESS: &str = r#"import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import { deflateSync } from "node:zlib";
const plan = JSON.parse(readFileSync(process.argv[3], "utf8"));
const box = JSON.parse(readFileSync("box.json", "utf8"));
const table = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc = (b) => {
  let c = 0xffffffff;
  for (const x of b) c = table[(c ^ x) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
const chunk = (t, body) => {
  const l = Buffer.alloc(4);
  l.writeUInt32BE(body.length);
  const tb = Buffer.concat([Buffer.from(t), body]);
  const c = Buffer.alloc(4);
  c.writeUInt32BE(crc(tb));
  return Buffer.concat([l, tb, c]);
};
for (const r of plan.runs) {
  const [w, h] = r.size.split("x").map(Number);
  const bg = r.scheme === "dark" ? 20 : 240;
  const raw = Buffer.alloc(h * (w * 3 + 1));
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const inside = x >= box.x && x < box.x + box.w && y >= box.y && y < box.y + box.h;
      raw.set(inside ? box.rgb : [bg, bg, bg], y * (w * 3 + 1) + 1 + x * 3);
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
  const dir = join(plan.out, r.name);
  mkdirSync(dir, { recursive: true });
  const png = [Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr), chunk("IDAT", deflateSync(raw)), chunk("IEND", Buffer.alloc(0))];
  writeFileSync(join(dir, `${basename(r.screen, ".json")}.png`), Buffer.concat(png));
}
writeFileSync("plan.seen", JSON.stringify(plan));
writeFileSync(join(plan.out, "seen.json"), "[]");
"#;

const BOX: &str = r#"{ "x": 10, "y": 10, "w": 100, "h": 100, "rgb": [200, 30, 30] }"#;

fn drawn(name: &str) -> Repo {
    let r = Repo::new(name);
    r.write(
        ".blocks/guard.json",
        &CONFIG.replace("\"theme\"", "\"harness\": [[\"node\", \"harness.mjs\"]], \"theme\""),
    );
    r.write("screens/a.json", OK);
    r.write("harness.mjs", HARNESS);
    r.write("box.json", BOX);
    r.write(".gitignore", "shots/\nplan.seen\nbaseline/\n");
    r.commit("draw");
    r
}

fn png_size(path: &Path) -> (u32, u32) {
    let b = std::fs::read(path).unwrap();
    let word = |i: usize| u32::from_be_bytes([b[i], b[i + 1], b[i + 2], b[i + 3]]);
    (word(16), word(20))
}

fn by_name(report: &Value) -> Vec<(String, Value)> {
    report["screens"]
        .as_array()
        .unwrap()
        .iter()
        .map(|s| (s["name"].as_str().unwrap().to_owned(), s.clone()))
        .collect()
}

const SHOTS: [&str; 4] = [
    "a-1440x900-light",
    "a-1440x900-dark",
    "a-390x844-light",
    "a-390x844-dark",
];

#[test]
fn visual_update_writes_deterministic_baselines_for_each_size_and_scheme() {
    let r = drawn("visual-update");
    let (code, report, err) = r.check_json(&["--visual", "baseline", "--visual-update"]);
    assert_eq!(code, 0, "{err}");
    assert_eq!(report["pass"], true);
    let plan: Value = serde_json::from_str(&std::fs::read_to_string(r.0.join("plan.seen")).unwrap()).unwrap();
    let runs: Vec<(String, String, String)> = plan["runs"]
        .as_array()
        .unwrap()
        .iter()
        .map(|run| {
            (
                run["name"].as_str().unwrap().to_owned(),
                run["size"].as_str().unwrap().to_owned(),
                run["scheme"].as_str().unwrap().to_owned(),
            )
        })
        .collect();
    assert_eq!(runs.len(), 4);
    for (name, size, scheme) in &runs {
        assert_eq!(name, &format!("a-{size}-{scheme}"));
    }
    let first: Vec<Vec<u8>> = SHOTS
        .iter()
        .map(|s| std::fs::read(r.0.join(format!("baseline/{s}.png"))).unwrap())
        .collect();
    assert_eq!(png_size(&r.0.join("baseline/a-390x844-dark.png")), (390, 844));
    assert_eq!(png_size(&r.0.join("baseline/a-1440x900-light.png")), (1440, 900));
    assert_ne!(first[0], first[1], "light and dark differ");
    assert_eq!(r.run(&["--visual", "baseline", "--visual-update"]).0, 0);
    for (s, before) in SHOTS.iter().zip(&first) {
        assert_eq!(
            &std::fs::read(r.0.join(format!("baseline/{s}.png"))).unwrap(),
            before,
            "{s}"
        );
    }
}

#[test]
fn visual_passes_identical_renders_and_tolerates_antialias_slack() {
    let r = drawn("visual-pass");
    assert_eq!(r.run(&["--visual", "baseline", "--visual-update"]).0, 0);
    let (code, report, err) = r.check_json(&["--visual", "baseline"]);
    assert_eq!(code, 0, "{err}");
    assert_eq!(report["checked"], 4);
    for (name, s) in by_name(&report) {
        assert_eq!(s["pass"], true, "{name}");
        assert_eq!(s["diff_pct"], 0.0, "{name}");
        assert_eq!(s["diff"], Value::Null, "{name}");
    }
    r.write("box.json", &BOX.replace("[200, 30, 30]", "[210, 38, 24]"));
    let (code, report, _) = r.check_json(&["--visual", "baseline"]);
    assert_eq!(code, 0, "{report}");
    assert!(by_name(&report).iter().all(|(_, s)| s["diff_pct"] == 0.0), "{report}");
}

#[test]
fn visual_fails_a_moved_box_with_its_exact_diff_and_a_side_by_side_png() {
    let r = drawn("visual-fail");
    assert_eq!(r.run(&["--visual", "baseline", "--visual-update"]).0, 0);
    r.write("box.json", &BOX.replace("\"y\": 10", "\"y\": 200"));
    let (code, report, err) = r.check_json(&["--visual", "baseline"]);
    assert_eq!(code, 1, "{err}");
    assert_eq!(report["pass"], false);
    assert_eq!(report["failed"], 4);
    for (name, s) in by_name(&report) {
        let want = if name.contains("1440x900") { 1.5432 } else { 6.0761 };
        assert_eq!(s["diff_pct"], want, "{name}");
        assert_eq!(s["pass"], false, "{name}");
        let diff = s["diff"].as_str().unwrap();
        assert_eq!(diff, format!("shots/visual/{name}.diff.png"));
        let (w, h) = png_size(&r.0.join(diff));
        let (bw, bh) = png_size(&r.0.join(format!("baseline/{name}.png")));
        assert_eq!((w, h), (bw * 3, bh), "{name}");
    }
    let (code, text, _) = r.run(&["--visual", "baseline"]);
    assert_eq!(code, 1);
    assert!(
        text.contains("FAIL  a-390x844-dark  6.0761%  diff: shots/visual/a-390x844-dark.diff.png"),
        "{text}"
    );
    assert!(text.contains("4 screens: 4 failed. FAIL"), "{text}");
    let (code, report, _) = r.check_json(&["--visual", "baseline", "--visual-threshold", "7"]);
    assert_eq!(code, 0, "{report}");
}

#[test]
fn visual_reports_a_missing_baseline_and_shot_narrows_the_screens() {
    let r = drawn("visual-missing");
    assert_eq!(r.run(&["--visual", "baseline", "--visual-update"]).0, 0);
    r.write("screens/b.json", &OK.replace("\"id\": \"", "\"id\": \"b"));
    let (code, report, err) = r.check_json(&["--visual", "baseline"]);
    assert_eq!(code, 1, "{err}");
    assert_eq!(report["checked"], 8);
    assert_eq!(report["failed"], 4);
    for (name, s) in by_name(&report) {
        let new = name.starts_with("b-");
        assert_eq!(s["missing"], new, "{name}");
        assert_eq!(s["pass"], !new, "{name}");
    }
    let (code, text, _) = r.run(&["--visual", "baseline"]);
    assert_eq!(code, 1);
    assert!(
        text.contains("FAIL  b-1440x900-light  missing baseline baseline/b-1440x900-light.png"),
        "{text}"
    );
    let (code, report, _) = r.check_json(&["--visual", "baseline", "--shot", "a"]);
    assert_eq!(code, 0, "{report}");
    assert_eq!(report["checked"], 4);
}

#[test]
fn visual_flag_validation_exits_2() {
    let r = drawn("visual-flags");
    for args in [
        &["--visual-update"][..],
        &["--visual-threshold", "1"],
        &["--visual", "baseline", "--visual-threshold", "101"],
        &["--visual", "baseline", "--visual-threshold", "x"],
        &["--visual", "baseline", "--format", "sarif"],
        &["--visual", "baseline", "--stress"],
        &["--visual", "baseline", "--hook"],
        &["--visual", "baseline", "--shot", "nope"],
        &["--visual", "baseline", "--app", "ftp://x"],
    ] {
        let (code, _, err) = r.run(args);
        assert_eq!(code, 2, "{args:?}: {err}");
    }
}

#[test]
#[ignore = "requires Playwright WebKit; run sh scripts/web-install.sh then cargo-nextest nextest run -p blocks-cli --run-ignored all"]
fn visual_app_captures_live_routes_and_fails_a_restyled_shell_in_webkit() {
    let srv = crate::app::start_server();
    let root = crate::app::repo_root();
    let dir = Path::new(env!("CARGO_TARGET_TMPDIR")).join("visual-app-baseline");
    drop(std::fs::remove_dir_all(&dir));
    let base = dir.to_string_lossy().into_owned();
    let healthy = format!("{}/healthy", srv.base_url);
    let restyled = format!("{}/restyled", srv.base_url);
    let run = |url: &str, extra: &[&str]| {
        let mut args = vec!["check", "--visual", &base, "--app", url, "--json"];
        args.extend(extra);
        let (code, stdout, stderr) = crate::app::blocks_cmd(&root, &args);
        (
            code,
            serde_json::from_str::<Value>(&stdout).unwrap_or(Value::Null),
            stderr,
        )
    };

    let (code, report, err) = run(&healthy, &[]);
    assert_eq!(code, 1, "{err}");
    assert!(by_name(&report).iter().all(|(_, s)| s["missing"] == true), "{report}");

    let (code, report, err) = run(&healthy, &["--visual-update"]);
    assert_eq!(code, 0, "{err}");
    let names: Vec<String> = by_name(&report).into_iter().map(|(n, _)| n).collect();
    for want in ["index", "inbox", "chat"] {
        for vp in ["1440x900", "390x844"] {
            for mode in ["light", "dark"] {
                let name = format!("{want}-{vp}-{mode}");
                assert!(names.contains(&name), "{name} in {names:?}");
                assert!(dir.join(format!("{name}.png")).exists(), "{name}");
            }
        }
    }

    let (code, report, err) = run(&healthy, &[]);
    assert_eq!(code, 0, "{err}\n{report}");
    assert_eq!(report["failed"], 0);

    let (code, report, err) = run(&restyled, &[]);
    assert_eq!(code, 1, "{err}");
    assert_eq!(report["failed"], report["checked"], "{report}");
    for (name, s) in by_name(&report) {
        assert!(s["diff_pct"].as_f64().unwrap() > 0.5, "{name}");
        assert!(root.join(s["diff"].as_str().unwrap()).exists(), "{name}");
    }
}
