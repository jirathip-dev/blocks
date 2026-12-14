use std::io::{Read as _, Write as _};
use std::net::{TcpListener, TcpStream};
use std::path::{Path, PathBuf};
use std::process::Command;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Arc;
use std::thread;

use serde_json::{json, Value};

pub(crate) fn repo_root() -> PathBuf {
    Path::new(env!("CARGO_MANIFEST_DIR")).join("../..")
}

pub(crate) fn blocks_cmd(cwd: &Path, args: &[&str]) -> (i32, String, String) {
    let out = Command::new(env!("CARGO_BIN_EXE_blocks"))
        .args(args)
        .current_dir(cwd)
        .output()
        .unwrap();
    (
        out.status.code().unwrap_or(-1),
        String::from_utf8_lossy(&out.stdout).into_owned(),
        String::from_utf8_lossy(&out.stderr).into_owned(),
    )
}

#[test]
fn help_documents_check_app_flag() {
    let root = repo_root();
    let (code, stdout, _) = blocks_cmd(&root, &["--help"]);
    assert_eq!(code, 0);
    assert!(stdout.contains("blocks check --app <url>"), "{stdout}");
    assert!(stdout.contains("--max-routes"), "{stdout}");
    assert!(stdout.contains("--skip"), "{stdout}");
    assert!(stdout.contains("--shots"), "{stdout}");
    assert!(stdout.contains("--json"), "{stdout}");

    let (code, stdout, _) = blocks_cmd(&root, &["check", "--help"]);
    assert_eq!(code, 0);
    assert!(stdout.contains("blocks check --app <url>"), "{stdout}");
}

#[test]
fn app_flag_validation_exits_2() {
    let root = repo_root();
    let (code, _, stderr) = blocks_cmd(&root, &["check", "--app", "ftp://example.com"]);
    assert_eq!(code, 2, "{stderr}");
    assert!(stderr.contains("http://"), "{stderr}");

    let (code, _, stderr) = blocks_cmd(&root, &["check", "--app", "http://127.0.0.1:9", "--max-routes", "0"]);
    assert_eq!(code, 2, "{stderr}");
    assert!(stderr.contains("--max-routes"), "{stderr}");

    let (code, _, stderr) = blocks_cmd(&root, &["check", "--app", "http://127.0.0.1:9", "--format", "sarif"]);
    assert_eq!(code, 2, "{stderr}");
    assert!(stderr.contains("sarif"), "{stderr}");

    let (code, _, stderr) = blocks_cmd(&root, &["check", "--max-routes", "5"]);
    assert_eq!(code, 2, "{stderr}");
    assert!(stderr.contains("--app"), "{stderr}");
}

pub(crate) struct TestServer {
    pub(crate) base_url: String,
    stop: Arc<AtomicBool>,
    handle: Option<thread::JoinHandle<()>>,
}

impl Drop for TestServer {
    fn drop(&mut self) {
        self.stop.store(true, Ordering::Relaxed);
        drop(TcpStream::connect(self.base_url.trim_start_matches("http://")));
        if let Some(h) = self.handle.take() {
            drop(h.join());
        }
    }
}

fn app_page(layout_json: &str, wire_file: bool, extra_css: &str) -> String {
    let file_prop = if wire_file {
        r#"file: async (f) => ({ id: "up-1", name: f.name }),"#
    } else {
        ""
    };
    format!(
        r#"<!doctype html>
<html>
<head>
  <meta charset="utf-8">
  <link rel="stylesheet" href="/blocks.css">
  <style>{extra_css}</style>
</head>
<body>
  <div id="root"></div>
  <script type="module">
    import {{ mount }} from "/blocks.js";
    const api = {{
      open(path, on) {{
        fetch(path).then(async (r) => {{
          if (!r.ok) return;
          on(await r.json());
        }});
      }},
      close() {{}},
      async act() {{ return {{}}; }},
    }};
    mount({{
      root: document.getElementById("root"),
      layout: {layout_json},
      sources: {{ api }},
      {file_prop}
    }});
  </script>
</body>
</html>"#
    )
}

