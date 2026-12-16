use std::collections::BTreeSet;

use serde_json::Value;

use crate::kind::{Block, Tool, ToolKind, ToolState, TraceItemState};

/// Character width threshold above which zero-JS renderers show the Wrap toggle.
pub const WRAP_CHAR_THRESHOLD: usize = 48;

/// Derived summary and status for a trace rail header.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct TraceSummary {
    pub state: ToolState,
    pub glyph: &'static str,
    pub lead: String,
    pub meta: Option<String>,
    pub full: String,
}

#[derive(Clone)]
struct StepInfo {
    kind: ToolKind,
    state: ToolState,
    duration_ms: Option<u64>,
    plan_done: usize,
    plan_total: usize,
}

/// Format a duration in milliseconds as `320ms`, `4s`, or `1m 12s`.
#[must_use]
pub fn format_duration_ms(ms: u64) -> String {
    if ms < 1000 {
        return format!("{ms}ms");
    }
    let secs = ms / 1000;
    if secs < 60 {
        return format!("{secs}s");
    }
    format!("{}m {}s", secs / 60, secs % 60)
}

/// Glyph for a tool or trace status.
#[must_use]
pub const fn state_glyph(state: &ToolState) -> &'static str {
    match state {
        ToolState::Running => "↻",
        ToolState::Failed => "✕",
        ToolState::Done | ToolState::Other(_) => "✓",
    }
}

/// Glyph for a trace plan checklist item state.
#[must_use]
pub const fn item_glyph(state: &TraceItemState) -> &'static str {
    match state {
        TraceItemState::Running => "↻",
        TraceItemState::Done => "✓",
        TraceItemState::Failed => "✕",
        TraceItemState::Todo | TraceItemState::Other(_) => "○",
    }
}

/// Whether a JSON block value is a settled standard `Tool` eligible for auto-grouping.
#[must_use]
pub fn is_settled_tool(v: &Value) -> bool {
    if v.get("type").and_then(Value::as_str) != Some("tool") {
        return false;
    }
    if v.get("state").and_then(Value::as_str) != Some("done") {
        return false;
    }
    matches!(v.get("kind").and_then(Value::as_str), None | Some("tool"))
}

/// Whether a typed `Block` is a settled standard `Tool` eligible for auto-grouping.
#[must_use]
pub fn is_settled_tool_block(b: &Block) -> bool {
    match b {
        Block::Tool(t) => t.state == ToolState::Done && matches!(t.kind, None | Some(ToolKind::Tool)),
        _ => false,
    }
}

/// Partition message blocks into runs; `true` marks consecutive settled-tool runs of length >= 2.
#[must_use]
pub fn message_runs<T>(items: &[T], settled: impl Fn(&T) -> bool) -> Vec<(usize, usize, bool)> {
    let mut out = Vec::with_capacity(items.len());
    let mut i = 0;
    while i < items.len() {
        let start = i;
        while items.get(i).is_some_and(&settled) {
            i += 1;
        }
        let len = i - start;
        if len >= 2 {
            out.push((start, i, true));
        } else if len == 1 {
            out.push((start, i, false));
        } else {
            out.push((i, i + 1, false));
            i += 1;
        }
    }
    out
}

/// Build the `(lead, meta)` summary pair for an auto-grouped run of settled tools.
#[must_use]
pub fn auto_group_summary(names: &[&str], count: usize) -> (String, String) {
    let mut uniq: Vec<&str> = Vec::new();
    let mut overflow = false;
    for &raw in names {
        let name = raw.trim();
        if name.is_empty() || uniq.contains(&name) {
            continue;
        }
        if uniq.len() < 3 {
            uniq.push(name);
        } else {
            overflow = true;
            break;
        }
    }
    let count_text = format!("{count} tools");
    if uniq.is_empty() {
        return (count_text, String::new());
    }
    let mut lead = uniq.join(", ");
    if overflow {
        lead.push('…');
    }
    (lead, format!(" · {count_text}"))
}

/// Split a trace header on its first `" · "` separator into lead and muted metadata.
#[must_use]
pub fn split_summary(text: &str) -> (String, Option<String>) {
    match text.split_once(" · ") {
        Some((lead, rest)) => (lead.to_string(), Some(format!(" · {rest}"))),
        None => (text.to_string(), None),
    }
}

/// Derive a `TraceSummary` from raw JSON block values in a trace section.
#[must_use]
pub fn trace_summary_values(
    blocks: &[Value],
    header: Option<&str>,
    elapsed_ms: impl Fn(&str) -> Option<u64>,
) -> TraceSummary {
    let steps: Vec<StepInfo> = blocks
        .iter()
        .filter(|b| b.get("type").and_then(Value::as_str) == Some("tool"))
        .map(|b| step_from_value(b, &elapsed_ms))
        .collect();
    summarize_steps(&steps, header)
}

/// Derive a `TraceSummary` from typed `Block` values in a trace section.
#[must_use]
pub fn trace_summary_blocks(
    blocks: &[Block],
    header: Option<&str>,
    elapsed_ms: impl Fn(&str) -> Option<u64>,
) -> TraceSummary {
    let steps: Vec<StepInfo> = blocks
        .iter()
        .filter_map(|b| match b {
            Block::Tool(t) => Some(step_from_tool(t, &elapsed_ms)),
            _ => None,
        })
        .collect();
    summarize_steps(&steps, header)
}

