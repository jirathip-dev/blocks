use std::path::{Path, PathBuf};
use std::process::Command;

use serde_json::Value;

pub(crate) const OK: &str = include_str!("../../../fixtures/guard/ok/ok-queue.json");
pub(crate) const BAD: &str = include_str!("../../../fixtures/guard/bad/lint/title-long.json");
const FIXED: &str = include_str!("../../../fixtures/guard/fixed/lint/title-long.json");
pub(crate) const CONFIG: &str = r#"{ "screens": ["screens"], "theme": "default", "handlers": ["*"] }"#;

pub(crate) struct Repo(pub(crate) PathBuf);

impl Repo {
    pub(crate) fn new(name: &str) -> Repo {
        let dir = Path::new(env!("CARGO_TARGET_TMPDIR")).join(name);
        if dir.exists() {
            std::fs::remove_dir_all(&dir).unwrap();
        }
        std::fs::create_dir_all(&dir).unwrap();
        let repo = Repo(dir);
        repo.git(&["init", "-q", "-b", "main"]);
        repo.git(&["config", "user.email", "t@example.com"]);
        repo.git(&["config", "user.name", "t"]);
        repo
    }

    pub(crate) fn git(&self, args: &[&str]) {
        let st = Command::new("git").args(args).current_dir(&self.0).status().unwrap();
        assert!(st.success(), "git {args:?}");
    }

    pub(crate) fn write(&self, path: &str, text: &str) {
        let p = self.0.join(path);
        std::fs::create_dir_all(p.parent().unwrap()).unwrap();
        std::fs::write(p, text).unwrap();
    }

    pub(crate) fn commit(&self, msg: &str) {
        self.git(&["add", "-A"]);
        self.git(&["commit", "-q", "-m", msg]);
    }

    pub(crate) fn branch(&self) {
        self.git(&["checkout", "-q", "-b", "pr"]);
    }

    pub(crate) fn run(&self, args: &[&str]) -> (i32, String, String) {
        let out = Command::new(env!("CARGO_BIN_EXE_blocks"))
            .arg("check")
            .args(args)
            .current_dir(&self.0)
            .output()
            .unwrap();
        (
            out.status.code().unwrap(),
            String::from_utf8_lossy(&out.stdout).into_owned(),
            String::from_utf8_lossy(&out.stderr).into_owned(),
        )
    }

    pub(crate) fn check_json(&self, args: &[&str]) -> (i32, Value, String) {
        let mut all = args.to_vec();
        all.push("--json");
        let (code, stdout, stderr) = self.run(&all);
        let json = serde_json::from_str(&stdout).unwrap_or(Value::Null);
        (code, json, stderr)
    }

    fn check(&self, args: &[&str]) -> (i32, Value) {
        let mut all = args.to_vec();
        all.extend(["--format", "json"]);
        let (code, stdout, _) = self.run(&all);
        let json = serde_json::from_str(&stdout).unwrap_or(Value::Null);
        (code, json)
    }

    fn base(&self) -> (i32, Value) {
        self.check(&["--base", "main"])
    }
}

fn new_rules(o: &Value) -> Vec<String> {
    o["new"]
        .as_array()
        .unwrap()
        .iter()
        .map(|f| format!("{} {}", f["rule"].as_str().unwrap(), f["file"].as_str().unwrap()))
        .collect()
}

fn adopted(name: &str) -> Repo {
    let r = Repo::new(name);
    r.write(".blocks/guard.json", CONFIG);
    r.write("screens/a.json", OK);
    r.write("screens/b.json", BAD);
    r.write("screens/list.json", "[]");
    r.commit("base");
    r
}

#[test]
fn a_new_error_fails_in_a_changed_fixture_and_not_in_an_unchanged_one() {
    let r = adopted("changed");
    r.branch();
    r.write("notes.md", "x");
    let (code, o) = r.base();
    assert_eq!((code, o["checked"].as_array().unwrap().len()), (0, 0), "{o}");
    r.write("screens/a.json", BAD);
    r.commit("a turns bad");
    let (code, o) = r.base();
    assert_eq!(code, 1, "{o}");
    assert_eq!(new_rules(&o), ["lint/title-long screens/a.json"]);
    assert_eq!(o["checked"], serde_json::json!(["screens/a.json"]));
    assert_eq!(o["skipped"], serde_json::json!(["screens/list.json: not a screen"]));
}

#[test]
fn a_grown_baseline_fails_and_an_adopting_one_does_not() {
    let r = Repo::new("grew");
    r.write("screens/b.json", BAD);
    r.commit("before the guard");
    r.branch();
    r.write(".blocks/guard.json", CONFIG);
    assert_eq!(r.check(&["--tighten"]).0, 0);
    assert!(r.0.join(".blocks/baseline/b.json").exists());
    r.commit("adopt");
    assert_eq!(r.base().0, 0, "a base with no guard.json is adopting");
    r.git(&["checkout", "-q", "main"]);
    r.git(&["merge", "-q", "pr"]);
    r.git(&["checkout", "-q", "-b", "pr2"]);
    r.write("screens/c.json", BAD);
    assert_eq!(r.check(&["--tighten"]).0, 0);
    r.commit("c is new, and baselined");
    let (code, o) = r.base();
    assert_eq!(code, 1, "{o}");
    assert_eq!(new_rules(&o), ["guard/baseline-grew screens/c.json"]);
}

