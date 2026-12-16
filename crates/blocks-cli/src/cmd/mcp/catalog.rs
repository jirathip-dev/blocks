use std::collections::{BTreeMap, VecDeque};

use blocks_core::theme::{
    self, Easing, LabelCase, LabelRole, LookCode, PerMode, Scheme, SchemeName, Style, AXES, DEFAULT_STYLE,
};
use blocks_core::{
    Block, BuilderCtor, BuilderInfo, CascaderField, CascaderOption, ColourField, DateField, Field, NumberField,
    PickerField, ScanField, SearchField, SecretField, SignatureField, SliderField, TextField, TickField, TimeField,
    ToggleField, UploadField,
};
use blocks_guard::catalog::{self, Card, Part, Slot};
use serde::Serialize;
use serde_json::{Map, Value};

use crate::gen::skill as gen;

const RETIRED: [&str; 7] = ["sheet", "chips", "boxplot", "heat", "plot", "prose", "sidebar"];

#[derive(Serialize)]
struct KindSummary {
    name: String,
    group: &'static str,
    category: &'static str,
    purpose: String,
    required_props: Vec<String>,
    key_props: Vec<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    rust_type: Option<String>,
}

#[derive(Serialize)]
struct ListKindsOut {
    block_count: usize,
    field_count: usize,
    kinds: Vec<KindSummary>,
}

#[derive(Serialize)]
struct RustParamOut {
    name: &'static str,
    ty: String,
}

#[derive(Serialize)]
struct RustBuilderCtorOut {
    signature: String,
    params: Vec<RustParamOut>,
    setters: Vec<RustParamOut>,
}

#[derive(Serialize)]
struct KindDetail {
    name: String,
    group: &'static str,
    category: &'static str,
    rust_type: String,
    rust_builder: String,
    rust_constructors: Vec<RustBuilderCtorOut>,
    #[serde(skip_serializing_if = "Option::is_none")]
    ts_builder: Option<String>,
    description: String,
    required_props: Vec<String>,
    schema: Value,
    #[serde(skip_serializing_if = "Option::is_none")]
    example: Option<Value>,
    renderer_notes: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    also_available_as: Option<&'static str>,
}

#[derive(Serialize)]
struct AxisValueOut {
    value: &'static str,
    css_rules: Vec<String>,
}

#[derive(Serialize)]
struct AxisOut {
    name: &'static str,
    values: Vec<AxisValueOut>,
}

#[derive(Serialize)]
struct ScaleOut {
    name: &'static str,
    css_var: &'static str,
    range: &'static str,
    default: f64,
    notes: &'static str,
}

#[derive(Serialize)]
struct EasingOut {
    name: String,
    curve: &'static str,
}

#[derive(Serialize)]
struct LabelCaseOut {
    name: String,
    css: &'static str,
}

#[derive(Serialize)]
struct ColourTokenOut {
    token: &'static str,
    role: &'static str,
    light: String,
    dark: String,
}

#[derive(Serialize)]
struct StyleTokenOut {
    token: &'static str,
    default: &'static str,
}

#[derive(Serialize)]
struct CuratedLookOut {
    name: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    look_code: Option<String>,
    style: Style,
    schemes: PerMode<Scheme>,
}

#[derive(Serialize)]
struct ThemeAxesOut {
    axis_count: usize,
    axes: Vec<AxisOut>,
    scales: Vec<ScaleOut>,
    easings: Vec<EasingOut>,
    label_roles: Vec<String>,
    label_cases: Vec<LabelCaseOut>,
    curated_looks: Vec<CuratedLookOut>,
    colour_tokens: Vec<ColourTokenOut>,
    style_tokens: Vec<StyleTokenOut>,
}

