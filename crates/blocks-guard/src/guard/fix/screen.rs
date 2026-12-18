use std::collections::{BTreeMap, BTreeSet};

use serde_json::{Map, Value};

use crate::guard::FixPatch;
use blocks_core::{tracks, Block, Row};
use blocks_core::{Built, LISTS};

use super::diff::unified_diff;
use super::json_span::{
    apply_edits, escape_ptr, indent_block, indent_of, insert_field, line_of, parse, reindent, remove_array_item,
    remove_object_field, JsonNode, TextEdit,
};
use super::{FileFix, FixRecord};

const BOXES: [&str; 2] = ["card", "section"];
const ROW_COMPAT_CARD_KEYS: [&str; 9] = [
    "type", "id", "title", "subtitle", "badge", "badges", "tap", "menu", "show",
];
const SECTION_COMPAT_CARD_KEYS: [&str; 5] = ["type", "id", "title", "blocks", "show"];
const SEMANTIC_CONTAINER_KEYS: [&str; 12] = [
    "show", "fold", "side", "drawer", "tap", "columns", "column", "stretch", "move", "bar", "foot", "frame",
];
const STEPS_BARS_COMPAT_KEYS: [&str; 5] = ["type", "id", "title", "bars", "show"];
const MAX_PASSES: usize = 64;

type Fields = Map<String, Value>;

struct ChildEntry<'a> {
    ptr: String,
    parent_list: Option<(&'static str, usize)>,
    fields: &'a Fields,
}

struct Node<'a> {
    o: &'a Fields,
    kind: &'a str,
    at: String,
    ptr: String,
    depth: usize,
    parent: Option<usize>,
    parent_list: Option<(&'static str, usize)>,
    kids: Vec<usize>,
}

struct Tree<'a> {
    blocks: Vec<Node<'a>>,
}

struct Candidate {
    rule: String,
    at: String,
    extra_waive_ats: Vec<(String, String)>,
    pointer: String,
    summary: String,
    before: String,
    after: String,
    line: u32,
    edits: Vec<TextEdit>,
}

#[derive(Default, PartialEq, Eq)]
struct Counts {
    buttons: usize,
    actions: usize,
    inputs: usize,
    data: usize,
}

fn text_field<'a>(o: &'a Fields, k: &str) -> Option<&'a str> {
    o.get(k).and_then(Value::as_str)
}

fn owns_list(o: &Fields, k: &str) -> bool {
    let kind = text_field(o, "type").unwrap_or_default();
    (!matches!(kind, "table" | "terminal") || k != "rows") && !Row::holds_acts(o, k)
}

fn child_entries<'a>(o: &'a Fields, parent_ptr: &str) -> Vec<ChildEntry<'a>> {
    let mut out = vec![];
    for list_key in LISTS {
        if !owns_list(o, list_key) {
            continue;
        }
        if let Some(arr) = o.get(list_key).and_then(Value::as_array) {
            for (idx, item) in arr.iter().enumerate() {
                if let Some(fields) = item.as_object() {
                    out.push(ChildEntry {
                        ptr: format!("{parent_ptr}/{}/{idx}", escape_ptr(list_key)),
                        parent_list: Some((list_key, idx)),
                        fields,
                    });
                }
            }
        }
    }
    for (outer, inner) in [("rounds", "blocks"), ("items", "blocks")] {
        if let Some(arr) = o.get(outer).and_then(Value::as_array) {
            for (r_idx, r_val) in arr.iter().enumerate() {
                if let Some(inner_arr) = r_val.get(inner).and_then(Value::as_array) {
                    for (i_idx, item) in inner_arr.iter().enumerate() {
                        if let Some(fields) = item.as_object() {
                            out.push(ChildEntry {
                                ptr: format!("{parent_ptr}/{outer}/{r_idx}/{inner}/{i_idx}"),
                                parent_list: None,
                                fields,
                            });
                        }
                    }
                }
            }
        }
    }
    for (rel_ptr, item) in tracks::details(o) {
        if let Some(fields) = item.as_object() {
            out.push(ChildEntry {
                ptr: format!("{parent_ptr}/{rel_ptr}"),
                parent_list: None,
                fields,
            });
        }
    }
    out
}