#[test]
fn a_stale_baseline_entry_fails_until_tighten_drops_it() {
    let r = adopted("stale");
    assert_eq!(r.check(&["--tighten"]).0, 0);
    r.commit("baseline");
    r.branch();
    r.write("screens/b.json", FIXED);
    let (code, o) = r.base();
    assert_eq!(code, 1, "{o}");
    assert_eq!(new_rules(&o), ["guard/baseline-stale screens/b.json"]);
    assert_eq!(r.check(&["--tighten"]).0, 0);
    assert!(!r.0.join(".blocks/baseline/b.json").exists());
    assert_eq!(r.base().0, 0);
}

#[test]
fn an_unused_ignore_fails_and_a_used_one_passes() {
    let r = adopted("ignore");
    r.branch();
    let ignore =
        |rule: &str| format!(r#"[{{ "rule": "{rule}", "at": "screen#s", "reason": "a long title, on purpose" }}]"#);
    r.write(".blocks/ignore/a.json", &ignore("lint/title-long"));
    let (code, o) = r.base();
    assert_eq!(code, 1, "{o}");
    assert_eq!(new_rules(&o), ["guard/unused-ignore screens/a.json"]);
    r.write(".blocks/ignore/b.json", &ignore("lint/title-long"));
    std::fs::remove_file(r.0.join(".blocks/ignore/a.json")).unwrap();
    let (code, o) = r.base();
    assert_eq!(code, 0, "{o}");
    assert_eq!(o["ignored"][0]["reason"], "a long title, on purpose");
}

#[test]
fn an_ignore_with_no_reason_is_a_broken_setup() {
    let r = adopted("reason");
    r.write(
        ".blocks/ignore/b.json",
        r#"[{ "rule": "lint/title-long", "at": "screen#s", "reason": " " }]"#,
    );
    let out = Command::new(env!("CARGO_BIN_EXE_blocks"))
        .args(["check"])
        .current_dir(&r.0)
        .output()
        .unwrap();
    assert_eq!(out.status.code(), Some(2));
    assert!(String::from_utf8_lossy(&out.stderr).contains("an ignore needs a reason"));
    assert_eq!(r.check(&["--format", "yaml"]).0, 2);
    assert_eq!(r.check(&["--render"]).0, 2);
}

#[test]
fn the_text_report_names_the_rule_the_block_and_the_fix() {
    let r = adopted("text");
    let out = Command::new(env!("CARGO_BIN_EXE_blocks"))
        .args(["check"])
        .current_dir(&r.0)
        .output()
        .unwrap();
    assert_eq!(out.status.code(), Some(1));
    let text = String::from_utf8(out.stdout).unwrap();
    assert!(text.starts_with("screens/b.json\n  error  lint/title-long"), "{text}");
    assert!(text.contains("fix: Shorten it to 60 characters or fewer"), "{text}");
    assert!(
        text.ends_with("2 screens checked: 1 new errors, 0 known, 0 ignored, 0 warnings. FAIL\n"),
        "{text}"
    );
}

fn valid(schema: &Value, root: &Value, v: &Value, at: &str) -> Result<(), String> {
    let s = match schema.get("$ref").and_then(Value::as_str) {
        Some(r) => &root["definitions"][r.strip_prefix("#/definitions/").unwrap()],
        None => schema,
    };
    let fail = |why: &str| Err(format!("{at}: {why}"));
    if let Some(t) = s.get("type").and_then(Value::as_str) {
        let ok = match t {
            "object" => v.is_object(),
            "array" => v.is_array(),
            "string" => v.is_string(),
            "integer" => v.is_u64() || v.is_i64(),
            "number" => v.is_number(),
            "boolean" => v.is_boolean(),
            _ => false,
        };
        if !ok {
            return fail(&format!("not {t}"));
        }
    }
    if let Some(e) = s.get("enum").and_then(Value::as_array) {
        if !e.contains(v) {
            return fail(&format!("{v} not in {e:?}"));
        }
    }
    if let Some(min) = s.get("minimum").and_then(Value::as_i64) {
        if v.as_i64().unwrap() < min {
            return fail("under the minimum");
        }
    }
    if s.get("pattern").is_some() {
        return fail("a pattern this validator does not check");
    }
    if let Some(f) = s.get("format").and_then(Value::as_str) {
        if f == "uri" && !v.as_str().unwrap().starts_with("https://") {
            return fail("not a uri");
        }
    }
    if let Some(any) = s.get("anyOf").or(s.get("oneOf")).and_then(Value::as_array) {
        if !any.iter().any(|a| valid(a, root, v, at).is_ok()) {
            return fail("no anyOf branch");
        }
    }
    if let Some(a) = v.as_array() {
        if let Some(min) = s.get("minItems").and_then(Value::as_u64) {
            if u64::try_from(a.len()).unwrap() < min {
                return fail("too few items");
            }
        }
        if s.get("uniqueItems") == Some(&Value::Bool(true)) {
            for (i, x) in a.iter().enumerate() {
                if a[..i].contains(x) {
                    return fail("items not unique");
                }
            }
        }
        if let Some(items) = s.get("items") {
            for (i, x) in a.iter().enumerate() {
                valid(items, root, x, &format!("{at}/{i}"))?;
            }
        }
    }
    if let Some(o) = v.as_object() {
        for req in s.get("required").and_then(Value::as_array).into_iter().flatten() {
            if !o.contains_key(req.as_str().unwrap()) {
                return fail(&format!("no {req}"));
            }
        }
        let props = s.get("properties").and_then(Value::as_object);
        for (k, x) in o {
            match props.and_then(|p| p.get(k)) {
                Some(p) => valid(p, root, x, &format!("{at}/{k}"))?,
                None => match s.get("additionalProperties") {
                    Some(Value::Bool(false)) => return fail(&format!("{k} is not allowed")),
                    Some(extra @ Value::Object(_)) => valid(extra, root, x, &format!("{at}/{k}"))?,
                    _ => {}
                },
            }
        }
    }
    Ok(())
}

#[test]
fn the_sarif_validates_against_the_2_1_0_schema() {
    let r = adopted("sarif");
    assert_eq!(r.check(&["--tighten"]).0, 0);
    r.write("screens/c.json", BAD);
    r.write(
        ".blocks/ignore/c.json",
        r#"[{ "rule": "lint/title-long", "at": "screen#s", "reason": "on purpose" }]"#,
    );
    r.write("screens/d.json", BAD);
    let st = Command::new(env!("CARGO_BIN_EXE_blocks"))
        .args(["check", "--format", "sarif", "--out", "guard.sarif"])
        .current_dir(&r.0)
        .status()
        .unwrap();
    assert_eq!(st.code(), Some(1));
    let log: Value = serde_json::from_str(&std::fs::read_to_string(r.0.join("guard.sarif")).unwrap()).unwrap();
    let schema: Value = serde_json::from_str(include_str!("../../../fixtures/guard/sarif-2.1.0.schema.json")).unwrap();
    valid(&schema, &schema, &log, "").unwrap();
    let results = log["runs"][0]["results"].as_array().unwrap();
    let states: Vec<(&str, &str)> = results
        .iter()
        .map(|x| {
            let uri = x["locations"][0]["physicalLocation"]["artifactLocation"]["uri"]
                .as_str()
                .unwrap();
            (uri, x["baselineState"].as_str().unwrap_or("suppressed"))
        })
        .collect();
    assert_eq!(
        states,
        [
            ("screens/d.json", "new"),
            ("screens/b.json", "unchanged"),
            ("screens/c.json", "suppressed")
        ]
    );
    assert_eq!(results[2]["suppressions"][0]["justification"], "on purpose");
    assert!(results[0]["message"]["text"]
        .as_str()
        .unwrap()
        .contains(" Fix: Shorten it"));
    let mut bad = log.clone();
    bad["runs"][0]["results"][0]["level"] = "fatal".into();
    assert!(valid(&schema, &schema, &bad, "").is_err());
}

const HARNESS: &str =
    r#"cp "$2" plan.seen; cp seen.json "$(dirname "$2")/seen.json"; exit "$(cat code 2>/dev/null || echo 0)""#;

fn drawn(name: &str) -> Repo {
    let r = adopted(name);
    r.write(
        ".blocks/guard.json",
        r#"{ "screens": ["screens"], "css": ["app.css"], "harness": [["sh", "harness.sh"]] }"#,
    );
    r.write("harness.sh", HARNESS);
    r.write("app.css", ".app-banner{transition:height 1s}\n");
    r.write("seen.json", "[]");
    r.write(".gitignore", "shots/\nplan.seen\n");
    r.commit("draw");
    r
}

fn plan(r: &Repo) -> Value {
    serde_json::from_str(&std::fs::read_to_string(r.0.join("plan.seen")).unwrap()).unwrap()
}

#[test]
fn render_probes_each_screen_at_390_and_1440_and_names_the_size_of_each_finding() {
    let r = drawn("render");
    r.write("screens/b.json", OK);
    r.write(
        "seen.json",
        r#"[{ "rule": "render/overflow", "at": "screen#s", "detail": "1520 px wide", "run": "1440/a", "shot": "a" },
            { "rule": "css/motion", "at": "", "detail": "transition: height", "file": "app.css", "line": 1 }]"#,
    );
    let (code, o) = r.check(&["--render"]);
    assert_eq!(code, 1, "{o}");
    assert_eq!(new_rules(&o), ["render/overflow screens/a.json", "css/motion app.css"]);
    assert!(
        o["new"][0]["message"]
            .as_str()
            .unwrap()
            .ends_with(": at 1440x900: 1520 px wide"),
        "{o}"
    );
    let p = plan(&r);
    assert_eq!(p["out"], "shots/render");
    let runs = p["runs"].as_array().unwrap();
    let sized: Vec<_> = runs
        .iter()
        .map(|x| (x["name"].as_str().unwrap(), x["size"].as_str().unwrap()))
        .collect();
    assert_eq!(
        sized,
        [
            ("390/a", "390x844"),
            ("1440/a", "1440x900"),
            ("390/b", "390x844"),
            ("1440/b", "1440x900")
        ]
    );
    assert_eq!(
        runs[0],
        serde_json::json!({ "name": "390/a", "screen": "screens/a.json", "size": "390x844", "css": ["app.css"],
            "scripts": [], "kinds": [], "steps": [], "probes": true,
            "clock": { "now": "2026-01-01T09:00:00Z", "elapsed": 0 } })
    );
    r.write(
        "seen.json",
        r#"[{ "rule": "render/nope", "at": "", "detail": "", "run": "390/a" }]"#,
    );
    assert_eq!(r.check(&["--render"]).0, 2, "a rule the table lacks is a broken setup");
    r.write(
        "seen.json",
        r#"[{ "rule": "render/tree", "at": "", "detail": "", "run": "a" }]"#,
    );
    assert_eq!(r.check(&["--render"]).0, 2, "a run the plan lacks is a broken setup");
    r.write("seen.json", "[]");
    r.write("code", "1");
    assert_eq!(
        r.check(&["--render"]).0,
        2,
        "a harness that could not draw is a broken setup"
    );
}