pub(crate) fn list_kinds(args: &Map<String, Value>) -> Result<Value, String> {
    let filter = args.get("category").and_then(Value::as_str);
    let include_retired = args.get("include_retired").and_then(Value::as_bool).unwrap_or(false);
    let schema = parse_schema()?;
    let mut kinds = Vec::new();
    let mut block_count = 0usize;
    let mut field_count = 0usize;

    for card in catalog::kinds() {
        if !include_retired && RETIRED.contains(&card.kind) {
            continue;
        }
        let cat = block_category(card.kind);
        if matches_filter(filter, "block", cat) {
            block_count += 1;
            kinds.push(summarize_block(card, cat));
        }
    }

    if matches_filter(filter, "field", "field") {
        for field_type in Field::TYPES {
            if let Some(part) = catalog::parts().iter().find(|p| p.input == *field_type) {
                field_count += 1;
                kinds.push(summarize_field(part, &schema));
            }
        }
    }

    serde_json::to_value(ListKindsOut {
        block_count,
        field_count,
        kinds,
    })
    .map_err(|e| e.to_string())
}

pub(crate) fn get_kind(args: &Map<String, Value>) -> Result<Value, String> {
    let raw = args
        .get("name")
        .and_then(Value::as_str)
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .ok_or_else(|| "missing required argument `name`".to_owned())?;
    let group = args.get("group").and_then(Value::as_str);
    let (group, name) = match raw.strip_prefix("field:") {
        Some(rest) => (Some("field"), rest),
        None => (group, raw),
    };
    let schema = parse_schema()?;

    if group == Some("field") {
        return field_detail(name, &schema);
    }
    if group == Some("block") {
        return block_detail(name, &schema);
    }
    if Block::KINDS.contains(&name) {
        return block_detail(name, &schema);
    }
    if find_field_part(name).is_some() {
        return field_detail(name, &schema);
    }
    Err(format!(
        "unknown kind or field `{raw}`; call `list_kinds` for registered core block kinds and field types"
    ))
}

pub(crate) fn list_theme_axes(args: &Map<String, Value>) -> Result<Value, String> {
    let look_filter = args.get("look").and_then(Value::as_str);
    let axes: Vec<AxisOut> = AXES
        .iter()
        .map(|axis| AxisOut {
            name: axis.name,
            values: axis
                .values
                .iter()
                .map(|(value, rules)| AxisValueOut {
                    value,
                    css_rules: rules
                        .iter()
                        .copied()
                        .map(theme::Rule::css)
                        .filter(|s| !s.is_empty())
                        .collect(),
                })
                .collect(),
        })
        .collect();
    let easings: Vec<EasingOut> = Easing::ALL
        .iter()
        .map(|e| EasingOut {
            name: serde_word(e),
            curve: e.curve(),
        })
        .collect();
    let label_roles: Vec<String> = LabelRole::ALL.iter().map(serde_word).collect();
    let label_cases: Vec<LabelCaseOut> = LabelCase::ALL
        .iter()
        .map(|c| LabelCaseOut {
            name: serde_word(c),
            css: c.css(),
        })
        .collect();
    let (colour_tokens, style_tokens) = theme_tokens();

    serde_json::to_value(ThemeAxesOut {
        axis_count: axes.len(),
        axes,
        scales: theme_scales(),
        easings,
        label_roles,
        label_cases,
        curated_looks: curated_looks(look_filter)?,
        colour_tokens,
        style_tokens,
    })
    .map_err(|e| e.to_string())
}

fn theme_scales() -> Vec<ScaleOut> {
    vec![
        ScaleOut {
            name: "space",
            css_var: "--space",
            range: "0.0..=4.0",
            default: 1.0,
            notes: "Spacing multiplier on renderer gaps and padding (0 removes spacing).",
        },
        ScaleOut {
            name: "radius",
            css_var: "--radius",
            range: "0.0..=4.0",
            default: 1.0,
            notes: "Corner radius scale mapped to radius * 12px.",
        },
        ScaleOut {
            name: "motion",
            css_var: "--motion",
            range: "0.0..=4.0",
            default: 1.0,
            notes: "Duration multiplier on transitions (0 disables motion).",
        },
    ]
}