/// 1-based highlighted line set, ignoring zero and duplicate entries.
#[must_use]
pub fn highlight_set(lines: Option<&[u32]>) -> BTreeSet<usize> {
    lines
        .into_iter()
        .flatten()
        .filter(|&&n| n >= 1)
        .filter_map(|&n| usize::try_from(n).ok())
        .collect()
}

/// Longest line length in Unicode scalar values for zero-JS wrap heuristics.
#[must_use]
pub fn max_line_chars(text: &str) -> usize {
    text.split('\n').map(|line| line.chars().count()).max().unwrap_or(0)
}

fn step_from_value(v: &Value, elapsed_ms: &impl Fn(&str) -> Option<u64>) -> StepInfo {
    let kind = match v.get("kind").and_then(Value::as_str) {
        Some("thought") => ToolKind::Thought,
        Some("source") => ToolKind::Source,
        Some("plan") => ToolKind::Plan,
        _ => ToolKind::Tool,
    };
    let state = match v.get("state").and_then(Value::as_str) {
        Some("running") => ToolState::Running,
        Some("failed") => ToolState::Failed,
        _ => ToolState::Done,
    };
    let duration_ms = v.get("duration_ms").and_then(Value::as_u64).or_else(|| {
        (state == ToolState::Running)
            .then(|| v.get("since").and_then(Value::as_str).and_then(elapsed_ms))
            .flatten()
    });
    let items = v.get("items").and_then(Value::as_array);
    let plan_total = items.map_or(0, Vec::len);
    let plan_done = items.map_or(0, |a| {
        a.iter()
            .filter(|i| i.get("state").and_then(Value::as_str) == Some("done"))
            .count()
    });
    StepInfo {
        kind,
        state,
        duration_ms,
        plan_done,
        plan_total,
    }
}

fn step_from_tool(t: &Tool, elapsed_ms: &impl Fn(&str) -> Option<u64>) -> StepInfo {
    let kind = t.kind.clone().unwrap_or(ToolKind::Tool);
    let duration_ms = t.duration_ms.or_else(|| {
        (t.state == ToolState::Running)
            .then(|| t.since.as_deref().and_then(elapsed_ms))
            .flatten()
    });
    let items = t.items.as_deref().unwrap_or(&[]);
    let plan_total = items.len();
    let plan_done = items.iter().filter(|i| i.state == TraceItemState::Done).count();
    StepInfo {
        kind,
        state: t.state.clone(),
        duration_ms,
        plan_done,
        plan_total,
    }
}

fn summarize_steps(steps: &[StepInfo], header: Option<&str>) -> TraceSummary {
    let state = if steps.iter().any(|s| s.state == ToolState::Failed) {
        ToolState::Failed
    } else if steps.iter().any(|s| s.state == ToolState::Running) {
        ToolState::Running
    } else {
        ToolState::Done
    };
    let glyph = state_glyph(&state);
    if let Some(h) = header.filter(|s| !s.is_empty()) {
        let (lead, meta) = split_summary(h);
        return TraceSummary {
            state,
            glyph,
            lead,
            meta,
            full: h.to_string(),
        };
    }
    let full = derive_parts(steps);
    let (lead, meta) = split_summary(&full);
    TraceSummary {
        state,
        glyph,
        lead,
        meta,
        full,
    }
}

fn derive_parts(steps: &[StepInfo]) -> String {
    let mut has_thought = false;
    let mut thought_running = false;
    let mut thought_ms: u64 = 0;
    let mut tools = 0usize;
    let mut sources = 0usize;
    let mut plan_done = 0usize;
    let mut plan_total = 0usize;
    for s in steps {
        match s.kind {
            ToolKind::Thought => {
                has_thought = true;
                if s.state == ToolState::Running {
                    thought_running = true;
                }
                thought_ms = thought_ms.saturating_add(s.duration_ms.unwrap_or(0));
            }
            ToolKind::Tool | ToolKind::Other(_) => tools += 1,
            ToolKind::Source => sources += 1,
            ToolKind::Plan => {
                plan_done += s.plan_done;
                plan_total += s.plan_total;
            }
        }
    }
    let mut parts = Vec::new();
    if has_thought {
        let word = if thought_running { "Thinking" } else { "Thought" };
        if thought_ms > 0 {
            parts.push(format!("{word} {}", format_duration_ms(thought_ms)));
        } else {
            parts.push(word.to_string());
        }
    }
    if tools > 0 {
        parts.push(if tools == 1 {
            "1 tool".into()
        } else {
            format!("{tools} tools")
        });
    }
    if sources > 0 {
        parts.push(if sources == 1 {
            "1 source".into()
        } else {
            format!("{sources} sources")
        });
    }
    if plan_total > 0 {
        parts.push(format!("Plan {plan_done}/{plan_total}"));
    }
    if parts.is_empty() {
        "Trace".into()
    } else {
        parts.join(" · ")
    }
}