impl<'a> Tree<'a> {
    fn new(root: &'a Value) -> Self {
        let mut tree = Self { blocks: vec![] };
        if let Some(o) = root.as_object() {
            tree.walk(o, None, None, "", "", 0);
        }
        tree
    }

    fn walk(
        &mut self,
        o: &'a Fields,
        parent: Option<usize>,
        parent_list: Option<(&'static str, usize)>,
        at: &str,
        ptr: &str,
        n: usize,
    ) {
        let kind = text_field(o, "type").unwrap_or_default();
        let id = text_field(o, "id");
        let me = id.map_or_else(|| format!("{kind}~{n}"), |id| format!("{kind}#{id}"));
        let at = if at.is_empty() { me } else { format!("{at}/{me}") };
        let depth = parent.and_then(|p| self.blocks.get(p)).map_or(0, |p| p.depth + 1);
        let idx = self.blocks.len();
        self.blocks.push(Node {
            o,
            kind,
            at: at.clone(),
            ptr: ptr.to_owned(),
            depth,
            parent,
            parent_list,
            kids: vec![],
        });
        if let Some(p) = parent.and_then(|p| self.blocks.get_mut(p)) {
            p.kids.push(idx);
        }
        let mut seen: BTreeMap<&str, usize> = BTreeMap::new();
        for entry in child_entries(o, ptr) {
            let k = text_field(entry.fields, "type").unwrap_or_default();
            let count = seen.entry(k).or_default();
            let at_n = *count;
            if entry.fields.get("id").is_none() {
                *count += 1;
            }
            self.walk(entry.fields, Some(idx), entry.parent_list, &at, &entry.ptr, at_n);
        }
    }

    fn kids<'b>(&'b self, b: &'b Node<'a>) -> impl Iterator<Item = &'b Node<'a>> {
        b.kids.iter().filter_map(|i| self.blocks.get(*i))
    }

