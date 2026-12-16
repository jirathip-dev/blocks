use std::io::{BufRead, BufReader, Write};
use std::path::{Path, PathBuf};
use std::process::{Child, ChildStdin, ChildStdout, Command, Stdio};

use blocks_core::{theme, Block, Field};
use blocks_guard::guard;
use serde_json::{json, Value};

fn root() -> PathBuf {
    Path::new(env!("CARGO_MANIFEST_DIR")).join("../..")
}

struct McpClient {
    child: Child,
    stdin: ChildStdin,
    stdout: BufReader<ChildStdout>,
    next_id: u64,
}

impl McpClient {
    fn spawn() -> Self {
        let mut child = Command::new(env!("CARGO_BIN_EXE_blocks"))
            .arg("mcp")
            .stdin(Stdio::piped())
            .stdout(Stdio::piped())
            .stderr(Stdio::piped())
            .spawn()
            .unwrap();
        let stdin = child.stdin.take().unwrap();
        let stdout = BufReader::new(child.stdout.take().unwrap());
        Self {
            child,
            stdin,
            stdout,
            next_id: 1,
        }
    }

    fn send_raw(&mut self, line: &str) {
        writeln!(self.stdin, "{line}").unwrap();
        self.stdin.flush().unwrap();
    }

    fn read_resp(&mut self) -> Value {
        let mut line = String::new();
        let n = self.stdout.read_line(&mut line).unwrap();
        assert!(n > 0, "unexpected EOF from blocks mcp");
        serde_json::from_str(line.trim()).unwrap()
    }

    fn request(&mut self, method: &str, params: &Value) -> Value {
        let id = self.next_id;
        self.next_id += 1;
        let req = json!({
            "jsonrpc": "2.0",
            "id": id,
            "method": method,
            "params": params,
        });
        self.send_raw(&req.to_string());
        let resp = self.read_resp();
        assert_eq!(resp["jsonrpc"], "2.0");
        assert_eq!(resp["id"], id);
        resp
    }

    fn notify(&mut self, method: &str, params: &Value) {
        let msg = json!({
            "jsonrpc": "2.0",
            "method": method,
            "params": params,
        });
        self.send_raw(&msg.to_string());
    }

    fn call_tool(&mut self, name: &str, arguments: &Value) -> (bool, Value) {
        let resp = self.request(
            "tools/call",
            &json!({
                "name": name,
                "arguments": arguments,
            }),
        );
        assert!(resp.get("error").is_none(), "unexpected RPC error: {resp}");
        let result = &resp["result"];
        let is_err = result.get("isError").and_then(Value::as_bool).unwrap_or(false);
        let text = result["content"][0]["text"].as_str().unwrap();
        if is_err {
            (true, Value::String(text.to_owned()))
        } else {
            (false, serde_json::from_str(text).unwrap())
        }
    }

    fn call_ok(&mut self, name: &str, arguments: &Value) -> Value {
        let (is_err, val) = self.call_tool(name, arguments);
        assert!(!is_err, "unexpected tool error for {name}: {val}");
        val
    }

    fn close(mut self) -> i32 {
        drop(self.stdin);
        let status = self.child.wait().unwrap();
        status.code().unwrap_or(-1)
    }
}

#[test]
fn mcp_handshake_and_tools_list() {
    let mut mcp = McpClient::spawn();

    let init = mcp.request(
        "initialize",
        &json!({
            "protocolVersion": "2024-11-05",
            "capabilities": {},
            "clientInfo": { "name": "test", "version": "0.1" }
        }),
    );
    assert!(init.get("error").is_none(), "{init}");
    assert_eq!(init["result"]["protocolVersion"], "2024-11-05");
    assert_eq!(init["result"]["serverInfo"]["name"], "blocks");
    assert!(init["result"]["capabilities"]["tools"].is_object());
    assert!(init["result"]["capabilities"]["resources"].is_object());

    mcp.notify("notifications/initialized", &json!({}));

    let ping = mcp.request("ping", &json!({}));
    assert!(ping["result"].is_object(), "{ping}");

    let tools = mcp.request("tools/list", &json!({}));
    let names: Vec<&str> = tools["result"]["tools"]
        .as_array()
        .unwrap()
        .iter()
        .map(|t| t["name"].as_str().unwrap())
        .collect();
    for want in [
        "list_kinds",
        "get_kind",
        "list_theme_axes",
        "list_rules",
        "get_rule",
        "check_screen",
        "inventory_screen",
        "check_contract",
        "search_patterns",
        "scaffold_screen",
    ] {
        assert!(names.contains(&want), "missing tool {want} in {names:?}");
    }
    assert_eq!(mcp.close(), 0);
}