fn theme_tokens() -> (Vec<ColourTokenOut>, Vec<StyleTokenOut>) {
    let pair = theme::default();
    let colour_tokens = pair
        .light
        .tokens
        .all()
        .into_iter()
        .zip(pair.dark.tokens.all())
        .map(|((token, light), (_, dark))| ColourTokenOut {
            token,
            role: token_role(token),
            light: light.as_str().to_owned(),
            dark: dark.as_str().to_owned(),
        })
        .collect();
    let mut style_tokens: Vec<StyleTokenOut> = DEFAULT_STYLE
        .iter()
        .map(|(token, default)| StyleTokenOut { token, default })
        .collect();
    style_tokens.push(StyleTokenOut {
        token: "--space",
        default: "1",
    });
    style_tokens.push(StyleTokenOut {
        token: "--motion",
        default: "1",
    });
    (colour_tokens, style_tokens)
}

fn parse_schema() -> Result<Value, String> {
    serde_json::from_str(gen::SCHEMA).map_err(|e| format!("embedded schema: {e}"))
}

fn matches_filter(filter: Option<&str>, group: &str, category: &str) -> bool {
    match filter {
        None | Some("" | "all") => true,
        Some(f) => f.eq_ignore_ascii_case(group) || f.eq_ignore_ascii_case(category),
    }
}

fn slot_names(slots: &[Slot], only_required: bool) -> Vec<String> {
    slots
        .iter()
        .filter(|s| !only_required || s.need)
        .map(|s| s.name.to_owned())
        .collect()
}

fn summarize_block(card: &Card, category: &'static str) -> KindSummary {
    let required_props = slot_names(card.fields, true);
    let mut key_props = slot_names(card.fields, false);
    key_props.truncate(8);
    KindSummary {
        name: card.kind.to_owned(),
        group: "block",
        category,
        purpose: card.about.to_owned(),
        required_props,
        key_props,
        rust_type: None,
    }
}

fn summarize_field(part: &Part, schema: &Value) -> KindSummary {
    let def = schema.get("$defs").and_then(|d| d.get(part.name));
    let purpose = def
        .and_then(|d| d.get("description"))
        .and_then(Value::as_str)
        .unwrap_or(part.line)
        .to_owned();
    let required_props = schema_required(def);
    let key_props = schema_key_props(def, &required_props);
    KindSummary {
        name: part.input.to_owned(),
        group: "field",
        category: "field",
        purpose,
        required_props,
        key_props,
        rust_type: Some(part.name.to_owned()),
    }
}

fn block_detail(name: &str, schema: &Value) -> Result<Value, String> {
    let defs = schema
        .get("$defs")
        .and_then(Value::as_object)
        .ok_or_else(|| "embedded schema missing $defs".to_owned())?;
    let alts = defs
        .get("Block")
        .and_then(|b| b.get("oneOf").or_else(|| b.get("anyOf")))
        .and_then(Value::as_array)
        .ok_or_else(|| "embedded schema missing Block variants".to_owned())?;
    let variant = alts
        .iter()
        .find(|a| a.pointer("/properties/type/const").and_then(Value::as_str) == Some(name))
        .ok_or_else(|| format!("unknown block kind `{name}`"))?;
    let info = Block::BUILDERS
        .iter()
        .find(|b| b.kind == name)
        .ok_or_else(|| format!("unknown block kind `{name}`"))?;
    let rust_type = info.rust_type.to_owned();
    let def = defs.get(&rust_type);
    let description = variant
        .get("description")
        .or_else(|| def.and_then(|d| d.get("description")))
        .and_then(Value::as_str)
        .unwrap_or_default()
        .to_owned();
    let required_props = schema_required(def);
    let (rust_builder, rust_constructors) = format_builder_info(info, true);
    let ts_fn = ts_fn_name(name);
    let ts_builder = format!("{ts_fn}(fields: {rust_type})");
    let kind_schema = build_kind_schema(variant, &rust_type, defs);
    let example = blocks_core::samples()
        .into_iter()
        .find(|(k, _)| *k == name)
        .and_then(|(_, b)| serde_json::to_value(b).ok());
    let renderer_notes = block_renderer_notes(name, &description);
    let also_available_as = Field::TYPES.contains(&name).then_some("field");

    serde_json::to_value(KindDetail {
        name: name.to_owned(),
        group: "block",
        category: block_category(name),
        rust_type,
        rust_builder,
        rust_constructors,
        ts_builder: Some(ts_builder),
        description,
        required_props,
        schema: kind_schema,
        example,
        renderer_notes,
        also_available_as,
    })
    .map_err(|e| e.to_string())
}