    fn parent(&self, b: &Node<'a>) -> Option<&Node<'a>> {
        self.blocks.get(b.parent?)
    }
}

fn collect_ref_strings(v: &Value, out: &mut BTreeSet<String>) {
    match v {
        Value::String(s) => {
            out.insert(s.clone());
            for tok in s.split(|c: char| !(c.is_ascii_alphanumeric() || c == '_' || c == '-')) {
                if !tok.is_empty() {
                    out.insert(tok.to_owned());
                }
            }
        }
        Value::Array(arr) => {
            for item in arr {
                collect_ref_strings(item, out);
            }
        }
        Value::Object(map) => {
            for (k, val) in map {
                out.insert(k.clone());
                collect_ref_strings(val, out);
            }
        }
        _ => {}
    }
}

fn referenced_ids(root: &Value) -> BTreeSet<String> {
    fn walk(v: &Value, out: &mut BTreeSet<String>) {
        match v {
            Value::Object(map) => {
                for (k, val) in map {
                    if matches!(k.as_str(), "show" | "enabled" | "set" | "form" | "open" | "checks") {
                        collect_ref_strings(val, out);
                    } else {
                        walk(val, out);
                    }
                }
            }
            Value::Array(arr) => {
                for item in arr {
                    walk(item, out);
                }
            }
            _ => {}
        }
    }
    let mut out = BTreeSet::new();
    walk(root, &mut out);
    out
}

fn count_invariants(v: &Value, counts: &mut Counts) {
    match v {
        Value::Object(o) => {
            if let Some(kind) = text_field(o, "type") {
                if kind == "button" {
                    counts.buttons += 1;
                }
                if matches!(
                    kind,
                    "form" | "config" | "secret" | "choice" | "chips" | "composer" | "editor" | "import"
                ) {
                    counts.inputs += 1;
                }
                let legacy_bars = kind == "steps" && o.contains_key("bars") && !o.contains_key("steps");
                if !legacy_bars && !matches!(kind, "screen" | "modal" | "sheet" | "card" | "section") {
                    counts.data += 1;
                }
                if Row::holds_acts(o, "buttons") {
                    counts.buttons += o.get("buttons").and_then(Value::as_array).map_or(0, Vec::len);
                }
            }
            if o.get("action").and_then(Value::as_str).is_some() || o.get("tap").is_some_and(|t| !t.is_null()) {
                counts.actions += 1;
            }
            for k in ["fields", "options", "bars"] {
                if let Some(arr) = o.get(k).and_then(Value::as_array) {
                    if k == "fields" {
                        counts.inputs += arr.len();
                    } else {
                        counts.data += arr.len();
                    }
                }
            }
            for val in o.values() {
                count_invariants(val, counts);
            }
        }
        Value::Array(arr) => {
            for item in arr {
                count_invariants(item, counts);
            }
        }
        _ => {}
    }
}

fn is_safe_transition(before: &Value, after: &Value, app: &[&str]) -> bool {
    let mut c_before = Counts::default();
    let mut c_after = Counts::default();
    count_invariants(before, &mut c_before);
    count_invariants(after, &mut c_after);
    if c_after.buttons < c_before.buttons
        || c_after.actions < c_before.actions
        || c_after.inputs < c_before.inputs
        || c_after.data < c_before.data
    {
        return false;
    }
    let before_faults = Built::new(before.clone()).check(app).len();
    let after_faults = Built::new(after.clone()).check(app).len();
    after_faults <= before_faults
}

fn is_primary_button(b: &Node<'_>) -> bool {
    b.kind == "button" && text_field(b.o, "style") == Some("primary")
}

fn collect_primary_beside_done(text: &str, root_span: &JsonNode, tree: &Tree<'_>, out: &mut Vec<Candidate>) {
    let Some(root) = tree.blocks.first() else {
        return;
    };
    for kid in tree.kids(root).filter(|k| is_primary_button(k)) {
        let style_ptr = format!("{}/style", kid.ptr);
        if let Some(style_node) = root_span.locate(&style_ptr) {
            out.push(Candidate {
                rule: "lint/primary-twice".to_owned(),
                at: kid.at.clone(),
                extra_waive_ats: vec![],
                pointer: style_ptr,
                summary: "demote primary button beside `done` to `plain`".to_owned(),
                before: "\"style\": \"primary\"".to_owned(),
                after: "\"style\": \"plain\"".to_owned(),
                line: line_of(text, style_node.span.start),
                edits: vec![TextEdit {
                    start: style_node.span.start,
                    end: style_node.span.end,
                    replacement: "\"plain\"".to_owned(),
                }],
            });
        }
    }
}

fn collect_primary_siblings(text: &str, root_span: &JsonNode, tree: &Tree<'_>, out: &mut Vec<Candidate>) {
    for b in &tree.blocks {
        let primaries: Vec<&Node<'_>> = tree.kids(b).filter(|k| is_primary_button(k)).collect();
        if primaries.len() <= 1 {
            continue;
        }
        let mut edits = vec![];
        let mut first_ptr = String::new();
        let mut first_line = 1u32;
        for kid in primaries.iter().skip(1) {
            let style_ptr = format!("{}/style", kid.ptr);
            if let Some(style_node) = root_span.locate(&style_ptr) {
                if first_ptr.is_empty() {
                    first_ptr.clone_from(&style_ptr);
                    first_line = line_of(text, style_node.span.start);
                }
                edits.push(TextEdit {
                    start: style_node.span.start,
                    end: style_node.span.end,
                    replacement: "\"plain\"".to_owned(),
                });
            }
        }
        if !edits.is_empty() {
            out.push(Candidate {
                rule: "lint/primary-twice".to_owned(),
                at: b.at.clone(),
                extra_waive_ats: vec![],
                pointer: first_ptr,
                summary: "demote redundant primary button to `plain`".to_owned(),
                before: "\"style\": \"primary\"".to_owned(),
                after: "\"style\": \"plain\"".to_owned(),
                line: first_line,
                edits,
            });
        }
    }
}

fn collect_primary_twice(text: &str, root_span: &JsonNode, tree: &Tree<'_>, out: &mut Vec<Candidate>) {
    if tree.blocks.first().is_some_and(|r| r.o.contains_key("done")) {
        collect_primary_beside_done(text, root_span, tree, out);
    }
    collect_primary_siblings(text, root_span, tree, out);
}

fn simple_old_kind(kind: &str) -> Option<(&'static str, Option<&'static str>)> {
    match kind {
        "prose" => Some(("text", None)),
        "chips" => Some(("choice", None)),
        "sidebar" => Some(("nav", None)),
        "boxplot" => Some(("chart", Some("box"))),
        "heat" => Some(("chart", Some("heat"))),
        "plot" => Some(("chart", Some("plot"))),
        _ => None,
    }
}

fn boxed_by<'b, 'a>(tree: &'b Tree<'a>, b: &Node<'a>) -> Option<&'b Node<'a>> {
    std::iter::successors(tree.parent(b), |p| tree.parent(p)).find(|p| BOXES.contains(&p.kind))
}

fn lane(tree: &Tree<'_>, b: &Node<'_>) -> bool {
    let lays_out = |p: &Node<'_>| blocks_core::SectionColumns::on(p.o.get("columns")) || p.o.contains_key("move");
    b.kind == "section" && tree.parent(b).is_some_and(|p| p.kind == "section" && lays_out(p))
}

fn laid_out(tree: &Tree<'_>, b: &Node<'_>) -> bool {
    if b.kind != "card" {
        return lane(tree, b);
    }
    if tree
        .parent(b)
        .is_some_and(|p| p.kind == "section" && text_field(p.o, "frame") == Some("inset"))
    {
        return true;
    }
    let list = tree.parent(b).filter(|l| l.kind == "list");
    list.and_then(|l| tree.parent(l)).is_some_and(|s| lane(tree, s))
}

fn no_effect(b: &Node<'_>) -> bool {
    let own = |k: &String| !["type", "id"].contains(&k.as_str()) && !LISTS.contains(&k.as_str());
    b.depth > 0 && b.kids.len() == 1 && !b.o.keys().any(own)
}

fn bare_wrapper(b: &Node<'_>) -> bool {
    let own = |k: &String| !["type", "id", "blocks"].contains(&k.as_str());
    b.depth > 0
        && b.o
            .get("blocks")
            .and_then(Value::as_array)
            .is_some_and(|a| !a.is_empty())
        && !b.o.keys().any(own)
}

fn collect_old_kind(text: &str, root_span: &JsonNode, tree: &Tree<'_>, out: &mut Vec<Candidate>) {
    for b in &tree.blocks {
        if let Some((new_type, chart_kind)) = simple_old_kind(b.kind) {
            let Some(obj_node) = root_span.locate(&b.ptr) else {
                continue;
            };
            let Some((_, type_node)) = obj_node.field_span("type") else {
                continue;
            };
            let mut edits = vec![TextEdit {
                start: type_node.span.start,
                end: type_node.span.end,
                replacement: format!("\"{new_type}\""),
            }];
            let after_desc = if let Some(ck) = chart_kind {
                if !b.o.contains_key("chart") {
                    if let Some(ins) = insert_field(text, obj_node, Some("type"), "chart", &format!("\"{ck}\"")) {
                        edits.push(ins);
                    }
                }
                format!("\"type\": \"{new_type}\", \"chart\": \"{ck}\"")
            } else {
                format!("\"type\": \"{new_type}\"")
            };
            out.push(Candidate {
                rule: "lint/old-kind".to_owned(),
                at: b.at.clone(),
                extra_waive_ats: vec![],
                pointer: format!("{}/type", b.ptr),
                summary: format!("rewrite deprecated kind `{}` to `{new_type}`", b.kind),
                before: format!("\"type\": \"{}\"", b.kind),
                after: after_desc,
                line: line_of(text, type_node.span.start),
                edits,
            });
            continue;
        }
        if b.kind == "steps"
            && b.o.get("bars").and_then(Value::as_array).is_some_and(|a| !a.is_empty())
            && !b.o.contains_key("steps")
            && boxed_by(tree, b).is_none()
        {
            if let Some(cand) = steps_bars_candidate(text, root_span, b) {
                out.push(cand);
            }
        }
    }
}

fn steps_bars_candidate(text: &str, root_span: &JsonNode, b: &Node<'_>) -> Option<Candidate> {
    if !b.o.keys().all(|k| STEPS_BARS_COMPAT_KEYS.contains(&k.as_str())) {
        return None;
    }
    let obj_node = root_span.locate(&b.ptr)?;
    let parsed: Block = serde_json::from_value(Value::Object(b.o.clone())).ok()?;
    let Block::Steps(steps) = &parsed else {
        return None;
    };
    let show = steps.show.clone();
    let mut converted = parsed.current();
    if let Block::Section(sec) = &mut converted {
        sec.show = show;
    }
    let pretty = serde_json::to_string_pretty(&converted).ok()?;
    let indent = indent_of(text, obj_node.span.start);
    let replacement = indent_block(&pretty, &indent);
    Some(Candidate {
        rule: "lint/old-kind".to_owned(),
        at: b.at.clone(),
        extra_waive_ats: vec![],
        pointer: b.ptr.clone(),
        summary: "rewrite deprecated `steps` with `bars` to `section` of `row`s".to_owned(),
        before: "\"type\": \"steps\" (bars)".to_owned(),
        after: "\"type\": \"section\" (rows with bar)".to_owned(),
        line: line_of(text, obj_node.span.start),
        edits: vec![TextEdit {
            start: obj_node.span.start,
            end: obj_node.span.end,
            replacement,
        }],
    })
}

fn unwrap_wrapper_candidate(
    text: &str,
    root_span: &JsonNode,
    b: &Node<'_>,
    rule: &str,
    refs: &BTreeSet<String>,
) -> Option<Candidate> {
    if text_field(b.o, "id").is_some_and(|id| refs.contains(id)) {
        return None;
    }
    let obj_node = root_span.locate(&b.ptr)?;
    let blocks_ptr = format!("{}/blocks", b.ptr);
    let blocks_node = root_span.locate(&blocks_ptr)?;
    let super::json_span::JsonKind::Array(items) = &blocks_node.kind else {
        return None;
    };
    if items.is_empty() {
        return None;
    }
    let outer_indent = indent_of(text, obj_node.span.start);
    let mut pieces = Vec::with_capacity(items.len());
    for item in items {
        let raw = text.get(item.span.start..item.span.end)?;
        let item_indent = indent_of(text, item.span.start);
        pieces.push(reindent(raw, &item_indent, &outer_indent));
    }
    let joiner = format!(",\n{outer_indent}");
    let replacement = pieces.join(&joiner);
    Some(Candidate {
        rule: rule.to_owned(),
        at: b.at.clone(),
        extra_waive_ats: vec![],
        pointer: b.ptr.clone(),
        summary: format!("unwrap redundant `{}` wrapper", b.kind),
        before: format!("\"type\": \"{}\" wrapper", b.kind),
        after: "unwrapped inner blocks".to_owned(),
        line: line_of(text, obj_node.span.start),
        edits: vec![TextEdit {
            start: obj_node.span.start,
            end: obj_node.span.end,
            replacement,
        }],
    })
}

fn card_to_row_candidate(text: &str, root_span: &JsonNode, b: &Node<'_>, rule: &str) -> Option<Candidate> {
    if b.kind != "card" {
        return None;
    }
    let has_blocks =
        b.o.get("blocks")
            .and_then(Value::as_array)
            .is_some_and(|a| !a.is_empty());
    if has_blocks {
        return None;
    }
    let has_title = text_field(b.o, "title").is_some_and(|t| !t.trim().is_empty());
    if !has_title {
        return None;
    }
    if !b.o.keys().all(|k| ROW_COMPAT_CARD_KEYS.contains(&k.as_str())) {
        return None;
    }
    let obj_node = root_span.locate(&b.ptr)?;
    let (_, type_node) = obj_node.field_span("type")?;
    Some(Candidate {
        rule: rule.to_owned(),
        at: b.at.clone(),
        extra_waive_ats: vec![],
        pointer: format!("{}/type", b.ptr),
        summary: "convert nested leaf `card` to `row`".to_owned(),
        before: "\"type\": \"card\"".to_owned(),
        after: "\"type\": \"row\"".to_owned(),
        line: line_of(text, type_node.span.start),
        edits: vec![TextEdit {
            start: type_node.span.start,
            end: type_node.span.end,
            replacement: "\"row\"".to_owned(),
        }],
    })
}

fn convert_card_snippet_to_section(raw: &str) -> Option<String> {
    let parsed = parse(raw)?;
    let (_, type_val) = parsed.field_span("type")?;
    let mut edits = vec![TextEdit {
        start: type_val.span.start,
        end: type_val.span.end,
        replacement: "\"section\"".to_owned(),
    }];
    if let Some((title_key, _)) = parsed.field_span("title") {
        edits.push(TextEdit {
            start: title_key.start,
            end: title_key.end,
            replacement: "\"header\"".to_owned(),
        });
    }
    apply_edits(raw, &edits)
}

fn can_lift_out_of(up: &Node<'_>, up_blocks_len: usize) -> bool {
    if !BOXES.contains(&up.kind) || up.depth != 1 {
        return false;
    }
    if up.o.keys().any(|k| SEMANTIC_CONTAINER_KEYS.contains(&k.as_str())) {
        return false;
    }
    if up.kind == "section" && up_blocks_len <= 1 {
        return false;
    }
    let up_has_own = up.o.keys().any(|k| !matches!(k.as_str(), "type" | "id" | "blocks"));
    !(up.kind == "card" && up_blocks_len <= 1 && (!up_has_own || up.o.contains_key("divider")))
}

fn lifted_snippet(b: &Node<'_>, raw_b: &str) -> Option<(String, String, String)> {
    let section_compat = b.kind == "card"
        && b.o
            .get("blocks")
            .and_then(Value::as_array)
            .is_some_and(|a| !a.is_empty())
        && b.o.keys().all(|k| SECTION_COMPAT_CARD_KEYS.contains(&k.as_str()));
    if section_compat {
        let converted = convert_card_snippet_to_section(raw_b)?;
        Some((
            converted,
            "lift nested `card` to screen level as `section`".to_owned(),
            "\"type\": \"section\" at screen level".to_owned(),
        ))
    } else {
        Some((
            raw_b.to_owned(),
            format!("lift nested `{}` to screen level", b.kind),
            format!("\"{}\" at screen level", b.kind),
        ))
    }
}

fn lift_nested_box_candidate(
    text: &str,
    root_span: &JsonNode,
    tree: &Tree<'_>,
    b: &Node<'_>,
    rule: &str,
) -> Option<Candidate> {
    let up = tree.parent(b)?;
    let (Some(("blocks", b_idx)), Some(("blocks", _))) = (b.parent_list, up.parent_list) else {
        return None;
    };
    let up_blocks_len = up.o.get("blocks").and_then(Value::as_array).map_or(0, Vec::len);
    if !can_lift_out_of(up, up_blocks_len) {
        return None;
    }
    let up_node = root_span.locate(&up.ptr)?;
    let up_blocks_node = root_span.locate(&format!("{}/blocks", up.ptr))?;
    let b_node = root_span.locate(&b.ptr)?;
    let raw_b = text.get(b_node.span.start..b_node.span.end)?;
    let (lifted_raw, summary, after_desc) = lifted_snippet(b, raw_b)?;
    let b_indent = indent_of(text, b_node.span.start);
    let up_indent = indent_of(text, up_node.span.start);
    let lifted = reindent(&lifted_raw, &b_indent, &up_indent);
    let remove_edit = if up_blocks_len == 1 {
        remove_object_field(up_node, "blocks")?
    } else {
        remove_array_item(up_blocks_node, b_idx)?
    };
    let insert_edit = TextEdit {
        start: up_node.span.end,
        end: up_node.span.end,
        replacement: format!(",\n{up_indent}{lifted}"),
    };
    Some(Candidate {
        rule: rule.to_owned(),
        at: b.at.clone(),
        extra_waive_ats: vec![],
        pointer: b.ptr.clone(),
        summary,
        before: format!("nested \"{}\" inside \"{}\"", b.kind, up.kind),
        after: after_desc,
        line: line_of(text, b_node.span.start),
        edits: vec![remove_edit, insert_edit],
    })
}

fn inside_card(tree: &Tree<'_>, b: &Node<'_>) -> bool {
    std::iter::successors(tree.parent(b), |p| tree.parent(p)).any(|p| p.kind == "card")
}

fn nesting_rule(tree: &Tree<'_>, b: &Node<'_>) -> Option<&'static str> {
    if b.kind == "card" && inside_card(tree, b) {
        return Some("card/nested");
    }
    let up = boxed_by(tree, b)?;
    (!(laid_out(tree, b) || b.kind == "card" && up.kind == "card")).then_some("lint/nesting")
}