#[test]
fn a_drawn_rules_baseline_entry_goes_stale_only_when_the_screens_are_drawn() {
    let r = drawn("drawn-stale");
    r.write("screens/b.json", OK);
    let tap = r#"[{ "rule": "render/tap-target", "at": "screen#s/button#go", "detail": "", "run": "390/a" }]"#;
    r.write("seen.json", tap);
    assert_eq!(r.check(&["--render", "--tighten"]).0, 0);
    let b: Value =
        serde_json::from_str(&std::fs::read_to_string(r.0.join(".blocks/baseline/a.json")).unwrap()).unwrap();
    assert_eq!(b["known"][0]["rule"], "render/tap-target");
    assert_eq!(r.check(&[]).0, 0, "a static run keeps the drawn entry");
    assert_eq!(r.check(&["--tighten"]).0, 0);
    assert!(
        r.0.join(".blocks/baseline/a.json").exists(),
        "a static tighten keeps it too"
    );
    r.write("seen.json", "[]");
    let (code, o) = r.check(&["--render"]);
    assert_eq!(code, 1, "{o}");
    assert_eq!(new_rules(&o), ["guard/baseline-stale screens/a.json"]);
}

#[test]
fn render_in_a_pr_draws_every_screen_when_the_apps_css_changed() {
    let r = drawn("redraw");
    r.write("screens/b.json", OK);
    r.commit("b fixed");
    r.branch();
    r.write("screens/a.json", OK.replace("Queue", "Lanes").as_str());
    r.commit("a");
    assert_eq!(
        r.check(&["--base", "main", "--render"]).1["checked"],
        serde_json::json!(["screens/a.json"])
    );
    r.write("app.css", ".app-banner{transition:opacity 1s}\n");
    r.commit("css");
    let (_, o) = r.check(&["--base", "main", "--render"]);
    assert_eq!(o["checked"], serde_json::json!(["screens/a.json", "screens/b.json"]));
    assert_eq!(
        r.check(&["--base", "main"]).1["checked"],
        serde_json::json!(["screens/a.json"])
    );
}

