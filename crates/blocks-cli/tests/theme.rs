use std::path::{Path, PathBuf};
use std::process::{Command, Output};

use serde_json::{json, Value};

const OK: &str = include_str!("../../../fixtures/guard/ok/ok-queue.json");
const ZEROS: &str = "0000000000000000000000000000000000000000000000000000000000000000";

fn fresh(name: &str) -> PathBuf {
    let dir = Path::new(env!("CARGO_TARGET_TMPDIR")).join("theme").join(name);
    if dir.exists() {
        std::fs::remove_dir_all(&dir).unwrap();
    }
    std::fs::create_dir_all(&dir).unwrap();
    dir
}

fn git(dir: &Path, args: &[&str]) -> String {
    let out = Command::new("git").args(args).current_dir(dir).output().unwrap();
    assert!(
        out.status.success(),
        "git {args:?}: {}",
        String::from_utf8_lossy(&out.stderr)
    );
    String::from_utf8(out.stdout).unwrap().trim().to_string()
}

fn copy(from: &Path, to: &Path) {
    std::fs::create_dir_all(to).unwrap();
    for e in std::fs::read_dir(from).unwrap() {
        let e = e.unwrap();
        if e.file_type().unwrap().is_dir() {
            copy(&e.path(), &to.join(e.file_name()));
        } else {
            std::fs::copy(e.path(), to.join(e.file_name())).unwrap();
        }
    }
}

struct Themes {
    dir: PathBuf,
    url: String,
    commit: String,
}

impl Themes {
    fn new(name: &str) -> Themes {
        let dir = fresh(&format!("{name}-repo"));
        let root = Path::new(env!("CARGO_MANIFEST_DIR")).join("../..");
        copy(&root.join("fixtures/theme-repo/themes"), &dir.join("themes"));
        copy(&root.join("themes"), &dir.join("themes"));
        git(&dir, &["init", "-q", "-b", "main"]);
        git(&dir, &["config", "user.email", "t@example.com"]);
        git(&dir, &["config", "user.name", "t"]);
        let mut t = Themes {
            url: format!("file://{}", dir.display()),
            commit: String::new(),
            dir,
        };
        t.commit("the fixture themes");
        t
    }

    fn commit(&mut self, msg: &str) {
        git(&self.dir, &["add", "-A"]);
        git(&self.dir, &["commit", "-q", "-m", msg]);
        self.commit = git(&self.dir, &["rev-parse", "HEAD"]);
    }

    fn shasum(&self, files: &[&str]) -> String {
        let shown: Vec<String> = files.iter().map(|f| format!("{}:themes/{f}", self.commit)).collect();
        let script = format!("git show {} | shasum -a 256", shown.join(" "));
        let out = Command::new("sh")
            .args(["-c", &script])
            .current_dir(&self.dir)
            .output()
            .unwrap();
        String::from_utf8(out.stdout)
            .unwrap()
            .split_whitespace()
            .next()
            .unwrap()
            .to_string()
    }

    fn pin(&self, brand: &str, variant: Option<&str>, sha256: &str) -> Value {
        json!({
            "repo": self.url, "commit": self.commit, "sha256": sha256, "brand": brand, "variant": variant,
            "css": "web/tokens.css", "json": "apple/theme.json"
        })
    }
}

struct App {
    dir: PathBuf,
    cache: PathBuf,
}

impl App {
    fn new(name: &str, theme: Option<Value>) -> App {
        let dir = fresh(name);
        let cache = fresh(&format!("{name}-cache"));
        let mut config = json!({ "screens": ["screens"] });
        if let Some(t) = theme {
            config["theme"] = t;
        }
        let app = App { dir, cache };
        app.write(".blocks/guard.json", &serde_json::to_string_pretty(&config).unwrap());
        app.write("screens/ok.json", OK);
        app
    }

    fn write(&self, path: &str, text: &str) {
        let p = self.dir.join(path);
        std::fs::create_dir_all(p.parent().unwrap()).unwrap();
        std::fs::write(p, text).unwrap();
    }

    fn read(&self, path: &str) -> String {
        std::fs::read_to_string(self.dir.join(path)).unwrap()
    }

    fn blocks(&self, args: &[&str]) -> Output {
        Command::new(env!("CARGO_BIN_EXE_blocks"))
            .args(args)
            .env("BLOCKS_CACHE", &self.cache)
            .current_dir(&self.dir)
            .output()
            .unwrap()
    }