fn field_detail(name: &str, schema: &Value) -> Result<Value, String> {
    let part = find_field_part(name).ok_or_else(|| format!("unknown field type `{name}`"))?;
    let info = Field::BUILDERS
        .iter()
        .find(|b| b.kind == part.input)
        .ok_or_else(|| format!("unknown field type `{name}`"))?;
    let defs = schema
        .get("$defs")
        .and_then(Value::as_object)
        .ok_or_else(|| "embedded schema missing $defs".to_owned())?;
    let alts = defs
        .get("Field")
        .and_then(|b| b.get("oneOf").or_else(|| b.get("anyOf")))
        .and_then(Value::as_array);
    let variant = alts
        .into_iter()
        .flatten()
        .find(|a| a.pointer("/properties/type/const").and_then(Value::as_str) == Some(part.input))
        .cloned()
        .unwrap_or_else(|| Value::Object(Map::new()));
    let def = defs.get(part.name);
    let description = def
        .and_then(|d| d.get("description"))
        .and_then(Value::as_str)
        .unwrap_or_default()
        .to_owned();
    let required_props = schema_required(def);
    let (rust_builder, rust_constructors) = format_builder_info(info, false);
    let kind_schema = build_kind_schema(&variant, part.name, defs);
    let example = field_sample(part.input).and_then(|f| serde_json::to_value(f).ok());
    let renderer_notes = format!("{description}\nSignature: {}", part.line);
    let also_available_as = Block::KINDS.contains(&part.input).then_some("block");

    serde_json::to_value(KindDetail {
        name: part.input.to_owned(),
        group: "field",
        category: "field",
        rust_type: part.name.to_owned(),
        rust_builder,
        rust_constructors,
        ts_builder: None,
        description,
        required_props,
        schema: kind_schema,
        example,
        renderer_notes,
        also_available_as,
    })
    .map_err(|e| e.to_string())
}

fn field_sample(input: &str) -> Option<Field> {
    let field = match input {
        "text" => TextField::new("email").label("Email").into(),
        "toggle" => ToggleField::new("enabled").label("Enabled").into(),
        "picker" => PickerField::new("role")
            .label("Role")
            .options(vec!["viewer".into(), "editor".into()])
            .into(),
        "secret" => SecretField::new("token").label("API token").into(),
        "search" => SearchField::new("query").label("Search").into(),
        "upload" => UploadField::new("files").label("Attachments").into(),
        "scan" => ScanField::new("receipt").label("Receipt").into(),
        "slider" => SliderField::new("level", 0, 100).label("Level").into(),
        "tick" => TickField::new("confirm").label("Confirm").into(),
        "date" => DateField::new("due").label("Due date").into(),
        "time" => TimeField::new("start").label("Start time").into(),
        "colour" => ColourField::new("accent").label("Accent").into(),
        "signature" => SignatureField::new("signed").label("Signature").into(),
        "number" => NumberField::new("count").label("Count").min(0).into(),
        "cascader" => CascaderField::new("place", vec![CascaderOption::new("th", "Thailand")])
            .label("Place")
            .into(),
        _ => return None,
    };
    Some(field)
}

fn find_field_part(name: &str) -> Option<&'static Part> {
    catalog::parts()
        .iter()
        .find(|p| !p.input.is_empty() && (p.input == name || p.name.eq_ignore_ascii_case(name)))
}

fn schema_required(def: Option<&Value>) -> Vec<String> {
    def.and_then(|d| d.get("required"))
        .and_then(Value::as_array)
        .into_iter()
        .flatten()
        .filter_map(Value::as_str)
        .filter(|k| *k != "type")
        .map(str::to_owned)
        .collect()
}