fn split_layout(nav_path: &str, mains: &[(&str, &str)]) -> String {
    let home = mains[0].0;
    let main_nodes: Vec<Value> = mains
        .iter()
        .map(|(id, path)| {
            json!({
                "type": "screen",
                "id": id,
                "place": { "compact": "strip", "wide": "panel" },
                "transition": "none",
                "source": "api",
                "path": path
            })
        })
        .collect();
    json!({
        "format": 1,
        "root": {
            "type": "nav",
            "id": "app",
            "place": { "compact": "inline", "wide": "inline" },
            "transition": "none",
            "config": { "home": home },
            "slots": {
                "side": [{
                    "type": "screen",
                    "id": "nav",
                    "place": { "compact": "inline", "wide": "panel" },
                    "transition": "none",
                    "source": "api",
                    "path": nav_path
                }],
                "main": main_nodes,
                "detail": [{
                    "type": "screen",
                    "id": "detail",
                    "place": { "compact": "push", "wide": "panel" },
                    "transition": "none",
                    "source": "api",
                    "path": "/screens/detail"
                }]
            }
        }
    })
    .to_string()
}

fn nav_screen(id: &str, links: &[(&str, &str, &str)]) -> (&'static str, &'static str, Vec<u8>) {
    let items: Vec<Value> = links
        .iter()
        .map(|(label, icon, href)| json!({ "label": label, "icon": icon, "href": href }))
        .collect();
    json_ok(&json!({
        "type": "screen",
        "id": id,
        "title": "Nav",
        "blocks": [{
            "type": "nav",
            "id": "side",
            "label": "Navigation",
            "groups": [{ "links": items }]
        }]
    }))
}

fn html_page(
    nav_path: &str,
    mains: &[(&str, &str)],
    wire_file: bool,
    css: &str,
) -> (&'static str, &'static str, Vec<u8>) {
    (
        "200 OK",
        "text/html; charset=utf-8",
        app_page(&split_layout(nav_path, mains), wire_file, css).into_bytes(),
    )
}

fn json_ok(v: &Value) -> (&'static str, &'static str, Vec<u8>) {
    ("200 OK", "application/json", v.to_string().into_bytes())
}

fn route_page(path: &str) -> Option<(&'static str, &'static str, Vec<u8>)> {
    let collapse_css =
        "dialog.md .mdb { height: 0 !important; max-height: 0 !important; padding: 0 !important; overflow: hidden !important; }";
    match path {
        "/healthy" => Some(html_page(
            "/healthy/screens/nav",
            &[("inbox", "/healthy/screens/inbox"), ("chat", "/healthy/screens/chat")],
            true,
            "",
        )),
        "/restyled" => Some(html_page(
            "/healthy/screens/nav",
            &[("inbox", "/healthy/screens/inbox"), ("chat", "/healthy/screens/chat")],
            true,
            "html { filter: invert(1); }",
        )),
        "/array" => Some(html_page(
            "/array/screens/nav",
            &[("bad", "/array/screens/bad")],
            true,
            "",
        )),
        "/unwired" => Some(html_page(
            "/unwired/screens/nav",
            &[("chat", "/healthy/screens/chat")],
            false,
            "",
        )),
        "/collapsed" => Some(html_page(
            "/collapsed/screens/nav",
            &[("dlg", "/collapsed/screens/dlg")],
            true,
            collapse_css,
        )),
        "/notfound" => Some(html_page(
            "/notfound/screens/nav",
            &[("missing", "/notfound/screens/missing")],
            true,
            "",
        )),
        "/schema-bad" => Some(html_page(
            "/schema-bad/screens/nav",
            &[("home", "/schema-bad/screens/home")],
            true,
            "",
        )),
        _ => None,
    }
}