    fn check(&self) -> (i32, Value, String) {
        let out = self.blocks(&["check", "--format", "json"]);
        let json = serde_json::from_slice(&out.stdout).unwrap_or(Value::Null);
        let err = String::from_utf8_lossy(&out.stderr).into_owned();
        (out.status.code().unwrap(), json, err)
    }

    fn bumped(name: &str, themes: &Themes, brand: &str, variant: Option<&str>) -> App {
        let app = App::new(name, Some(themes.pin(brand, variant, ZEROS)));
        let out = app.blocks(&["theme", "bump", &themes.commit]);
        assert_eq!(out.status.code(), Some(0), "{}", String::from_utf8_lossy(&out.stderr));
        app
    }
}

fn rules(list: &Value) -> Vec<(String, String)> {
    let all = list.as_array().unwrap().iter();
    let theme = all.filter(|f| f["rule"].as_str().unwrap().starts_with("theme/"));
    theme
        .map(|f| (f["rule"].as_str().unwrap().into(), f["file"].as_str().unwrap().into()))
        .collect()
}

#[test]
fn a_bump_sets_the_files_checksum_and_writes_the_outputs_and_a_second_bump_changes_no_byte() {
    let themes = Themes::new("bump");
    let app = App::bumped("bump", &themes, "acme", Some("night"));
    let want = themes.shasum(&["acme/theme.json", "acme/variants/night.json"]);
    let config: Value = serde_json::from_str(&app.read(".blocks/guard.json")).unwrap();
    assert_eq!(config["theme"]["sha256"], want.as_str());
    assert_eq!(config["theme"]["commit"], themes.commit.as_str());
    let golden = |f: &str| {
        std::fs::read_to_string(format!(
            "{}/../../fixtures/theme-repo/gen/{f}",
            env!("CARGO_MANIFEST_DIR")
        ))
        .unwrap()
    };
    assert_eq!(app.read("web/tokens.css"), golden("acme.night.css"));
    assert_eq!(app.read("apple/theme.json"), golden("acme.night.json"));
    let before = [".blocks/guard.json", "web/tokens.css", "apple/theme.json"].map(|f| app.read(f));
    let out = app.blocks(&["theme", "bump", &themes.commit]);
    assert_eq!(out.status.code(), Some(0));
    assert_eq!(
        [".blocks/guard.json", "web/tokens.css", "apple/theme.json"].map(|f| app.read(f)),
        before
    );
    let (code, json, err) = app.check();
    assert_eq!(code, 0, "{err}");
    assert!(
        rules(&json["warned"]).is_empty() && rules(&json["new"]).is_empty(),
        "{json}"
    );
}

#[test]
fn a_pin_of_clean_neutral_or_neutral_pill_from_blocks_own_themes_writes_the_goldens() {
    let themes = Themes::new("clean");
    for variant in ["neutral", "neutral-pill"] {
        let app = App::bumped(&format!("clean-{variant}"), &themes, "clean", Some(variant));
        let want = themes.shasum(&["clean/theme.json", &format!("clean/variants/{variant}.json")]);
        let config: Value = serde_json::from_str(&app.read(".blocks/guard.json")).unwrap();
        assert_eq!(config["theme"]["sha256"], want.as_str());
        let golden = |f: &str| {
            std::fs::read_to_string(format!(
                "{}/../../fixtures/theme-repo/gen/clean.{variant}.{f}",
                env!("CARGO_MANIFEST_DIR")
            ))
            .unwrap()
        };
        assert_eq!(app.read("web/tokens.css"), golden("css"));
        assert_eq!(app.read("apple/theme.json"), golden("json"));
        assert_eq!(app.check().0, 0);
    }
}

#[test]
fn a_pin_of_terminal_from_blocks_own_themes_writes_the_goldens() {
    let themes = Themes::new("terminal");
    let app = App::bumped("terminal", &themes, "terminal", None);
    let config: Value = serde_json::from_str(&app.read(".blocks/guard.json")).unwrap();
    assert_eq!(config["theme"]["brand"], "terminal");
    assert_eq!(
        config["theme"]["sha256"],
        themes.shasum(&["terminal/theme.json"]).as_str()
    );
    let golden = |f: &str| {
        std::fs::read_to_string(format!(
            "{}/../../fixtures/theme-repo/gen/terminal.{f}",
            env!("CARGO_MANIFEST_DIR")
        ))
        .unwrap()
    };
    assert_eq!(app.read("web/tokens.css"), golden("css"));
    assert_eq!(app.read("apple/theme.json"), golden("json"));
    assert_eq!(app.check().0, 0);
}