#[test]
fn mcp_resources_and_rpc_error_recovery() {
    let mut mcp = McpClient::spawn();

    let resources = mcp.request("resources/list", &json!({}));
    let uris: Vec<&str> = resources["result"]["resources"]
        .as_array()
        .unwrap()
        .iter()
        .map(|r| r["uri"].as_str().unwrap())
        .collect();
    assert!(uris.contains(&"blocks://skill/SKILL.md"));
    assert!(uris.contains(&"blocks://skill/rules.md"));
    assert!(uris.contains(&"blocks://skill/rules/dense-screens.md"));
    assert!(uris.contains(&"blocks://schema/blocks.schema.json"));
    assert!(uris.contains(&"blocks://theme/looks.json"));

    let read = mcp.request("resources/read", &json!({ "uri": "blocks://skill/SKILL.md" }));
    let skill_text = read["result"]["contents"][0]["text"].as_str().unwrap();
    assert!(skill_text.contains("blocks mcp"), "{skill_text}");
    assert!(
        skill_text.contains("  \"mcpServers\": {\n    \"blocks\": {"),
        "expected indented MCP JSON snippet in SKILL.md"
    );

    let missing_res = mcp.request("resources/read", &json!({ "uri": "blocks://skill/missing.md" }));
    assert_eq!(missing_res["error"]["code"], -32002);

    let unknown_method = mcp.request("unknown/method", &json!({}));
    assert_eq!(unknown_method["error"]["code"], -32601);

    let notif_with_id = mcp.request("notifications/initialized", &json!({}));
    assert_eq!(notif_with_id["error"]["code"], -32601);

    mcp.send_raw("{not valid json");
    let parse_err = mcp.read_resp();
    assert_eq!(parse_err["error"]["code"], -32700);

    mcp.send_raw(r#"{"jsonrpc":"2.0","id":99}"#);
    let invalid_req = mcp.read_resp();
    assert_eq!(invalid_req["id"], 99);
    assert_eq!(invalid_req["error"]["code"], -32600);

    mcp.send_raw(r#"{"id":100,"method":"ping"}"#);
    let no_version = mcp.read_resp();
    assert_eq!(no_version["id"], 100);
    assert_eq!(no_version["error"]["code"], -32600);

    mcp.send_raw(r#"{"jsonrpc":"2.0","id":null,"method":"ping"}"#);
    let null_id_resp = mcp.read_resp();
    assert_eq!(null_id_resp["id"], Value::Null);
    assert!(null_id_resp["result"].is_object(), "{null_id_resp}");

    let after = mcp.request("ping", &json!({}));
    assert!(after["result"].is_object());
    assert_eq!(mcp.close(), 0);
}

fn setter_names(kind: &Value, ctor_idx: usize) -> Vec<&str> {
    kind["rust_constructors"][ctor_idx]["setters"]
        .as_array()
        .unwrap()
        .iter()
        .map(|s| s["name"].as_str().unwrap())
        .collect()
}

#[test]
fn mcp_list_kinds_reflects_live_registry() {
    let mut mcp = McpClient::spawn();

    let all_kinds = mcp.call_ok("list_kinds", &json!({}));
    assert_eq!(
        usize::try_from(all_kinds["field_count"].as_u64().unwrap()).unwrap(),
        Field::TYPES.len()
    );
    let list = all_kinds["kinds"].as_array().unwrap();
    assert!(list.iter().any(|k| k["name"] == "card" && k["group"] == "block"));
    for field_ty in Field::TYPES {
        assert!(
            list.iter().any(|k| k["name"] == *field_ty && k["group"] == "field"),
            "missing field type {field_ty}"
        );
    }

    let with_retired = mcp.call_ok("list_kinds", &json!({ "include_retired": true }));
    assert_eq!(
        usize::try_from(with_retired["block_count"].as_u64().unwrap()).unwrap(),
        Block::KINDS.len()
    );
    assert_eq!(mcp.close(), 0);
}

#[test]
fn mcp_get_kind_block_builders_and_schema() {
    let mut mcp = McpClient::spawn();

    let card = mcp.call_ok("get_kind", &json!({ "name": "card" }));
    assert_eq!(card["group"], "block");
    assert_eq!(card["rust_type"], "Card");
    assert!(card["rust_builder"].as_str().unwrap().starts_with("Block::Card("));
    assert!(card["schema"]["$defs"]["Card"]["properties"].is_object());
    assert_eq!(card["example"]["type"], "card");
    assert!(card["renderer_notes"].as_str().unwrap().contains("The tree it draws"));

    let form = mcp.call_ok("get_kind", &json!({ "name": "form" }));
    assert!(form["rust_builder"].as_str().unwrap().contains("Form::new(fields)"));
    let form_setters = setter_names(&form, 0);
    assert!(form_setters.contains(&"next"), "{form_setters:?}");
    assert!(!form_setters.contains(&"more"), "{form_setters:?}");

    let row = mcp.call_ok("get_kind", &json!({ "name": "row" }));
    assert!(row["rust_builder"].as_str().unwrap().contains("Row::new(title)"));

    let composer = mcp.call_ok("get_kind", &json!({ "name": "composer" }));
    let composer_setters = setter_names(&composer, 0);
    assert!(composer_setters.contains(&"adds"), "{composer_setters:?}");
    assert!(!composer_setters.contains(&"add"), "{composer_setters:?}");

    let import_kind = mcp.call_ok("get_kind", &json!({ "name": "import" }));
    assert_eq!(import_kind["ts_builder"], "import_(fields: Import)");

    let (is_err, bad_kind) = mcp.call_tool("get_kind", &json!({ "name": "nonexistent-kind" }));
    assert!(is_err, "{bad_kind}");
    assert_eq!(mcp.close(), 0);
}

#[test]
fn mcp_get_kind_chart_variants_and_nested_defs() {
    let mut mcp = McpClient::spawn();

    let chart = mcp.call_ok("get_kind", &json!({ "name": "chart" }));
    let chart_sig = chart["rust_builder"].as_str().unwrap();
    assert!(!chart_sig.contains("Chart::new"), "{chart_sig}");
    for expected in [
        "Chart::Named(Named::new(title, chart, x, series)",
        "Chart::Plot(Plot::new(title, series)",
        "Chart::Box(Boxplot::new(title, axis, boxes)",
        "Chart::Heat(Heat::new(title, columns, grid)",
    ] {
        assert!(chart_sig.contains(expected), "{chart_sig}");
    }
    assert_eq!(chart["rust_constructors"].as_array().unwrap().len(), 4);
    let chart_defs = chart["schema"]["$defs"].as_object().unwrap();
    for nested in ["AxisScale", "HeatCell", "Lit", "SeriesMark", "Tone"] {
        assert!(chart_defs.contains_key(nested), "missing nested $def {nested}");
    }
    let named_setters = setter_names(&chart, 0);
    assert!(named_setters.contains(&"moves"), "{named_setters:?}");
    assert!(!named_setters.contains(&"move"), "{named_setters:?}");
    assert_eq!(mcp.close(), 0);
}

#[test]
fn mcp_get_kind_field_builders() {
    let mut mcp = McpClient::spawn();

    let text_field = mcp.call_ok("get_kind", &json!({ "name": "text", "group": "field" }));
    assert_eq!(text_field["group"], "field");
    assert_eq!(text_field["rust_type"], "TextField");
    assert!(text_field["rust_builder"].as_str().unwrap().starts_with("Field::Text("));
    assert_eq!(text_field["example"]["type"], "text");
    assert_eq!(text_field["also_available_as"], "block");

    for field_name in ["picker", "toggle"] {
        let field = mcp.call_ok("get_kind", &json!({ "name": field_name }));
        assert_eq!(field["group"], "field");
        let sig = field["rust_builder"].as_str().unwrap();
        assert!(!sig.contains(".as("), "{field_name}: {sig}");
        let setters = setter_names(&field, 0);
        assert!(setters.contains(&"look"), "{field_name}: {setters:?}");
        assert!(!setters.contains(&"as"), "{field_name}: {setters:?}");
    }

    let tick = mcp.call_ok("get_kind", &json!({ "name": "tick" }));
    let tick_setters = setter_names(&tick, 0);
    assert!(tick_setters.contains(&"subtitle"), "{tick_setters:?}");
    assert!(!tick_setters.contains(&"sub"), "{tick_setters:?}");
    assert_eq!(mcp.close(), 0);
}

#[test]
fn mcp_list_theme_axes_exposes_axes_looks_and_tokens() {
    let mut mcp = McpClient::spawn();

    let (is_err, theme_out) = mcp.call_tool("list_theme_axes", &json!({}));
    assert!(!is_err);
    assert_eq!(theme_out["axis_count"].as_u64().unwrap(), 12);
    let axis_names: Vec<&str> = theme_out["axes"]
        .as_array()
        .unwrap()
        .iter()
        .map(|a| a["name"].as_str().unwrap())
        .collect();
    for axis in &theme::AXES {
        assert!(axis_names.contains(&axis.name), "missing axis {}", axis.name);
    }
    let look_names: Vec<&str> = theme_out["curated_looks"]
        .as_array()
        .unwrap()
        .iter()
        .map(|l| l["name"].as_str().unwrap())
        .collect();
    for look in ["default", "paper", "terminal", "playful", "clean"] {
        assert!(look_names.contains(&look), "missing look {look}");
    }
    let tokens: Vec<&str> = theme_out["colour_tokens"]
        .as_array()
        .unwrap()
        .iter()
        .map(|t| t["token"].as_str().unwrap())
        .collect();
    for tok in ["--bg", "--card", "--fg", "--mute", "--line", "--edge", "--l"] {
        assert!(tokens.contains(&tok), "missing token {tok}");
    }
    assert_eq!(tokens.len(), 19);
    assert_eq!(mcp.close(), 0);
}

#[test]
fn mcp_rules_and_search_patterns() {
    let mut mcp = McpClient::spawn();

    let (is_err, all_rules) = mcp.call_tool("list_rules", &json!({}));
    assert!(!is_err);
    assert_eq!(all_rules["guard_version"].as_u64().unwrap(), u64::from(guard::VERSION));
    assert_eq!(
        usize::try_from(all_rules["count"].as_u64().unwrap()).unwrap(),
        guard::RULES.len()
    );
    for r in all_rules["rules"].as_array().unwrap() {
        let id = r["id"].as_str().unwrap();
        let expected_cat = id.split('/').next().unwrap();
        assert_eq!(r["category"].as_str().unwrap(), expected_cat, "rule {id}");
    }

    for cat in ["render", "theme", "nav", "chips", "shell"] {
        let (is_err, filtered) = mcp.call_tool("list_rules", &json!({ "category": cat }));
        assert!(!is_err);
        assert!(
            filtered["count"].as_u64().unwrap() > 0,
            "expected rules for category {cat}"
        );
        assert!(filtered["rules"]
            .as_array()
            .unwrap()
            .iter()
            .all(|r| r["id"].as_str().unwrap().starts_with(&format!("{cat}/"))));
    }

    let (is_err, rule_detail) = mcp.call_tool("get_rule", &json!({ "id": "lint/destructive-unconfirmed" }));
    assert!(!is_err);
    assert_eq!(rule_detail["id"], "lint/destructive-unconfirmed");
    assert_eq!(rule_detail["severity"], "error");
    assert_eq!(
        rule_detail["skill_ref"],
        "skill/blocks/rules.md#lint/destructive-unconfirmed"
    );
    assert!(rule_detail["examples"].as_str().unwrap().contains("Incorrect:"));

    let (is_err, miss_rule) = mcp.call_tool("get_rule", &json!({ "id": "destructive-unconfirmed" }));
    assert!(is_err);
    assert!(miss_rule.as_str().unwrap().contains("lint/destructive-unconfirmed"));

    let (is_err, pattern_hits) = mcp.call_tool("search_patterns", &json!({ "query": "destructive", "scope": "rules" }));
    assert!(!is_err);
    assert!(pattern_hits["hits"]
        .as_array()
        .unwrap()
        .iter()
        .any(|h| h["title"] == "lint/destructive-unconfirmed"));

    let (is_err, example_hits) = mcp.call_tool("search_patterns", &json!({ "query": "queue", "scope": "examples" }));
    assert!(!is_err);
    assert!(example_hits["hits"]
        .as_array()
        .unwrap()
        .iter()
        .any(|h| h["path"] == "skill/blocks/examples/ok-queue.md"));

    let (is_err, bad_scope) = mcp.call_tool("search_patterns", &json!({ "query": "queue", "scope": "bogus" }));
    assert!(is_err, "{bad_scope}");
    let bad_scope_msg = bad_scope.as_str().unwrap();
    for valid in ["all", "rules", "examples", "kinds", "evals"] {
        assert!(bad_scope_msg.contains(valid), "{bad_scope_msg}");
    }

    assert_eq!(mcp.close(), 0);
}

#[test]
fn mcp_check_screen_passing_and_failing_payloads() {
    let mut mcp = McpClient::spawn();

    let ok_screen = std::fs::read_to_string(root().join("fixtures/guard/ok/ok-queue.json")).unwrap();
    let (is_err, ok_res) = mcp.call_tool("check_screen", &json!({ "screen": ok_screen, "look": "clean" }));
    assert!(!is_err);
    assert_eq!(ok_res["pass"], true, "{ok_res}");
    assert_eq!(ok_res["errors"], 0);
    assert_eq!(ok_res["look"]["valid"], true);
    assert_eq!(ok_res["look"]["resolved"], "curated:clean");

    let bad_screen =
        std::fs::read_to_string(root().join("fixtures/guard/bad/lint/destructive-unconfirmed.json")).unwrap();
    let (is_err, bad_res) = mcp.call_tool("check_screen", &json!({ "screen": bad_screen }));
    assert!(!is_err);
    assert_eq!(bad_res["pass"], false, "{bad_res}");
    assert!(bad_res["errors"].as_u64().unwrap() >= 1);
    let finding = bad_res["findings"]
        .as_array()
        .unwrap()
        .iter()
        .find(|f| f["rule"] == "lint/destructive-unconfirmed")
        .expect("expected lint/destructive-unconfirmed finding");
    assert_eq!(
        finding["skill_ref"],
        "skill/blocks/rules.md#lint/destructive-unconfirmed"
    );

    let (is_err, bad_layout) = mcp.call_tool(
        "check_screen",
        &json!({
            "screen": ok_screen,
            "layout": r#"{"format": 99, "root": {"type": "nav"}}"#,
            "look": "no-such-look"
        }),
    );
    assert!(!is_err);
    assert_eq!(bad_layout["pass"], false);
    assert_eq!(bad_layout["layout"]["valid"], false);
    assert_eq!(bad_layout["look"]["valid"], false);

    assert_eq!(mcp.close(), 0);
}

fn contract_before_screen() -> Value {
    json!({
        "type": "screen",
        "id": "orders",
        "blocks": [
            { "type": "button", "id": "b1", "label": "Save", "action": "save" },
            { "type": "button", "id": "b2", "label": "Delete", "action": "delete_item", "tone": "danger", "confirm": { "title": "Delete?", "ok": "Delete" } },
            { "type": "stat", "id": "st1", "label": "Total", "value": "$100" }
        ]
    })
}

#[test]
fn mcp_inventory_and_check_contract_relocation_and_loss() {
    let mut mcp = McpClient::spawn();
    let inv = mcp.call_ok(
        "inventory_screen",
        &json!({ "screen": contract_before_screen(), "source": "orders.json" }),
    );
    assert_eq!(inv["sources"], json!(["orders.json"]));
    assert_eq!(inv["actions"].as_array().unwrap().len(), 2);

    let relocated_screen = json!({
        "type": "screen",
        "id": "orders",
        "blocks": [
            {
                "type": "toolbar",
                "id": "tb",
                "primary": [{ "type": "button", "id": "b1", "label": "Save", "action": "save" }],
                "overflow": [{ "label": "Delete", "action": "delete_item", "destructive": true, "confirm": { "title": "Delete?", "ok": "Delete" } }]
            },
            {
                "type": "description-list",
                "id": "dl",
                "items": [{ "key": "total", "label": "Total", "value": "$100" }]
            }
        ]
    });
    let pass_res = mcp.call_ok("check_contract", &json!({ "before": inv, "screen": relocated_screen }));
    assert_eq!(pass_res["pass"], true, "{pass_res}");
    assert!(pass_res["relocated"].as_array().unwrap().len() >= 2, "{pass_res}");

    let broken_screen = json!({
        "type": "screen",
        "id": "orders",
        "blocks": [{ "type": "button", "id": "b1", "label": "Save", "action": "save" }]
    });
    let fail_res = mcp.call_ok("check_contract", &json!({ "before": inv, "screen": broken_screen }));
    assert_eq!(fail_res["pass"], false, "{fail_res}");
    let rules: Vec<&str> = fail_res["findings"]
        .as_array()
        .unwrap()
        .iter()
        .map(|f| f["rule"].as_str().unwrap())
        .collect();
    assert!(rules.contains(&"contract/missing-action"), "{rules:?}");
    assert!(rules.contains(&"contract/missing-data"), "{rules:?}");
    assert_eq!(mcp.close(), 0);
}

#[test]
fn mcp_check_contract_waivers_and_inline_rejection() {
    let mut mcp = McpClient::spawn();
    let inv = mcp.call_ok(
        "inventory_screen",
        &json!({ "screen": contract_before_screen(), "source": "orders.json" }),
    );
    let broken_screen = json!({
        "type": "screen",
        "id": "orders",
        "blocks": [{ "type": "button", "id": "b1", "label": "Save", "action": "save" }]
    });
    let waived_res = mcp.call_ok(
        "check_contract",
        &json!({
            "before": inv,
            "screen": broken_screen,
            "waivers": {
                "waivers": [
                    { "rule": "contract/missing-action", "target": "delete_item", "reason": "Moved to admin" },
                    { "rule": "contract/missing-data", "target": "Total", "reason": "Shown in summary bar" }
                ]
            }
        }),
    );
    assert_eq!(waived_res["pass"], true, "{waived_res}");
    assert_eq!(waived_res["waived"].as_array().unwrap().len(), 2);

    let (is_err, bad_waiver) = mcp.call_tool(
        "check_contract",
        &json!({
            "before": inv,
            "screen": broken_screen,
            "waivers": { "waivers": [{ "rule": "contract/missing-action", "target": "delete_item", "reason": " " }] }
        }),
    );
    assert!(is_err, "{bad_waiver}");

    let inline_res = mcp.call_ok(
        "check_contract",
        &json!({
            "before": inv,
            "screen": { "type": "screen", "id": "orders", "contractWaiver": "skip", "blocks": [] }
        }),
    );
    assert_eq!(inline_res["pass"], false);
    assert!(inline_res["findings"]
        .as_array()
        .unwrap()
        .iter()
        .any(|f| f["rule"] == "guard/no-inline-waiver"));
    assert_eq!(mcp.close(), 0);
}

#[test]
fn mcp_check_contract_jsonc_comment_waiver_and_valid_json_urls() {
    let mut mcp = McpClient::spawn();
    let inv = mcp.call_ok(
        "inventory_screen",
        &json!({ "screen": contract_before_screen(), "source": "orders.json" }),
    );
    let jsonc = "// blocks-ignore contract/missing-action\n{\"type\":\"screen\",\"id\":\"orders\",\"blocks\":[]}";
    let comment_res = mcp.call_ok("check_contract", &json!({ "before": inv, "screen": jsonc }));
    assert_eq!(comment_res["pass"], false, "{comment_res}");
    assert_eq!(comment_res["findings"].as_array().unwrap().len(), 1, "{comment_res}");
    assert_eq!(comment_res["findings"][0]["rule"], "guard/no-inline-waiver");

    let valid_with_url = serde_json::to_string(&json!({
        "type": "screen",
        "id": "orders",
        "state": { "doc": "https://example.com/blocks-ignore" },
        "blocks": [
            { "type": "button", "id": "b1", "label": "Save", "action": "save" },
            { "type": "button", "id": "b2", "label": "Delete", "action": "delete_item", "tone": "danger", "confirm": { "title": "Delete?", "ok": "Delete" } },
            { "type": "stat", "id": "st1", "label": "Total", "value": "$100" }
        ]
    }))
    .unwrap();
    let ok_res = mcp.call_ok("check_contract", &json!({ "before": inv, "screen": valid_with_url }));
    assert_eq!(ok_res["pass"], true, "{ok_res}");
    assert_eq!(ok_res["findings"].as_array().unwrap().len(), 0, "{ok_res}");

    let (non_object_err, _) = mcp.call_tool("inventory_screen", &json!({ "screen": [1, "bad"] }));
    assert!(non_object_err);
    let (wrong_kind_err, _) = mcp.call_tool("inventory_screen", &json!({ "screen": [{ "type": "button" }] }));
    assert!(wrong_kind_err);
    assert_eq!(mcp.close(), 0);
}

#[test]
fn mcp_check_screen_emits_fix_patch_for_auto_fixable_findings() {
    let mut mcp = McpClient::spawn();

    let screen = json!({
        "type": "screen",
        "id": "s",
        "title": "A screen title that is deliberately far longer than sixty characters total",
        "blocks": [
            {
                "type": "card",
                "id": "c",
                "title": "Deploy",
                "blocks": [
                    {
                        "type": "card",
                        "id": "step",
                        "title": "Test",
                        "subtitle": "passed"
                    }
                ],
                "buttons": [
                    { "type": "button", "id": "ship", "label": "Ship", "action": "ship", "style": "primary" },
                    { "type": "button", "id": "stage", "label": "Stage", "action": "stage", "style": "primary" }
                ]
            },
            {
                "type": "section",
                "id": "wrap",
                "blocks": [{ "type": "text", "id": "note", "markdown": "Body." }]
            },
            {
                "type": "sidebar",
                "id": "side",
                "groups": [{ "links": [{ "label": "Home", "href": "#home" }] }]
            }
        ]
    });

    let res = mcp.call_ok("check_screen", &json!({ "screen": screen }));
    assert_eq!(res["pass"], false, "{res}");
    let findings = res["findings"].as_array().unwrap();
    for rule in ["lint/primary-twice", "card/nested", "lint/nesting", "lint/old-kind"] {
        let hit = findings
            .iter()
            .find(|f| f["rule"] == rule)
            .unwrap_or_else(|| panic!("missing {rule} in {res}"));
        let patch = hit
            .get("fix_patch")
            .unwrap_or_else(|| panic!("missing fix_patch for {rule}: {hit}"));
        assert!(patch["summary"].as_str().is_some_and(|s| !s.is_empty()), "{patch}");
        assert!(patch["diff"].as_str().is_some_and(|s| s.contains("--- a/")), "{patch}");
    }
    let long_title = findings
        .iter()
        .find(|f| f["rule"] == "lint/title-long")
        .expect("missing lint/title-long");
    assert!(long_title.get("fix_patch").is_none(), "{long_title}");

    assert_eq!(mcp.close(), 0);
}

#[test]
fn mcp_rejects_extra_args() {
    let out = Command::new(env!("CARGO_BIN_EXE_blocks"))
        .args(["mcp", "--unexpected"])
        .output()
        .unwrap();
    assert_eq!(out.status.code(), Some(2));
}

#[test]
fn mcp_scaffold_screen_lists_generates_and_passes_check_screen() {
    let mut mcp = McpClient::spawn();
    let expected = [
        "ops-dashboard",
        "dense-table-crud",
        "master-detail",
        "settings-form",
        "approval-detail",
        "agent-chat",
    ];

    let listed = mcp.call_ok("scaffold_screen", &json!({ "list": true }));
    assert_eq!(listed["count"], 6, "{listed}");
    let names: Vec<&str> = listed["archetypes"]
        .as_array()
        .unwrap()
        .iter()
        .map(|a| a["name"].as_str().unwrap())
        .collect();
    for arch in expected {
        assert!(names.contains(&arch), "missing {arch} in {names:?}");
    }

    let default_list = mcp.call_ok("scaffold_screen", &json!({}));
    assert_eq!(default_list["count"], 6);

    for arch in expected {
        let out = mcp.call_ok("scaffold_screen", &json!({ "archetype": arch }));
        assert_eq!(out["archetype"], arch);
        assert_eq!(out["screen"]["type"], "screen");
        assert_eq!(out["screen"]["id"], arch);
        let checked = mcp.call_ok("check_screen", &json!({ "screen": out["screen"] }));
        assert_eq!(checked["pass"], true, "{arch}: {checked}");
        assert_eq!(checked["errors"], 0, "{arch}: {checked}");
        assert_eq!(checked["warnings"], 0, "{arch}: {checked}");
        assert_eq!(checked["findings"].as_array().unwrap().len(), 0, "{arch}: {checked}");
    }

    let custom = mcp.call_ok(
        "scaffold_screen",
        &json!({ "archetype": "approval-detail", "title": "PO #990 approval" }),
    );
    assert_eq!(custom["title"], "PO #990 approval");
    assert_eq!(custom["screen"]["title"], "PO #990 approval");

    let (is_err, bad) = mcp.call_tool("scaffold_screen", &json!({ "archetype": "unknown-arch" }));
    assert!(is_err, "{bad}");
    assert!(bad.as_str().unwrap().contains("ops-dashboard"), "{bad}");

    assert_eq!(mcp.close(), 0);
}