#[test]
fn shot_draws_the_named_fixtures_at_390_and_1440_with_no_probe() {
    let r = drawn("shot");
    let out = Command::new(env!("CARGO_BIN_EXE_blocks"))
        .args(["check", "--shot", "b"])
        .current_dir(&r.0)
        .output()
        .unwrap();
    assert_eq!(out.status.code(), Some(0));
    assert_eq!(
        String::from_utf8_lossy(&out.stdout),
        "shots/390/b/b.png\nshots/1440/b/b.png\n"
    );
    let p = plan(&r);
    assert_eq!(p["out"], "shots");
    let runs: Vec<(&str, &str, bool)> = p["runs"]
        .as_array()
        .unwrap()
        .iter()
        .map(|x| {
            (
                x["name"].as_str().unwrap(),
                x["size"].as_str().unwrap(),
                x["probes"].as_bool().unwrap(),
            )
        })
        .collect();
    assert_eq!(runs, [("390/b", "390x844", false), ("1440/b", "1440x900", false)]);
    assert_eq!(r.check(&["--shot", "nope"]).0, 2);
}

#[test]
fn a_fixture_clean_on_base_may_record_a_rule_newer_than_base_and_no_other() {
    let r = adopted("clean");
    r.write(
        ".blocks/baseline/b.json",
        r#"{ "guard": 1, "known": [{ "rule": "lint/title-long", "at": "screen#s" }] }"#,
    );
    r.commit("baseline at guard 1");
    r.branch();
    let entry =
        |rule: &str| format!(r#"{{ "guard": 2, "known": [{{ "rule": "{rule}", "at": "screen#s/card#drive" }}] }}"#);
    r.write(".blocks/baseline/a.json", &entry("render/tap-target"));
    let (code, o) = r.base();
    assert_eq!(code, 0, "{o}");
    r.write(".blocks/baseline/a.json", &entry("lint/depth"));
    let (code, o) = r.base();
    assert_eq!(code, 1, "{o}");
    let grew = new_rules(&o);
    assert_eq!(
        grew,
        [
            "guard/baseline-stale screens/a.json",
            "guard/baseline-grew screens/a.json"
        ]
    );
}

#[test]
fn a_new_island_fails_with_no_reason_and_passes_with_one_the_baseline_keeps() {
    let r = adopted("hatch");
    assert_eq!(r.check(&["--tighten"]).0, 0);
    r.commit("baseline");
    r.branch();
    let island = r#"{ "type": "island", "id": "lanes-map", "name": "lane-map", "size": { "width": 390, "height": 240 }, "fallback": { "title": "Fleet map" } }"#;
    let mut a: Value = serde_json::from_str(OK).unwrap();
    a["blocks"]
        .as_array_mut()
        .unwrap()
        .push(serde_json::from_str(island).unwrap());
    r.write("screens/a.json", &a.to_string());
    let (code, o) = r.base();
    assert_eq!(code, 1, "{o}");
    assert_eq!(new_rules(&o), ["guard/hatch-grew screens/a.json"]);
    assert_eq!(o["new"][0]["at"], "screen#s/island#lanes-map", "{o}");
    assert_eq!(
        o["new"][0]["message"],
        format!("{}: island", guard_what("guard/hatch-grew"))
    );
    assert_eq!(r.check(&["--tighten"]).0, 0);
    let path = r.0.join(".blocks/baseline/a.json");
    let mut b: Value = serde_json::from_str(&std::fs::read_to_string(&path).unwrap()).unwrap();
    assert_eq!(
        b["hatches"],
        serde_json::json!({ "island": [{ "at": "screen#s/island#map" }, { "at": "screen#s/island#lanes-map" }] })
    );
    assert_eq!(r.base().0, 1, "a recorded hatch with no reason still fails");
    let why = "the fleet map is a canvas no kind draws";
    b["hatches"]["island"][1]["reason"] = why.into();
    r.write(".blocks/baseline/a.json", &b.to_string());
    let (code, o) = r.base();
    assert_eq!(code, 0, "{o}");
    assert_eq!(r.check(&["--tighten"]).0, 0);
    let b: Value = serde_json::from_str(&std::fs::read_to_string(&path).unwrap()).unwrap();
    assert_eq!(b["hatches"]["island"][1]["reason"], why);
    r.commit("an island, with its reason");
    r.git(&["checkout", "-q", "main"]);
    r.git(&["merge", "-q", "pr"]);
    r.git(&["checkout", "-q", "-b", "pr2"]);
    r.write("screens/a.json", &format!("{a}\n"));
    let (code, o) = r.base();
    assert_eq!(
        (code, o["checked"].as_array().unwrap().len()),
        (0, 1),
        "a hatch on base needs no new reason: {o}"
    );
}

const EXPLORE: &str = include_str!("../../../fixtures/guard/bad/explore/error-screen.json");
const ANSWER: &str = r#"read -r first; echo "$first" > answer.first; [ -n "$REPLY_WITH" ] || REPLY_WITH='{}'
while read -r line; do
  case "$line" in
    *'"action":"go"'*) echo '{"ops":[{"op":"merge","id":"gone","fields":{"title":"x"}}]}' ;;
    *) echo "$REPLY_WITH" ;;
  esac