#[test]
fn a_variant_with_style_axes_writes_their_rules_into_tokens_css_and_its_style_into_the_json() {
    let themes = Themes::new("axes");
    let app = App::bumped("axes", &themes, "acme", Some("app"));
    let css = app.read("web/tokens.css");
    assert!(css.contains(":root{--glass-tint:"), "{css}");
    assert!(!css.contains("--dot:var(--edge)"), "{css}");
    assert!(
        css.ends_with(".mdf>.mdo:not(.bad){color:var(--bg);background:var(--l);font-weight:600}.as-title-label{text-transform:none}.as-button-label{text-transform:none}\n"),
        "{css}"
    );
    let json: Value = serde_json::from_str(&app.read("apple/theme.json")).unwrap();
    assert_eq!(
        (
            &json["style"]["buttons"],
            &json["style"]["page"],
            &json["style"]["figures"],
            &json["style"]["corners"],
            &json["style"]["sizes"],
            &json["style"]["labels"]["button"]["case"]
        ),
        (
            &json!("filled"),
            &json!("plain"),
            &json!("tabular"),
            &json!("nested"),
            &json!("readable"),
            &json!("as-is")
        )
    );
    assert_eq!(app.check().0, 0);
}

#[test]
fn a_committed_output_that_differs_or_is_missing_is_theme_stale_and_write_mends_it() {
    let themes = Themes::new("stale");
    let app = App::bumped("stale", &themes, "acme", None);
    app.write(
        "web/tokens.css",
        &app.read("web/tokens.css").replace("--radius: 12px;", "--radius: 4px;"),
    );
    std::fs::remove_file(app.dir.join("apple/theme.json")).unwrap();
    let (code, json, _) = app.check();
    assert_eq!(code, 1);
    let stale = |f: &str| ("theme/stale".to_string(), f.to_string());
    assert_eq!(
        rules(&json["new"]),
        vec![stale("web/tokens.css"), stale("apple/theme.json")]
    );
    assert_eq!(app.blocks(&["theme", "write"]).status.code(), Some(0));
    assert_eq!(app.check().0, 0);
}

#[test]
fn no_pin_warns_unpinned_and_the_word_default_is_silent() {
    let (code, json, _) = App::new("unpinned", None).check();
    assert_eq!(code, 0);
    assert_eq!(
        rules(&json["warned"]),
        vec![("theme/unpinned".into(), ".blocks/guard.json".into())]
    );
    let w = &json["warned"][0];
    assert!(w["message"].as_str().unwrap().starts_with("no theme pinned"), "{w}");
    let (code, json, _) = App::new("default", Some(json!("default"))).check();
    assert_eq!(code, 0);
    assert!(rules(&json["warned"]).is_empty(), "{json}");
}

#[test]
fn a_checksum_that_is_not_the_files_fails_with_the_pin_named_and_moving_commit_alone_fails_too() {
    let mut themes = Themes::new("sum");
    let app = App::new("sum", Some(themes.pin("acme", Some("night"), &"1".repeat(64))));
    let (code, _, err) = app.check();
    assert_eq!(code, 2);
    let got = themes.shasum(&["acme/theme.json", "acme/variants/night.json"]);
    let short = themes.commit.get(..12).unwrap();
    assert!(
        err.starts_with(&format!(
            "blocks: theme pin sum-repo@{short} acme/night: sha256 is {got}, the pin says {}",
            "1".repeat(64)
        )),
        "{err}"
    );
    let bumped = App::bumped("sum-moved", &themes, "acme", Some("night"));
    let night = themes.dir.join("themes/acme/variants/night.json");
    std::fs::write(&night, std::fs::read_to_string(&night).unwrap().replace("0.5", "2")).unwrap();
    themes.commit("a wider night");
    let text = bumped.read(".blocks/guard.json");
    let old = serde_json::from_str::<Value>(&text).unwrap()["theme"]["commit"]
        .as_str()
        .unwrap()
        .to_string();
    bumped.write(".blocks/guard.json", &text.replace(&old, &themes.commit));
    let (code, _, err) = bumped.check();
    assert_eq!(code, 2);
    assert!(
        err.contains(&format!("run blocks theme bump {}", themes.commit)),
        "{err}"
    );
}

#[test]
fn a_cached_entry_that_no_longer_matches_is_fetched_again() {
    let themes = Themes::new("cache");
    let app = App::bumped("cache", &themes, "acme", None);
    let commit = themes.commit.clone();
    let held = app.cache.join(format!("themes/{commit}/acme/theme.json"));
    let good = std::fs::read(&held).unwrap();
    std::fs::write(&held, b"{}").unwrap();
    let (code, _, err) = app.check();
    assert_eq!(code, 0, "{err}");
    assert_eq!(std::fs::read(&held).unwrap(), good);
}