fn nested_box_descendant_ats(tree: &Tree<'_>, root_idx: usize) -> Vec<(String, String)> {
    let mut stack = tree.blocks.get(root_idx).map_or(vec![], |n| n.kids.clone());
    let mut out = vec![];
    while let Some(idx) = stack.pop() {
        let Some(node) = tree.blocks.get(idx) else {
            continue;
        };
        if BOXES.contains(&node.kind) {
            if let Some(rule) = nesting_rule(tree, node) {
                out.push((rule.to_owned(), node.at.clone()));
            }
        }
        stack.extend(&node.kids);
    }
    out
}

fn collect_nesting(
    text: &str,
    root_span: &JsonNode,
    tree: &Tree<'_>,
    refs: &BTreeSet<String>,
    out: &mut Vec<Candidate>,
) {
    for (idx, b) in tree.blocks.iter().enumerate() {
        if !BOXES.contains(&b.kind) {
            continue;
        }
        let nested = nesting_rule(tree, b);
        if no_effect(b) {
            let rule = nested.unwrap_or("lint/nesting");
            if let Some(mut c) = unwrap_wrapper_candidate(text, root_span, b, rule, refs) {
                if rule == "card/nested" {
                    c.extra_waive_ats = vec![
                        ("card/nested".to_owned(), b.at.clone()),
                        ("lint/nesting".to_owned(), b.at.clone()),
                    ];
                }
                out.push(c);
            }
            continue;
        }
        if b.depth == 1 && bare_wrapper(b) {
            let descendants = nested_box_descendant_ats(tree, idx);
            if !descendants.is_empty() {
                let rule = descendants.first().map_or("lint/nesting", |(r, _)| r.as_str());
                if let Some(mut c) = unwrap_wrapper_candidate(text, root_span, b, rule, refs) {
                    c.extra_waive_ats = descendants;
                    out.push(c);
                }
                continue;
            }
        }
        let Some(rule) = nested else {
            continue;
        };
        if bare_wrapper(b) {
            if let Some(c) = unwrap_wrapper_candidate(text, root_span, b, rule, refs) {
                out.push(c);
                continue;
            }
        }
        if let Some(c) = card_to_row_candidate(text, root_span, b, rule) {
            out.push(c);
            continue;
        }
        if let Some(c) = lift_nested_box_candidate(text, root_span, tree, b, rule) {
            out.push(c);
        }
    }
}