fn schema_key_props(def: Option<&Value>, required: &[String]) -> Vec<String> {
    let mut props: Vec<String> = required.to_vec();
    let skip = ["type", "show", "enabled", "checks", "set"];
    if let Some(map) = def.and_then(|d| d.get("properties")).and_then(Value::as_object) {
        for key in map.keys() {
            if !skip.contains(&key.as_str()) && !props.contains(key) {
                props.push(key.clone());
            }
        }
    }
    props.truncate(8);
    props
}

fn format_builder_info(info: &BuilderInfo, is_block: bool) -> (String, Vec<RustBuilderCtorOut>) {
    let limit = if is_block { 4 } else { 3 };
    let mut signatures = Vec::with_capacity(info.ctors.len());
    let mut ctors = Vec::with_capacity(info.ctors.len());
    for ctor in info.ctors {
        let sig = format_ctor_signature(info.variant, ctor, is_block, limit);
        let params = ctor
            .params
            .iter()
            .map(|(n, ty)| RustParamOut {
                name: n,
                ty: clean_rust_type(ty),
            })
            .collect();
        let setters = ctor
            .setters
            .iter()
            .map(|(n, ty)| RustParamOut {
                name: n,
                ty: clean_rust_type(ty),
            })
            .collect();
        signatures.push(sig.clone());
        ctors.push(RustBuilderCtorOut {
            signature: sig,
            params,
            setters,
        });
    }
    (signatures.join("\n"), ctors)
}

fn format_ctor_signature(variant: &str, ctor: &BuilderCtor, is_block: bool, limit: usize) -> String {
    let args: Vec<&str> = ctor.params.iter().map(|(n, _)| *n).collect();
    let mut setters = String::new();
    for (name, _) in ctor.setters.iter().take(limit) {
        setters.push('.');
        setters.push_str(name);
        setters.push_str("(...)");
    }
    let inner = format!("{}::new({}){setters}", ctor.rust_type, args.join(", "));
    let wrapped = match ctor.variant {
        Some(enum_var) => format!("{enum_var}({inner})"),
        None => inner,
    };
    if is_block {
        format!("Block::{variant}(Box::new({wrapped}))")
    } else {
        format!("Field::{variant}({wrapped})")
    }
}

fn clean_rust_type(raw: &str) -> String {
    raw.replace("$crate :: kind :: ", "")
        .replace("$crate :: expr :: ", "")
        .replace(" :: ", "::")
        .replace(" < ", "<")
        .replace(" >", ">")
        .replace("< ", "<")
        .replace(" , ", ", ")
        .replace(" ; ", "; ")
}

fn ts_fn_name(kind: &str) -> String {
    let mut out = String::new();
    for (i, part) in kind.split(['-', '_']).enumerate() {
        let mut cs = part.chars();
        if let Some(c) = cs.next() {
            if i > 0 {
                out.extend(c.to_uppercase());
            } else {
                out.extend(c.to_lowercase());
            }
            out.extend(cs);
        }
    }
    if matches!(
        out.as_str(),
        "import" | "export" | "default" | "new" | "delete" | "class" | "function"
    ) {
        out.push('_');
    }
    out
}

fn build_kind_schema(variant: &Value, rust_type: &str, all_defs: &Map<String, Value>) -> Value {
    let mut queue = VecDeque::new();
    let mut collected = Map::new();
    queue.push_back(rust_type.to_owned());
    collect_refs(variant, &mut queue);
    while let Some(def_name) = queue.pop_front() {
        if def_name == "Block" || def_name == "Field" || collected.contains_key(&def_name) {
            continue;
        }
        if let Some(def) = all_defs.get(&def_name) {
            collect_refs(def, &mut queue);
            collected.insert(def_name, def.clone());
        }
    }
    let mut root = Map::new();
    root.insert("variant".to_owned(), variant.clone());
    root.insert("$defs".to_owned(), Value::Object(collected));
    Value::Object(root)
}

fn collect_refs(v: &Value, out: &mut VecDeque<String>) {
    match v {
        Value::Object(map) => {
            if let Some(name) = map
                .get("$ref")
                .and_then(Value::as_str)
                .and_then(|s| s.strip_prefix("#/$defs/"))
            {
                out.push_back(name.to_owned());
            }
            for child in map.values() {
                collect_refs(child, out);
            }
        }
        Value::Array(items) => {
            for item in items {
                collect_refs(item, out);
            }
        }
        _ => {}
    }
}