#[test]
fn a_repo_git_cannot_fetch_a_key_outside_the_format_another_brands_variant_and_a_gate_miss_each_fail_naming_the_pin() {
    let themes = Themes::new("refuse");
    let cases = [
        (
            "gone",
            json!({ "repo": "file:///nowhere/at/all", "commit": themes.commit, "sha256": ZEROS, "brand": "acme" }),
            "cannot fetch: ",
        ),
        (
            "shadow",
            themes.pin("shadow", None, ZEROS),
            "themes/shadow/theme.json: unknown field `shadow`",
        ),
        (
            "other",
            themes.pin("acme", Some("other"), ZEROS),
            "variants/other.json names brand \"zeta\", it sits under acme",
        ),
        (
            "dim",
            themes.pin("acme", Some("dim"), ZEROS),
            "fails the gate: dark: --fg on --bg is ",
        ),
        (
            "empty",
            themes.pin("acme", Some("empty"), ZEROS),
            "variants/empty.json sets nothing",
        ),
    ];
    for (name, pin, why) in cases {
        let app = App::new(&format!("refuse-{name}"), Some(pin));
        let out = app.blocks(&["theme", "bump", &themes.commit]);
        let err = String::from_utf8_lossy(&out.stderr);
        assert_eq!(out.status.code(), Some(2), "{name}: {err}");
        assert!(
            err.starts_with("blocks: theme pin ") && err.contains(why),
            "{name}: {err}"
        );
        assert!(!app.dir.join("web/tokens.css").exists(), "{name}");
        assert!(app.read(".blocks/guard.json").contains(ZEROS), "{name}");
    }
    let app = App::new(
        "refuse-check",
        Some(themes.pin(
            "acme",
            Some("dim"),
            &themes.shasum(&["acme/theme.json", "acme/variants/dim.json"]),
        )),
    );
    let (code, json, err) = app.check();
    assert_eq!((code, json), (2, Value::Null));
    assert!(err.contains("fails the gate: dark: "), "{err}");
}

#[test]
fn theme_gate_lists_every_brand_and_variant_with_its_checksum_and_fails_on_a_gate_miss() {
    let themes = Themes::new("gate");
    for f in ["variants/other.json", "variants/empty.json", "variants/token.json"] {
        std::fs::remove_file(themes.dir.join("themes/acme").join(f)).unwrap();
    }
    for b in ["shadow", "newer"] {
        std::fs::remove_dir_all(themes.dir.join("themes").join(b)).unwrap();
    }
    let run = || {
        let out = Command::new(env!("CARGO_BIN_EXE_blocks"))
            .args(["theme", "gate"])
            .current_dir(&themes.dir)
            .output()
            .unwrap();
        (out.status.code().unwrap(), String::from_utf8(out.stdout).unwrap())
    };
    let (code, text) = run();
    assert_eq!(code, 1, "{text}");
    let night = themes.shasum(&["acme/theme.json", "acme/variants/night.json"]);
    assert!(
        text.contains(&format!("ok    {:<24} sha256 {night}\n", "acme/night")),
        "{text}"
    );
    for (name, files) in [
        ("acme/app", ["acme/theme.json", "acme/variants/app.json"]),
        ("clean/neutral", ["clean/theme.json", "clean/variants/neutral.json"]),
        (
            "clean/neutral-pill",
            ["clean/theme.json", "clean/variants/neutral-pill.json"],
        ),
    ] {
        let sum = themes.shasum(&files);
        assert!(text.contains(&format!("ok    {name:<24} sha256 {sum}\n")), "{text}");
    }
    assert!(
        text.contains(&format!("FAIL  {:<24} fails the gate: dark: --fg on --bg", "acme/dim")),
        "{text}"
    );
    std::fs::remove_file(themes.dir.join("themes/acme/variants/dim.json")).unwrap();
    assert_eq!(run().0, 0);
    std::fs::write(
        themes.dir.join("themes/acme/variants/bad.json"),
        "{\"format\": 1, \"brand\": \"acme\", \"shadow\": 1}",
    )
    .unwrap();
    assert_eq!(run().0, 2);
}