fn gather_candidates(text: &str, value: &Value, root_span: &JsonNode) -> Vec<Candidate> {
    let tree = Tree::new(value);
    let refs = referenced_ids(value);
    let mut out = vec![];
    collect_primary_twice(text, root_span, &tree, &mut out);
    collect_old_kind(text, root_span, &tree, &mut out);
    collect_nesting(text, root_span, &tree, &refs, &mut out);
    out
}

fn try_apply_candidate(text: &str, before_val: &Value, cand: &Candidate, app: &[&str]) -> Option<String> {
    let next_text = apply_edits(text, &cand.edits)?;
    if next_text == text {
        return None;
    }
    let after_val: Value = serde_json::from_str(&next_text).ok()?;
    if !is_safe_transition(before_val, &after_val, app) {
        return None;
    }
    Some(next_text)
}

pub(crate) fn suggest_screen_patches(file: &str, text: &str, app: &[&str]) -> Vec<(String, String, FixPatch)> {
    let Ok(val) = serde_json::from_str::<Value>(text) else {
        return vec![];
    };
    let Some(root_span) = parse(text) else {
        return vec![];
    };
    let mut out = vec![];
    for cand in gather_candidates(text, &val, &root_span) {
        let Some(after_text) = try_apply_candidate(text, &val, &cand, app) else {
            continue;
        };
        let patch = FixPatch {
            file: file.to_owned(),
            summary: cand.summary,
            before: cand.before,
            after: cand.after,
            line: Some(cand.line),
            pointer: Some(cand.pointer),
            diff: Some(unified_diff(file, text, &after_text)),
        };
        if cand.extra_waive_ats.is_empty() {
            out.push((cand.rule, cand.at, patch));
        } else {
            for (target_rule, target_at) in cand.extra_waive_ats {
                out.push((target_rule, target_at, patch.clone()));
            }
        }
    }
    out
}