fn block_renderer_notes(name: &str, description: &str) -> String {
    let target = format!("kinds/{name}.md");
    let tree = gen::PATHS
        .iter()
        .zip(gen::TEXTS)
        .find(|(p, _)| **p == target)
        .and_then(|(_, page)| page.split_once("## The tree it draws"))
        .map(|(_, rest)| rest);
    match tree {
        Some(t) => format!("{description}\n\n## The tree it draws{t}"),
        None => description.to_owned(),
    }
}

fn curated_looks(filter: Option<&str>) -> Result<Vec<CuratedLookOut>, String> {
    let parsed: BTreeMap<String, Value> =
        serde_json::from_str(gen::LOOKS).map_err(|e| format!("embedded looks: {e}"))?;
    let mut out = Vec::new();
    for (name, val) in parsed {
        if filter.is_some_and(|f| !f.is_empty() && !f.eq_ignore_ascii_case(&name)) {
            continue;
        }
        let style: Style = val
            .get("style")
            .cloned()
            .ok_or_else(|| format!("look `{name}` missing style"))
            .and_then(|v| serde_json::from_value(v).map_err(|e| format!("look `{name}` style: {e}")))?;
        let schemes: PerMode<Scheme> = match val.get("schemes") {
            Some(s) => serde_json::from_value(s.clone()).map_err(|e| format!("look `{name}` schemes: {e}"))?,
            None => theme::default().clone(),
        };
        let scheme_name = SchemeName::new(&name).ok();
        let look_code = LookCode::new(style.clone(), scheme_name)
            .ok()
            .as_ref()
            .map(ToString::to_string);
        out.push(CuratedLookOut {
            name,
            look_code,
            style,
            schemes,
        });
    }
    Ok(out)
}

fn serde_word<T: Serialize>(value: &T) -> String {
    serde_json::to_value(value)
        .ok()
        .and_then(|v| v.as_str().map(str::to_owned))
        .unwrap_or_default()
}

fn block_category(kind: &str) -> &'static str {
    match kind {
        "screen" | "modal" | "sheet" | "section" | "card" | "hero" => "layout",
        "list" | "row" | "table" | "stat" | "chart" | "boxplot" | "heat" | "plot" | "gauge" | "timeline"
        | "diagram" | "diff" | "steps" | "lines" => "data",
        "form" | "config" | "choice" | "chips" | "secret" | "button" | "composer" | "editor" | "run" | "import"
        | "keyrow" | "tokens" => "input",
        "nav" | "sidebar" | "pagination" | "toolbar" => "navigation",
        "text" | "prose" | "images" | "media" | "pages" | "web" | "face" => "media",
        "toast" | "glance" | "hover_card" => "feedback",
        "message" | "tool" | "terminal" | "scene" => "agent",
        _ => "extension",
    }
}

fn token_role(token: &str) -> &'static str {
    match token {
        "--bg" => "Page background surface",
        "--card" => "Elevated card and container surface",
        "--edge" => "Primary border and stroke colour",
        "--line" => "Hairline divider and subtle separator",
        "--scrim" => "Modal backdrop scrim overlay",
        "--fg" => "Primary foreground text",
        "--mute" => "Secondary and muted text",
        "--l" => "Primary accent and interactive highlight",
        "--link" => "Hyperlink text colour",
        "--g" => "Success / ok tone",
        "--a" => "Warning / attention tone",
        "--r" => "Error / destructive tone",
        "--p" => "Info / secondary accent tone",
        "--c" => "Cyan / working tone",
        "--fk-l" => "Accessible accent text on tinted surface",
        "--fk-p" => "Accessible purple/info text on tinted surface",
        "--fk-c" => "Accessible cyan/working text on tinted surface",
        "--fk-g" => "Accessible success text on tinted surface",
        "--fk-a" => "Accessible warning text on tinted surface",
        _ => "Semantic colour token",
    }
}
