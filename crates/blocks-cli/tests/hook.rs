use std::io::Write as _;
use std::path::{Path, PathBuf};
use std::process::{Command, Output, Stdio};

use crate::check::{CONFIG, OK};

const BAD_NESTED: &str = include_str!("../../../fixtures/guard/bad/card/nested.json");
const BAD_CSS: &str = include_str!("../../../fixtures/guard/bad/css/anti-slop.css");
const FIXED_CSS: &str = include_str!("../../../fixtures/guard/fixed/css/anti-slop.css");

struct Work(PathBuf);

impl Work {
    fn new(name: &str) -> Work {
        let dir = Path::new(env!("CARGO_TARGET_TMPDIR")).join(format!("hook-{name}"));
        if dir.exists() {
            std::fs::remove_dir_all(&dir).unwrap();
        }
        std::fs::create_dir_all(&dir).unwrap();
        Work(dir)
    }

    fn write(&self, rel: &str, text: &str) -> PathBuf {
        let p = self.0.join(rel);
        std::fs::create_dir_all(p.parent().unwrap()).unwrap();
        std::fs::write(&p, text).unwrap();
        p
    }

    fn hook_args(&self, args: &[&str]) -> Output {
        Command::new(env!("CARGO_BIN_EXE_blocks"))
            .args(["check", "--hook"])
            .args(args)
            .current_dir(&self.0)
            .output()
            .unwrap()
    }

    fn hook_stdin(&self, payload: &str) -> Output {
        let mut child = Command::new(env!("CARGO_BIN_EXE_blocks"))
            .args(["check", "--hook"])
            .current_dir(&self.0)
            .stdin(Stdio::piped())
            .stdout(Stdio::piped())
            .stderr(Stdio::piped())
            .spawn()
            .unwrap();
        child.stdin.as_mut().unwrap().write_all(payload.as_bytes()).unwrap();
        child.wait_with_output().unwrap()
    }
}

fn post_tool_use(tool: &str, path: &Path) -> String {
    serde_json::json!({
        "hook_event_name": "PostToolUse",
        "tool_name": tool,
        "tool_input": { "file_path": path.to_string_lossy() }
    })
    .to_string()
}

#[test]
fn hook_direct_path_is_silent_on_clean_and_prints_nudge_with_doc_pointer_on_violation() {
    let w = Work::new("direct");
    w.write(".blocks/guard.json", CONFIG);
    w.write("screens/clean.json", OK);
    w.write("screens/nested.json", BAD_NESTED);
    w.write("styles/bad.css", BAD_CSS);
    w.write("styles/clean.css", FIXED_CSS);

    let ok = w.hook_args(&["screens/clean.json"]);
    assert_eq!(ok.status.code(), Some(0));
    assert!(ok.stdout.is_empty(), "{}", String::from_utf8_lossy(&ok.stdout));
    assert!(ok.stderr.is_empty(), "{}", String::from_utf8_lossy(&ok.stderr));

    let bad = w.hook_args(&["screens/nested.json"]);
    assert_eq!(bad.status.code(), Some(1));
    let out = String::from_utf8(bad.stdout).unwrap();
    assert!(out.contains("screens/nested.json:1"), "{out}");
    assert!(out.contains("[card/nested]"), "{out}");
    assert!(out.contains("skill/blocks/rules/anti-patterns.md"), "{out}");

    let css_bad = w.hook_args(&["styles/bad.css"]);
    assert_eq!(css_bad.status.code(), Some(1));
    let css_out = String::from_utf8(css_bad.stdout).unwrap();
    assert!(css_out.contains("styles/bad.css:3"), "{css_out}");
    assert!(css_out.contains("[css/anti-slop]"), "{css_out}");
    assert!(css_out.contains("skill/blocks/rules/anti-patterns.md"), "{css_out}");

    let css_ok = w.hook_args(&["styles/clean.css"]);
    assert_eq!(css_ok.status.code(), Some(0));
    assert_eq!(String::from_utf8_lossy(&css_ok.stdout), "");
}

#[test]
fn hook_accepts_post_tool_use_json_stdin_across_supported_extensions() {
    let w = Work::new("stdin");
    w.write(".blocks/guard.json", CONFIG);
    let bad_json = w.write(
        "screens/slop.json",
        include_str!("../../../fixtures/guard/bad/copy/ai-slop.json"),
    );
    let bad_html = w.write(
        "web/page.html",
        "<!doctype html>\n<style>\n.app-sheet{backdrop-filter:blur(12px)}\n</style>\n",
    );
    let rust_file = w.write("src/main.rs", "fn main() {}\n");
    let script_file = w.write("src/app.ts", "export const ok = true;\n");
    let view_file = w.write("src/view.tsx", "export const View = () => null;\n");
    let swift_file = w.write("Sources/App.swift", "struct App {}\n");

    let res = w.hook_stdin(&post_tool_use("Edit", &bad_json));
    assert_eq!(res.status.code(), Some(1));
    let out = String::from_utf8(res.stdout).unwrap();
    assert!(out.contains("[copy/ai-slop]"), "{out}");
    assert!(out.contains("skill/blocks/rules/anti-patterns.md"), "{out}");

    let res = w.hook_stdin(&post_tool_use("Write", &bad_html));
    assert_eq!(res.status.code(), Some(1));
    let out = String::from_utf8(res.stdout).unwrap();
    assert!(out.contains(":3 [css/anti-slop]"), "{out}");
    assert!(out.contains("skill/blocks/rules/anti-patterns.md"), "{out}");

    for path in [&rust_file, &script_file, &view_file, &swift_file] {
        let res = w.hook_stdin(&post_tool_use("Edit", path));
        assert_eq!(res.status.code(), Some(0), "{}", path.display());
        assert_eq!(String::from_utf8_lossy(&res.stdout), "");
        assert_eq!(String::from_utf8_lossy(&res.stderr), "");
    }
}

#[test]
fn hook_honors_existing_baseline_waivers_and_rejects_render_flag() {
    let w = Work::new("baseline");
    w.write(".blocks/guard.json", CONFIG);
    w.write("screens/nested.json", BAD_NESTED);
    w.write(
        ".blocks/baseline/nested.json",
        r#"{ "guard": 18, "known": [{ "rule": "card/nested", "at": "screen#s/card#run/card#step", "reason": "legacy nested step" }] }"#,
    );

    let waived = w.hook_args(&["screens/nested.json"]);
    assert_eq!(
        waived.status.code(),
        Some(0),
        "{}",
        String::from_utf8_lossy(&waived.stdout)
    );
    assert_eq!(String::from_utf8_lossy(&waived.stdout), "");

    let bad_flag = w.hook_args(&["--render", "screens/nested.json"]);
    assert_eq!(bad_flag.status.code(), Some(2));
}