done"#;

fn explored(name: &str, config: &str) -> Repo {
    let r = Repo::new(name);
    r.write(".blocks/guard.json", config);
    r.write("answer.sh", ANSWER);
    r.write("screens/bad.json", EXPLORE);
    r.write("screens/a.json", OK);
    r
}

fn read_json(r: &Repo, path: &str) -> Value {
    serde_json::from_str(&std::fs::read_to_string(r.0.join(path)).unwrap()).unwrap()
}

#[test]
fn explore_finds_a_bad_answer_shrinks_it_and_its_steps_json_replays_the_same_way() {
    let r = explored(
        "explore",
        r#"{ "screens": ["screens"], "answer": ["sh", "answer.sh"] }"#,
    );
    let (code, o) = r.check(&["--explore", "--seed", "1"]);
    assert_eq!(code, 1, "{o}");
    assert_eq!(new_rules(&o), ["explore/error-screen screens/bad.json"]);
    let f = &o["new"][0];
    assert_eq!(f["at"], "screen#s/section#box/button#go");
    let shrunk = f["message"].as_str().unwrap();
    assert!(shrunk.ends_with("walk 0: 13 steps, shrunk to 3)"), "{shrunk}");
    let steps = f["steps"].as_str().unwrap();
    assert_eq!(steps, "shots/explore/bad/0.steps.json");
    assert_eq!(
        read_json(&r, steps),
        serde_json::json!([
            { "tap": { "id": "more" } }, { "clock": { "ms": 1000 } }, { "shot": { "name": "step-1" } },
            { "tap": { "id": "go" } }, { "answer": { "ops": [{ "op": "merge", "id": "gone", "fields": { "title": "x" } }] } },
            { "clock": { "ms": 1000 } }, { "shot": { "name": "step-2" } }
        ])
    );
    assert_eq!(read_json(&r, "answer.first")["screen"], "screens/bad.json");
    let (again, o2) = r.check(&["--explore", "--seed", "1"]);
    assert_eq!((again, &o2["new"]), (1, &o["new"]), "the same seed walks the same");
    let (code, replayed) = r.check(&["--replay", steps]);
    assert_eq!(code, 1, "{replayed}");
    assert_eq!(replayed["checked"], serde_json::json!(["screens/bad.json"]));
    let one = &replayed["new"][0];
    assert_eq!((&one["rule"], &one["at"]), (&f["rule"], &f["at"]));
    r.write(steps, r#"[{ "tap": { "id": "go" } }]"#);
    assert_eq!(r.check(&["--replay", steps]).0, 0, "go is hidden until more is tapped");
    assert_eq!(r.check(&["--replay", "shots/explore/nope/0.steps.json"]).0, 2);
}

#[test]
fn explore_sees_an_answerer_that_answers_nothing_or_answers_two_walks_apart() {
    let r = explored(
        "unanswered",
        r#"{ "screens": ["screens"], "answer": ["sh", "-c", "read -r first"] }"#,
    );
    r.write("screens/bad.json", OK);
    let (code, o) = r.check(&["--explore"]);
    assert_eq!(code, 1, "{o}");
    assert_eq!(
        new_rules(&o),
        [
            "explore/unanswered screens/a.json",
            "explore/unanswered screens/bad.json"
        ]
    );
    let r = explored(
        "unstable",
        r#"{ "screens": ["screens"], "answer": ["sh", "-c", "REPLY_WITH=\"{\\\"open\\\": \\\"$$\\\"}\" sh answer.sh"] }"#,
    );
    r.write("screens/bad.json", OK);
    let (code, o) = r.check(&["--explore"]);
    assert_eq!(code, 1, "{o}");
    assert_eq!(
        new_rules(&o),
        ["explore/unstable screens/a.json", "explore/unstable screens/bad.json"]
    );
    let r = explored("no-answerer", CONFIG);
    r.write("screens/bad.json", OK);
    let (code, o) = r.check(&["--explore"]);
    assert_eq!(code, 0, "{o}");
    assert_eq!(o["skipped"], serde_json::json!(["explore/unanswered: no answerer"]));
}

#[test]
fn explore_with_render_replays_each_walk_in_the_harness_and_compares_what_it_sent() {
    let r = explored(
        "explore-render",
        r#"{ "screens": ["screens"], "harness": [["sh", "harness.sh"]] }"#,
    );
    r.write("screens/bad.json", OK);
    r.write("seen.json", "[]");
    r.write(
        "harness.sh",
        r#"out="$(dirname "$2")"; cp "$2" "$out.plan"; echo '[]' > "$out/seen.json"
for w in a/0 bad/0; do mkdir -p "$out/$w"; echo '{ "sent": [] }' > "$out/$w/report.json"; done"#,
    );
    let (code, o) = r.check(&["--explore", "--render"]);
    assert_eq!(code, 1, "{o}");
    assert_eq!(
        new_rules(&o),
        [
            "explore/sent-differs screens/a.json",
            "explore/sent-differs screens/bad.json"
        ]
    );
    let plan = read_json(&r, "shots/explore.plan");
    let run = &plan["runs"][0];
    assert_eq!((&run["name"], &run["probes"]), (&"a/0".into(), &true.into()));
    let steps = run["steps"].as_array().unwrap();
    assert_eq!(
        steps.last().unwrap()["shot"]["name"],
        format!("step-{}", steps.iter().filter(|s| s.get("tap").is_some()).count())
    );
    assert_eq!(read_json(&r, o["new"][0]["steps"].as_str().unwrap()), run["steps"]);
}

fn findings(o: &Value, key: &str) -> Vec<(String, String, String, String)> {
    let all = o[key].as_array().unwrap().iter();
    all.map(|f| {
        let s = |k: &str| f[k].as_str().unwrap().to_owned();
        (s("rule"), s("file"), s("at"), s("message"))
    })
    .collect()
}

#[test]
fn an_apps_placeholders_in_guard_json_extend_the_built_in_words() {
    let r = Repo::new("placeholder");
    let screen = r#"{ "type": "screen", "id": "s", "title": "Clients", "blocks": [
        { "type": "table", "id": "t", "columns": [{ "id": "who", "label": "Client", "kind": "text" }],
          "rows": [{ "id": "r", "cells": { "who": "Globex Corp" } }] } ] }"#;
    r.write("screens/a.json", screen);
    r.write(".blocks/guard.json", CONFIG);
    let (code, o) = r.check(&["--all"]);
    assert_eq!((code, findings(&o, "new")), (0, vec![]), "{o}");
    r.write(
        ".blocks/guard.json",
        r#"{ "screens": ["screens"], "theme": "default", "handlers": ["*"], "placeholders": ["Globex Corp"] }"#,
    );
    let (code, o) = r.check(&["--all"]);
    assert_eq!(code, 1, "{o}");
    let what = guard_what("lint/placeholder");
    assert_eq!(
        findings(&o, "new"),
        [(
            "lint/placeholder".to_owned(),
            "screens/a.json".to_owned(),
            "screen#s/table#t".to_owned(),
            format!("{what}: `globex corp`")
        )]
    );
}