fn plan_of(app: &App, args: &[&str]) -> Value {
    let mut config: Value = serde_json::from_str(&app.read(".blocks/guard.json")).unwrap();
    config["harness"] = json!([["sh", "harness.sh"]]);
    app.write(".blocks/guard.json", &config.to_string());
    app.write(
        "harness.sh",
        r#"cp "$2" plan.seen; echo '[]' > "$(dirname "$2")/seen.json""#,
    );
    let out = app.blocks(args);
    assert!(
        out.status.code().unwrap() < 2,
        "{}",
        String::from_utf8_lossy(&out.stderr)
    );
    serde_json::from_str(&app.read("plan.seen")).unwrap()
}

#[test]
fn render_and_shots_hand_the_harness_the_pinned_theme_or_the_no_theme_banner_in_the_plan() {
    let themes = Themes::new("plan");
    let pinned = App::bumped("plan", &themes, "acme", Some("night"));
    for args in [&["check", "--render"][..], &["check", "--shot", "ok"]] {
        let plan = plan_of(&pinned, args);
        assert_eq!(plan.get("banner"), None, "{plan}");
        let css = std::fs::read_to_string(pinned.dir.join(plan["theme"]["css"].as_str().unwrap())).unwrap();
        let json = std::fs::read_to_string(pinned.dir.join(plan["theme"]["json"].as_str().unwrap())).unwrap();
        assert_eq!(
            (css, json),
            (pinned.read("web/tokens.css"), pinned.read("apple/theme.json"))
        );
    }
    let unpinned = App::new("plan-unpinned", None);
    for args in [&["check", "--render"][..], &["check", "--shot", "ok"]] {
        let plan = plan_of(&unpinned, args);
        assert_eq!(plan["banner"], "no theme pinned: Blocks' default look");
        assert_eq!(plan.get("theme"), None, "{plan}");
    }
    let chosen = App::new("plan-default", Some(json!("default")));
    let plan = plan_of(&chosen, &["check", "--render"]);
    assert_eq!((plan.get("banner"), plan.get("theme")), (None, None));
}

#[test]
fn render_and_shots_hand_every_run_the_configured_media_folders() {
    let app = App::new("plan-media", None);
    let mut config: Value = serde_json::from_str(&app.read(".blocks/guard.json")).unwrap();
    config["media"] = json!(["fixtures/media"]);
    app.write(".blocks/guard.json", &config.to_string());
    for args in [&["check", "--render"][..], &["check", "--shot", "ok"]] {
        let plan = plan_of(&app, args);
        let runs = plan["runs"].as_array().unwrap();
        assert!(!runs.is_empty(), "{plan}");
        for run in runs {
            assert_eq!(run["media"], json!(["fixtures/media"]), "{plan}");
        }
    }
}

#[test]
fn check_flags_undeclared_tones_and_accepts_those_declared_by_the_pinned_theme() {
    let mut themes = Themes::new("extra-tones");
    let orange_screen = serde_json::to_string_pretty(&json!({
        "type": "screen",
        "id": "quotes",
        "title": "Quotes",
        "blocks": [{
            "type": "row",
            "id": "q1",
            "title": "Q-1042",
            "badge": { "text": "Budgetary", "tone": "orange" }
        }]
    }))
    .unwrap();

    let plain = App::bumped("tones-plain", &themes, "acme", None);
    plain.write("screens/quotes.json", &orange_screen);
    let (code, json, _) = plain.check();
    assert_eq!(code, 1, "{json}");
    let new_rules: Vec<&str> = json["new"]
        .as_array()
        .unwrap()
        .iter()
        .map(|f| f["rule"].as_str().unwrap())
        .collect();
    assert!(new_rules.contains(&"lint/tone-unknown"), "{json}");

    std::fs::write(
        themes.dir.join("themes/acme/variants/apps.json"),
        serde_json::to_string_pretty(&json!({
            "format": 1,
            "brand": "acme",
            "tones": {
                "orange": { "light": "#c2410c", "dark": "#fb923c" }
            }
        }))
        .unwrap(),
    )
    .unwrap();
    themes.commit("add apps variant with orange tone");

    let apps = App::bumped("tones-apps", &themes, "acme", Some("apps"));
    apps.write("screens/quotes.json", &orange_screen);
    assert!(apps.read("web/tokens.css").contains("--tone-orange: #c2410c;"));
    assert!(apps.read("web/tokens.css").contains("--tone-orange: #fb923c;"));
    let theme_json: Value = serde_json::from_str(&apps.read("apple/theme.json")).unwrap();
    assert_eq!(theme_json["schemes"]["light"]["tones"]["orange"], "#c2410c");
    assert_eq!(theme_json["schemes"]["dark"]["tones"]["orange"], "#fb923c");
    let (code, json, err) = apps.check();
    assert_eq!(code, 0, "{err}\n{json}");
}