fn route_nav(path: &str) -> Option<(&'static str, &'static str, Vec<u8>)> {
    match path {
        "/healthy/screens/nav" => Some(nav_screen(
            "nav-s",
            &[("Inbox", "inbox", "#inbox"), ("Chat", "chat", "#chat")],
        )),
        "/array/screens/nav" => Some(nav_screen("nav-a", &[("Bad", "inbox", "#bad")])),
        "/unwired/screens/nav" => Some(nav_screen("nav-u", &[("Chat", "chat", "#chat")])),
        "/collapsed/screens/nav" => Some(nav_screen("nav-c", &[("Dialog", "grid", "#dlg")])),
        "/notfound/screens/nav" => Some(nav_screen("nav-n", &[("Missing", "inbox", "#missing")])),
        "/schema-bad/screens/nav" => Some(nav_screen("nav-sb", &[("Home", "inbox", "#home")])),
        _ => None,
    }
}

fn route_screen(path: &str) -> Option<(&'static str, &'static str, Vec<u8>)> {
    if let Some(nav) = route_nav(path) {
        return Some(nav);
    }
    match path {
        "/healthy/screens/inbox" => Some(json_ok(&json!({
            "type": "screen",
            "id": "inbox",
            "title": "Inbox",
            "blocks": [{
                "type": "list",
                "id": "items",
                "rows": [{ "type": "row", "id": "r1", "title": "First item", "tap": { "sheet": "/healthy/screens/detail/1" } }]
            }]
        }))),
        "/healthy/screens/detail/1" => Some(json_ok(&json!({
            "type": "sheet",
            "id": "det-1",
            "title": "Item detail",
            "blocks": [{ "type": "text", "id": "t1", "markdown": "Healthy detail body." }]
        }))),
        "/healthy/screens/chat" => Some(json_ok(&json!({
            "type": "screen",
            "id": "chat",
            "title": "Chat",
            "blocks": [{ "type": "composer", "id": "msg", "action": "send", "placeholder": "Say hi" }]
        }))),
        "/array/screens/bad" => Some(("200 OK", "application/json", b"[{\"id\":1}]".to_vec())),
        "/collapsed/screens/dlg" => Some(json_ok(&json!({
            "type": "screen",
            "id": "dlg-s",
            "title": "Dialog",
            "blocks": [
                { "type": "text", "id": "bg", "markdown": "Behind" },
                { "type": "modal", "id": "m1", "title": "Collapsed", "message": "Should be visible", "blocks": [{ "type": "text", "id": "mt", "markdown": "Body" }] }
            ]
        }))),
        "/schema-bad/screens/home" => Some((
            "200 OK",
            "application/json",
            include_bytes!("../../../fixtures/guard/bad/lint/title-long.json").to_vec(),
        )),
        _ => None,
    }
}

fn handle_conn(conn: &mut TcpStream, blocks_js: &[u8], import_js: &[u8], blocks_css: &[u8]) {
    drop(conn.set_read_timeout(Some(std::time::Duration::from_secs(2))));
    let mut buf = [0u8; 4096];
    let Ok(n) = conn.read(&mut buf) else { return };
    if n == 0 {
        return;
    }
    let req = String::from_utf8_lossy(&buf[..n]);
    let raw_path = req
        .lines()
        .next()
        .and_then(|l| l.split_whitespace().nth(1))
        .unwrap_or("/");
    let path = raw_path.split('?').next().unwrap_or("/");
    let (status, content_type, body) = match path {
        "/blocks.js" => ("200 OK", "text/javascript; charset=utf-8", blocks_js.to_vec()),
        "/import.js" => ("200 OK", "text/javascript; charset=utf-8", import_js.to_vec()),
        "/blocks.css" => ("200 OK", "text/css; charset=utf-8", blocks_css.to_vec()),
        _ => route_page(path).or_else(|| route_screen(path)).unwrap_or_else(|| {
            (
                "404 Not Found",
                "application/json",
                b"{\"error\":\"not found\"}".to_vec(),
            )
        }),
    };
    let header = format!(
        "HTTP/1.1 {status}\r\nContent-Type: {content_type}\r\nContent-Length: {}\r\nConnection: close\r\n\r\n",
        body.len()
    );
    drop(conn.write_all(header.as_bytes()));
    drop(conn.write_all(&body));
}