#[test]
fn a_dead_control_is_refused_and_an_undeclared_handler_only_when_handlers_are_listed() {
    let bad = include_str!("../../../fixtures/guard/bad/lint/dead-control.json");
    let fixed = include_str!("../../../fixtures/guard/fixed/lint/dead-control.json");
    let r = Repo::new("dead-control");
    r.write(
        ".blocks/guard.json",
        r#"{ "screens": ["screens"], "theme": "default", "handlers": ["approve", "open-*", "stop"] }"#,
    );
    r.write("screens/bad.json", bad);
    r.write("screens/fixed.json", fixed);
    let (code, o) = r.check(&["--all"]);
    assert_eq!(code, 1, "{o}");
    let what = guard_what("lint/dead-control");
    let saw = |at: &str, d: &str| {
        let f = ("lint/dead-control", "screens/bad.json", at, format!("{what}: {d}"));
        (f.0.to_owned(), f.1.to_owned(), f.2.to_owned(), f.3)
    };
    assert_eq!(
        findings(&o, "new"),
        [
            saw("screen#s/list#lanes/row#lane", "a blank action"),
            saw(
                "screen#s/list#lanes/row#lane",
                "`Retire`: `retire-lane`, which `handlers` does not list"
            ),
            saw("screen#s/button#approve", "no action"),
        ]
    );
    assert!(o["new"][0]["fix"].as_str().unwrap().contains("`handlers`"), "{o}");
    assert_eq!(findings(&o, "warned"), []);

    r.write(
        ".blocks/guard.json",
        r#"{ "screens": ["screens"], "theme": "default" }"#,
    );
    let (code, o) = r.check(&["--all"]);
    assert_eq!(code, 1, "{o}");
    let new = findings(&o, "new");
    assert_eq!(new.len(), 2, "{o}");
    assert!(new.iter().all(|f| f.1 == "screens/bad.json"), "{o}");
    let warned: Vec<(String, String)> = findings(&o, "warned").into_iter().map(|f| (f.0, f.1)).collect();
    assert_eq!(
        warned,
        [("guard/handlers-unlisted".into(), ".blocks/guard.json".into())]
    );

    std::fs::remove_file(r.0.join("screens/bad.json")).unwrap();
    r.write(
        ".blocks/guard.json",
        r#"{ "screens": ["screens"], "theme": "default", "handlers": ["approve", "open-lane", "stop"] }"#,
    );
    let (code, o) = r.check(&["--all"]);
    assert_eq!(
        (code, findings(&o, "new"), findings(&o, "warned")),
        (0, vec![], vec![]),
        "{o}"
    );
}