fn is_waived(rule: &str, at: &str, waived: &[(String, String)]) -> bool {
    waived.iter().any(|(w_rule, w_at)| {
        if w_rule != rule {
            return false;
        }
        match w_at.strip_suffix("/*") {
            Some(prefix) => at.strip_prefix(prefix).is_some_and(|rest| rest.starts_with('/')),
            None => w_at == at,
        }
    })
}

fn is_candidate_waived(cand: &Candidate, waived: &[(String, String)]) -> bool {
    is_waived(&cand.rule, &cand.at, waived) || cand.extra_waive_ats.iter().any(|(r, at)| is_waived(r, at, waived))
}

pub(crate) fn fix_screen_text(file: &str, text: &str, app: &[&str], waived: &[(String, String)]) -> Option<FileFix> {
    let mut cur_text = text.to_owned();
    let mut records = vec![];
    let mut pass = 0usize;
    while pass < MAX_PASSES {
        pass += 1;
        let Ok(cur_val) = serde_json::from_str::<Value>(&cur_text) else {
            break;
        };
        let Some(root_span) = parse(&cur_text) else {
            break;
        };
        let candidates = gather_candidates(&cur_text, &cur_val, &root_span);
        let mut applied_any = false;
        for cand in candidates {
            if is_candidate_waived(&cand, waived) {
                continue;
            }
            if let Some(next_text) = try_apply_candidate(&cur_text, &cur_val, &cand, app) {
                records.push(FixRecord {
                    rule: cand.rule,
                    file: file.to_owned(),
                    at: cand.at,
                    before: cand.before,
                    after: cand.after,
                    line: Some(cand.line),
                });
                cur_text = next_text;
                applied_any = true;
                break;
            }
        }
        if !applied_any {
            break;
        }
    }
    if cur_text == text || records.is_empty() {
        return None;
    }
    let diff = unified_diff(file, text, &cur_text);
    Some(FileFix {
        file: file.to_owned(),
        before: text.to_owned(),
        after: Some(cur_text),
        diff,
        records,
    })
}