pub(crate) fn start_server() -> TestServer {
    let root = repo_root();
    let blocks_js = Arc::new(std::fs::read(root.join("web/dist/blocks.js")).unwrap());
    let import_js = Arc::new(std::fs::read(root.join("web/dist/import.js")).unwrap());
    let blocks_css = Arc::new(std::fs::read(root.join("web/dist/blocks.css")).unwrap());

    let listener = TcpListener::bind("127.0.0.1:0").unwrap();
    let addr = listener.local_addr().unwrap();
    let stop = Arc::new(AtomicBool::new(false));
    let stop_bg = Arc::clone(&stop);

    let handle = thread::spawn(move || {
        for stream in listener.incoming() {
            if stop_bg.load(Ordering::Relaxed) {
                break;
            }
            let Ok(mut conn) = stream else { continue };
            let (js, imp, css) = (Arc::clone(&blocks_js), Arc::clone(&import_js), Arc::clone(&blocks_css));
            thread::spawn(move || handle_conn(&mut conn, &js, &imp, &css));
        }
    });

    TestServer {
        base_url: format!("http://{addr}"),
        stop,
        handle: Some(handle),
    }
}

fn rules_of(report: &Value) -> Vec<String> {
    report["viewports"]
        .as_array()
        .unwrap()
        .iter()
        .flat_map(|vp| vp["routes"].as_array().unwrap())
        .flat_map(|r| r["findings"].as_array().unwrap())
        .map(|f| f["rule"].as_str().unwrap().to_string())
        .collect()
}

fn assert_fails_with(root: &Path, url: &str, expected: &[&str]) {
    let (code, stdout, stderr) = blocks_cmd(root, &["check", "--app", url, "--json"]);
    assert_eq!(code, 1, "url={url}\nstderr: {stderr}\nstdout: {stdout}");
    let rules = rules_of(&serde_json::from_str(&stdout).unwrap());
    for want in expected {
        assert!(rules.iter().any(|r| r == want), "url={url} missing {want} in {rules:?}");
    }
}

#[test]
#[ignore = "requires Playwright WebKit; run sh scripts/web-install.sh then cargo-nextest nextest run -p blocks-cli --run-ignored all"]
fn blocks_check_app_passes_healthy_and_catches_all_broken_fixtures_in_webkit() {
    let srv = start_server();
    let root = repo_root();
    let shots = Path::new(env!("CARGO_TARGET_TMPDIR")).join("app-check-shots");
    drop(std::fs::remove_dir_all(&shots));

    let healthy_url = format!("{}/healthy", srv.base_url);
    let shots_str = shots.to_string_lossy().into_owned();
    let (code, stdout, stderr) = blocks_cmd(
        &root,
        &["check", "--app", &healthy_url, "--json", "--shots", &shots_str],
    );
    assert_eq!(code, 0, "stderr: {stderr}\nstdout: {stdout}");
    let report: Value = serde_json::from_str(&stdout).unwrap();
    assert_eq!(report["pass"], true, "{report}");
    assert_eq!(report["errors"], 0, "{report}");
    assert_eq!(report["viewports"].as_array().unwrap().len(), 2);
    assert!(shots.join("desktop").exists());
    assert!(shots.join("phone").exists());

    assert_fails_with(
        &root,
        &format!("{}/array", srv.base_url),
        &["app/invalid-screen", "app/console-error", "app/pane-error"],
    );
    assert_fails_with(
        &root,
        &format!("{}/unwired", srv.base_url),
        &["app/unwired-upload", "app/console-error"],
    );
    assert_fails_with(&root, &format!("{}/collapsed", srv.base_url), &["app/collapsed-modal"]);
    assert_fails_with(&root, &format!("{}/notfound", srv.base_url), &["app/http-error"]);

    let schema_url = format!("{}/schema-bad", srv.base_url);
    assert_fails_with(&root, &schema_url, &["lint/title-long"]);
    let (code, stdout, stderr) = blocks_cmd(&root, &["check", "--app", &schema_url, "--no-schema"]);
    assert_eq!(code, 0, "stderr: {stderr}\nstdout: {stdout}");
    assert!(stdout.contains("PASS"), "{stdout}");
}