fn guard_what(id: &str) -> &'static str {
    blocks_guard::guard::rule(id).unwrap().what
}

const CAPABILITY_SCREEN: &str = r#"{ "type": "screen", "id": "chat", "title": "Chat", "blocks": [
    { "type": "composer", "id": "box", "look": "pill", "action": "send", "acts": { "mic": "dictate" } },
    { "type": "import", "id": "imp", "title": "Import CSV", "columns": [{ "key": "name", "label": "Name" }], "action": "save" },
    { "type": "form", "id": "f", "action": "save", "fields": [{ "type": "upload", "name": "doc", "label": "Doc" }] }
] }"#;

fn capability_repo(name: &str, layout_path: &str, layout: &str) -> Repo {
    let r = Repo::new(name);
    r.write(
        ".blocks/guard.json",
        &format!(r#"{{ "screens": ["screens"], "theme": "default", "handlers": ["*"], "layout": "{layout_path}" }}"#),
    );
    r.write("assets/layout.json", layout);
    r.write("screens/chat.json", CAPABILITY_SCREEN);
    r
}

#[test]
fn undeclared_layout_capabilities_fail_check_and_declared_ones_pass() {
    let r = capability_repo(
        "capabilities",
        "assets/layout.json",
        r#"{ "format": 1, "root": { "type": "nav" } }"#,
    );

    let (code, o) = r.check(&["--all"]);
    assert_eq!(code, 1, "{o}");
    let new = findings(&o, "new");
    assert_eq!(new.len(), 4, "{new:?}");
    assert!(new.iter().all(|f| f.0 == "guard/capability-undeclared"), "{new:?}");
    assert!(new.iter().any(|f| f.3.contains("composer") && f.3.contains("file")));
    assert!(new.iter().any(|f| f.3.contains("composer") && f.3.contains("mic")));
    assert!(new.iter().any(|f| f.3.contains("import") && f.3.contains("file")));
    assert!(new.iter().any(|f| f.3.contains("upload") && f.3.contains("file")));

    r.write(
        "assets/layout.json",
        r#"{ "format": 1, "capabilities": ["file"], "root": { "type": "nav" } }"#,
    );
    let (code, o) = r.check(&["--all"]);
    assert_eq!(code, 1, "{o}");
    let new = findings(&o, "new");
    assert_eq!(new.len(), 1, "{new:?}");
    assert!(new[0].3.contains("mic"), "{new:?}");

    r.write(
        "assets/layout.json",
        r#"{ "format": 1, "capabilities": ["file", "mic"], "root": { "type": "nav" } }"#,
    );
    let (code, o) = r.check(&["--all"]);
    assert_eq!((code, findings(&o, "new")), (0, vec![]), "{o}");

    r.write(
        "assets/layout.json",
        r#"{ "format": 1, "capabilities": ["unknown"], "root": { "type": "nav" } }"#,
    );
    let (code, _) = r.check(&["--all"]);
    assert_eq!(code, 2);
}

#[test]
fn changing_layout_capabilities_rechecks_screens_in_pr_mode() {
    let r = capability_repo(
        "capabilities-pr",
        "./assets/layout.json",
        r#"{ "format": 1, "capabilities": ["file", "mic"], "root": { "type": "nav" } }"#,
    );
    r.commit("base");
    r.branch();
    r.write(
        "assets/layout.json",
        r#"{ "format": 1, "capabilities": ["file"], "root": { "type": "nav" } }"#,
    );
    let (code, o) = r.base();
    assert_eq!(code, 1, "{o}");
    assert_eq!(o["checked"], serde_json::json!(["screens/chat.json"]));
    let new = findings(&o, "new");
    assert_eq!(new.len(), 1, "{new:?}");
    assert_eq!(new[0].0, "guard/capability-undeclared");
    assert!(new[0].3.contains("mic"), "{new:?}");
}

fn modes_repo(name: &str) -> Repo {
    let r = Repo::new(name);
    r.write(".blocks/guard.json", CONFIG);
    r.write("screens/ok-queue.json", OK);
    r.commit("base");
    r
}

fn each_row(rows: &[(&Repo, &[&str], i32, &str)]) {
    for (repo, args, code, stderr) in rows {
        let (got, stdout, err) = repo.run(args);
        assert_eq!(got, *code, "{args:?}: {stdout}{err}");
        assert!(err.starts_with(stderr), "{args:?}: {err}");
        if *code == 0 {
            assert!(stdout.ends_with("PASS\n"), "{args:?}: {stdout}");
        }
    }
}

#[test]
fn the_one_mode_that_takes_every_other_trigger_given_runs() {
    let r = modes_repo("modes-run");
    let empty = Repo::new("modes-empty");
    empty.write(".blocks/guard.json", CONFIG);
    empty.write("screens/notes.txt", "no screens yet\n");
    each_row(&[
        (&r, &["--all", "--base", "main"], 0, ""),
        (
            &r,
            &["--visual", "base", "--app", "http://127.0.0.1:9", "--shot", "ok-queue"],
            2,
            "blocks: --visual with --app takes no fixtures\n",
        ),
        (
            &r,
            &["--stress", "--shot", "nope"],
            2,
            "blocks: --shot nope: no such fixture\n",
        ),
        (&r, &["--shot"], 2, "blocks: --shot needs a value\n"),
        (&empty, &["--fix", "--dry-run", "--stress"], 0, ""),
    ]);
}

#[test]
fn triggers_no_one_mode_takes_are_refused_and_a_flag_the_mode_does_not_know_is_named() {
    let r = modes_repo("modes-refused");
    each_row(&[
        (
            &r,
            &["--app", "http://127.0.0.1:9", "--contract", "before.json"],
            2,
            "blocks: --app and --contract are separate modes\n",
        ),
        (
            &r,
            &["--fix", "--app", "http://127.0.0.1:9"],
            2,
            "blocks: --fix and --app are separate modes\n",
        ),
        (
            &r,
            &["--stress", "--visual", "base"],
            2,
            "blocks: --stress and --visual are separate modes\n",
        ),
        (
            &r,
            &["--fix", "--stress", "--shot", "ok-queue"],
            2,
            "blocks: --fix and --stress and --shot are separate modes\n",
        ),
        (
            &r,
            &["--hook", "--render"],
            2,
            "blocks: --render: unknown flag; usage: blocks check [--base <ref>]",
        ),
        (
            &r,
            &["--dry-run"],
            2,
            "blocks: --dry-run: unknown flag; usage: blocks check [--base <ref>]",
        ),
    ]);
}
