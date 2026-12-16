mod catalog;
mod guard;

use std::collections::BTreeMap;
use std::io::{BufRead, Write};
use std::path::Path;

use serde::Serialize;
use serde_json::{Map, Value};

use crate::common::scaffold;
use crate::gen::skill as gen;

const DEFAULT_PROTOCOL: &str = "2024-11-05";
const SUPPORTED_PROTOCOLS: [&str; 3] = ["2024-11-05", "2025-03-26", "2025-06-18"];
const ERR_PARSE: i32 = -32700;
const ERR_INVALID_REQUEST: i32 = -32600;
const ERR_METHOD_NOT_FOUND: i32 = -32601;
const ERR_INVALID_PARAMS: i32 = -32602;
const ERR_RESOURCE_NOT_FOUND: i32 = -32002;

#[derive(Serialize)]
struct Response {
    jsonrpc: &'static str,
    id: Value,
    #[serde(skip_serializing_if = "Option::is_none")]
    result: Option<Value>,
    #[serde(skip_serializing_if = "Option::is_none")]
    error: Option<RpcError>,
}

#[derive(Serialize)]
struct RpcError {
    code: i32,
    message: String,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct InitializeResult {
    protocol_version: String,
    capabilities: ServerCapabilities,
    server_info: ServerInfo,
    instructions: &'static str,
}

#[derive(Serialize)]
struct ServerCapabilities {
    tools: EmptyObj,
    resources: EmptyObj,
}

#[derive(Serialize)]
struct EmptyObj {}

#[derive(Serialize)]
struct ServerInfo {
    name: &'static str,
    version: &'static str,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct ToolDef {
    name: &'static str,
    description: &'static str,
    input_schema: InputSchema,
}

#[derive(Serialize)]
struct InputSchema {
    #[serde(rename = "type")]
    kind: &'static str,
    properties: BTreeMap<&'static str, PropSchema>,
    #[serde(skip_serializing_if = "Vec::is_empty")]
    required: Vec<&'static str>,
}

#[derive(Serialize)]
struct PropSchema {
    #[serde(rename = "type")]
    kind: Value,
    description: &'static str,
    #[serde(skip_serializing_if = "Option::is_none")]
    items: Option<Box<PropSchema>>,
}

#[derive(Serialize)]
struct ListToolsResult {
    tools: Vec<ToolDef>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct CallToolResult {
    content: Vec<TextContent>,
    #[serde(skip_serializing_if = "Option::is_none")]
    is_error: Option<bool>,
}

#[derive(Serialize)]
struct TextContent {
    #[serde(rename = "type")]
    kind: &'static str,
    text: String,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct ResourceDef {
    uri: String,
    name: String,
    description: String,
    mime_type: &'static str,
}

#[derive(Serialize)]
struct ListResourcesResult {
    resources: Vec<ResourceDef>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct ResourceContent {
    uri: String,
    mime_type: &'static str,
    text: String,
}

#[derive(Serialize)]
struct ReadResourceResult {
    contents: Vec<ResourceContent>,
}

pub(super) fn usage() -> String {
    "blocks mcp".into()
}

pub(super) fn run(args: &[String]) -> Result<bool, String> {
    if !args.is_empty() {
        return Err(format!("blocks mcp takes no arguments; usage: {}", usage()));
    }
    let stdin = std::io::stdin();
    let stdout = std::io::stdout();
    serve(stdin.lock(), stdout.lock())?;
    Ok(true)
}

fn serve<R: BufRead, W: Write>(mut reader: R, mut writer: W) -> Result<(), String> {
    let mut line = String::new();
    loop {
        line.clear();
        let read = reader.read_line(&mut line).map_err(|e| format!("stdin: {e}"))?;
        if read == 0 {
            break;
        }
        let trimmed = line.trim();
        if trimmed.is_empty() {
            continue;
        }
        if let Some(resp) = handle_line(trimmed) {
            let encoded = serde_json::to_string(&resp).map_err(|e| e.to_string())?;
            writeln!(writer, "{encoded}").map_err(|e| format!("stdout: {e}"))?;
            writer.flush().map_err(|e| format!("stdout: {e}"))?;
        }
    }
    Ok(())
}

fn handle_line(line: &str) -> Option<Response> {
    let value: Value = match serde_json::from_str(line) {
        Ok(v) => v,
        Err(e) => return Some(err_resp(Value::Null, ERR_PARSE, format!("parse error: {e}"))),
    };
    let Some(map) = value.as_object() else {
        return Some(err_resp(
            Value::Null,
            ERR_INVALID_REQUEST,
            "invalid request: expected JSON object".to_owned(),
        ));
    };
    let id = match map.get("id") {
        None => None,
        Some(v @ (Value::String(_) | Value::Number(_) | Value::Null)) => Some(v.clone()),
        Some(_) => {
            return Some(err_resp(
                Value::Null,
                ERR_INVALID_REQUEST,
                "invalid request: `id` must be a string, number, or null".to_owned(),
            ));
        }
    };
    let resp_id = id.clone().unwrap_or(Value::Null);
    if map.get("jsonrpc").and_then(Value::as_str) != Some("2.0") {
        return Some(err_resp(
            resp_id,
            ERR_INVALID_REQUEST,
            "invalid request: `jsonrpc` must be \"2.0\"".to_owned(),
        ));
    }
    let Some(method) = map.get("method").and_then(Value::as_str).filter(|m| !m.is_empty()) else {
        return Some(err_resp(
            resp_id,
            ERR_INVALID_REQUEST,
            "invalid request: missing string `method`".to_owned(),
        ));
    };
    let id = id?;
    let params = map.get("params").unwrap_or(&Value::Null);
    match dispatch(method, params) {
        Ok(result) => Some(Response {
            jsonrpc: "2.0",
            id,
            result: Some(result),
            error: None,
        }),
        Err((code, message)) => Some(err_resp(id, code, message)),
    }
}

fn err_resp(id: Value, code: i32, message: String) -> Response {
    Response {
        jsonrpc: "2.0",
        id,
        result: None,
        error: Some(RpcError { code, message }),
    }
}

fn to_val<T: Serialize>(value: &T) -> Result<Value, (i32, String)> {
    serde_json::to_value(value).map_err(|e| (ERR_INVALID_REQUEST, e.to_string()))
}

fn skill_mime(path: &str) -> &'static str {
    if Path::new(path)
        .extension()
        .is_some_and(|ext| ext.eq_ignore_ascii_case("json"))
    {
        "application/json"
    } else {
        "text/markdown"
    }
}

fn dispatch(method: &str, params: &Value) -> Result<Value, (i32, String)> {
    match method {
        "initialize" => initialize(params),
        "ping" => to_val(&EmptyObj {}),
        "tools/list" => to_val(&ListToolsResult { tools: tool_defs() }),
        "tools/call" => call_tool(params),
        "resources/list" => to_val(&ListResourcesResult {
            resources: resource_defs(),
        }),
        "resources/read" => read_resource(params),
        other => Err((ERR_METHOD_NOT_FOUND, format!("method not found: `{other}`"))),
    }
}

fn initialize(params: &Value) -> Result<Value, (i32, String)> {
    let requested = params.get("protocolVersion").and_then(Value::as_str);
    let version = requested
        .filter(|v| SUPPORTED_PROTOCOLS.contains(v))
        .unwrap_or(DEFAULT_PROTOCOL);
    to_val(&InitializeResult {
        protocol_version: version.to_owned(),
        capabilities: ServerCapabilities {
            tools: EmptyObj {},
            resources: EmptyObj {},
        },
        server_info: ServerInfo {
            name: "blocks",
            version: env!("CARGO_PKG_VERSION"),
        },
        instructions: "Use list_kinds and get_kind to inspect Blocks' compiled block and field catalog, \
                       list_theme_axes for style axes and CSS tokens, list_rules/get_rule for guard rules, \
                       search_patterns for examples and anti-patterns, scaffold_screen for 0-finding starter screens, \
                       check_screen to lint a Screen JSON, and inventory_screen/check_contract for zero-loss refactor parity checks.",
    })
}

fn call_tool(params: &Value) -> Result<Value, (i32, String)> {
    let name = params
        .get("name")
        .and_then(Value::as_str)
        .ok_or_else(|| (ERR_INVALID_PARAMS, "tools/call requires string `name`".to_owned()))?;
    let empty = Map::new();
    let args = params.get("arguments").and_then(Value::as_object).unwrap_or(&empty);
    let outcome = match name {
        "list_kinds" => catalog::list_kinds(args),
        "get_kind" => catalog::get_kind(args),
        "list_theme_axes" => catalog::list_theme_axes(args),
        "list_rules" => guard::list_rules(args),
        "get_rule" => guard::get_rule(args),
        "check_screen" => guard::check_screen(args),
        "inventory_screen" => guard::inventory_screen(args),
        "check_contract" => guard::check_contract(args),
        "search_patterns" => guard::search_patterns(args),
        "scaffold_screen" => scaffold::mcp_scaffold_screen(args),
        other => return Err((ERR_INVALID_PARAMS, format!("unknown tool `{other}`"))),
    };
    let result = match outcome {
        Ok(payload) => CallToolResult {
            content: vec![TextContent {
                kind: "text",
                text: serde_json::to_string_pretty(&payload).map_err(|e| (ERR_INVALID_REQUEST, e.to_string()))?,
            }],
            is_error: None,
        },
        Err(msg) => CallToolResult {
            content: vec![TextContent {
                kind: "text",
                text: msg,
            }],
            is_error: Some(true),
        },
    };
    to_val(&result)
}

fn resource_defs() -> Vec<ResourceDef> {
    let mut out: Vec<ResourceDef> = gen::PATHS
        .iter()
        .map(|path| ResourceDef {
            uri: format!("blocks://skill/{path}"),
            name: (*path).to_owned(),
            description: format!("Embedded Blocks skill document: skill/blocks/{path}"),
            mime_type: skill_mime(path),
        })
        .collect();
    out.push(ResourceDef {
        uri: "blocks://schema/blocks.schema.json".to_owned(),
        name: "blocks.schema.json".to_owned(),
        description: "Compiled Blocks JSON Schema".to_owned(),
        mime_type: "application/json",
    });
    out.push(ResourceDef {
        uri: "blocks://theme/looks.json".to_owned(),
        name: "looks.json".to_owned(),
        description: "Curated Blocks looks (styles and colour schemes)".to_owned(),
        mime_type: "application/json",
    });
    out
}

fn read_resource(params: &Value) -> Result<Value, (i32, String)> {
    let uri = params
        .get("uri")
        .and_then(Value::as_str)
        .ok_or_else(|| (ERR_INVALID_PARAMS, "resources/read requires string `uri`".to_owned()))?;
    let (mime_type, text) = if uri == "blocks://schema/blocks.schema.json" {
        ("application/json", gen::SCHEMA.to_owned())
    } else if uri == "blocks://theme/looks.json" {
        ("application/json", gen::LOOKS.to_owned())
    } else if let Some(rel) = uri.strip_prefix("blocks://skill/") {
        let (_, body) = gen::PATHS
            .iter()
            .zip(gen::TEXTS)
            .find(|(p, _)| **p == rel)
            .ok_or_else(|| (ERR_RESOURCE_NOT_FOUND, format!("resource not found: `{uri}`")))?;
        (skill_mime(rel), (*body).to_owned())
    } else {
        return Err((ERR_RESOURCE_NOT_FOUND, format!("resource not found: `{uri}`")));
    };
    to_val(&ReadResourceResult {
        contents: vec![ResourceContent {
            uri: uri.to_owned(),
            mime_type,
            text,
        }],
    })
}

fn prop(kind: &str, description: &'static str) -> PropSchema {
    PropSchema {
        kind: Value::String(kind.to_owned()),
        description,
        items: None,
    }
}

fn prop_json_or_str(description: &'static str) -> PropSchema {
    PropSchema {
        kind: Value::Array(vec![
            Value::String("string".to_owned()),
            Value::String("object".to_owned()),
        ]),
        description,
        items: None,
    }
}

fn prop_str_array(description: &'static str) -> PropSchema {
    PropSchema {
        kind: Value::String("array".to_owned()),
        description,
        items: Some(Box::new(prop("string", "string item"))),
    }
}

fn tool_def(
    name: &'static str,
    description: &'static str,
    properties: BTreeMap<&'static str, PropSchema>,
    required: Vec<&'static str>,
) -> ToolDef {
    ToolDef {
        name,
        description,
        input_schema: InputSchema {
            kind: "object",
            properties,
            required,
        },
    }
}

fn prop_screen_arg(description: &'static str) -> PropSchema {
    PropSchema {
        kind: Value::Array(vec![
            Value::String("string".to_owned()),
            Value::String("object".to_owned()),
            Value::String("array".to_owned()),
        ]),
        description,
        items: None,
    }
}

fn tool_defs() -> Vec<ToolDef> {
    let mut defs = catalog_tool_defs();
    defs.extend(guard_tool_defs());
    defs.extend(contract_tool_defs());
    defs.push(scaffold_tool_def());
    defs
}

fn catalog_tool_defs() -> Vec<ToolDef> {
    vec![
        tool_def(
            "list_kinds",
            "List all registered core Blocks block kinds and form field kinds with one-line purpose, category, and key props.",
            BTreeMap::from([
                (
                    "category",
                    prop(
                        "string",
                        "Optional filter: block, field, layout, data, input, navigation, media, feedback, agent, or extension.",
                    ),
                ),
                (
                    "include_retired",
                    prop("boolean", "Include retired legacy kind aliases (default false)."),
                ),
            ]),
            vec![],
        ),
        tool_def(
            "get_kind",
            "Get full JSON Schema, Rust builder signature, canonical JSON example, and renderer notes for a core block kind or field type.",
            BTreeMap::from([
                ("name", prop("string", "Core block kind or field name (e.g. card, row, table, picker, or field:text).")),
                ("group", prop("string", "Optional disambiguator: `block` or `field` (useful for `text` and `secret`).")),
            ]),
            vec!["name"],
        ),
        tool_def(
            "list_theme_axes",
            "List all 12 Blocks style axes, scale/easing/label options, curated looks, and semantic CSS tokens (--bg, --card, --fg, --mute, --line, --edge, --l, etc.).",
            BTreeMap::from([(
                "look",
                prop("string", "Optional curated look name filter (default, paper, terminal, playful, clean)."),
            )]),
            vec![],
        ),
    ]
}

fn guard_tool_defs() -> Vec<ToolDef> {
    vec![
        tool_def(
            "list_rules",
            "List all `blocks check` guard and render rules with severity, rationale, remediation guidance, and skill reference.",
            BTreeMap::from([
                (
                    "category",
                    prop(
                        "string",
                        "Optional rule prefix filter (the segment before '/', e.g. lint, render, css, catalog, guard, explore, theme, nav, chips, shell).",
                    ),
                ),
                ("severity", prop("string", "Optional severity filter: error or warn.")),
            ]),
            vec![],
        ),
        tool_def(
            "get_rule",
            "Get a single `blocks check` rule by ID with severity, rationale, fix guidance, and Incorrect/Correct examples.",
            BTreeMap::from([("id", prop("string", "Rule ID (e.g. lint/destructive-unconfirmed, render/overflow)."))]),
            vec!["id"],
        ),
        tool_def(
            "check_screen",
            "Run `blocks check` guard lint on a Blocks Screen JSON (and optional layout JSON or look), returning structured findings with rule IDs and skill/blocks/ references.",
            BTreeMap::from([
                ("screen", prop_json_or_str("Blocks Screen or Modal JSON string (or object) to check.")),
                ("layout", prop_json_or_str("Optional layout.json string (or object) to validate against layout rules.")),
                ("look", prop_json_or_str("Optional curated look name, LookCode string, or Style/Look JSON to validate.")),
                ("app_kinds", prop_str_array("Optional custom app kind names allowed on this screen.")),
                ("handlers", prop_str_array("Optional list of declared action handler names.")),
                ("placeholders", prop_str_array("Optional list of app placeholder phrases to flag.")),
            ]),
            vec!["screen"],
        ),
        tool_def(
            "search_patterns",
            "Search embedded skill/blocks/ rules, examples, kinds, and evals for composition recipes and anti-patterns.",
            BTreeMap::from([
                ("query", prop("string", "Search query terms (e.g. destructive, queue, table, empty state).")),
                ("scope", prop("string", "Optional scope: all (default), rules, examples, kinds, or evals.")),
                ("limit", prop("integer", "Maximum hits to return (default 10, max 50).")),
            ]),
            vec!["query"],
        ),
    ]
}

fn contract_tool_defs() -> Vec<ToolDef> {
    vec![
        tool_def(
            "inventory_screen",
            "Extract a deterministic, canonical capability & data inventory JSON (actions, fields, data, views) from one or more Blocks Screen/Modal JSON payloads.",
            BTreeMap::from([
                (
                    "screen",
                    prop_screen_arg("Blocks Screen/Modal JSON string, object, or array of screen objects."),
                ),
                (
                    "source",
                    prop("string", "Optional source label recorded in the emitted inventory manifest."),
                ),
            ]),
            vec!["screen"],
        ),
        tool_def(
            "check_contract",
            "Run the Zero-Loss Refactor Contract Gate (`blocks check --contract`) comparing refactored Blocks Screen JSON against a before-inventory manifest, reporting preserved/relocated/waived items and hard errors (`contract/missing-action`, `contract/missing-field`, `contract/missing-data`, `contract/lost-confirm`).",
            BTreeMap::from([
                (
                    "before",
                    prop_json_or_str("Canonical before-refactor inventory JSON string or object produced by `blocks inventory` or `inventory_screen`."),
                ),
                (
                    "screen",
                    prop_screen_arg("Refactored Blocks Screen/Modal JSON string, object, or array of screen objects."),
                ),
                (
                    "waivers",
                    prop_json_or_str("Optional contract waivers JSON string or object (each waiver requires a non-empty `reason`)."),
                ),
            ]),
            vec!["before", "screen"],
        ),
    ]
}

fn scaffold_tool_def() -> ToolDef {
    tool_def(
        "scaffold_screen",
        "List or generate one of the 6 guard-verified starter Blocks Screen JSON archetypes (ops-dashboard, dense-table-crud, master-detail, settings-form, approval-detail, agent-chat).",
        BTreeMap::from([
            (
                "archetype",
                prop(
                    "string",
                    "Archetype name: ops-dashboard, dense-table-crud, master-detail, settings-form, approval-detail, or agent-chat. Omit (or set list: true) to list all archetypes.",
                ),
            ),
            ("title", prop("string", "Optional custom screen title overriding the archetype default.")),
            ("list", prop("boolean", "Set true to list all available archetypes and their summaries.")),
        ]),
        vec![],
    )
}
