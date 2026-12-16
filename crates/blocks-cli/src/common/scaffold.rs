use blocks_core::Block;
use serde::Serialize;
use serde_json::{Map, Value};

mod templates;

pub(crate) struct Archetype {
    pub(crate) name: &'static str,
    pub(crate) default_title: &'static str,
    pub(crate) summary: &'static str,
    pub(crate) primitives: &'static [&'static str],
    pub(crate) build: fn(&str) -> Block,
}

pub(crate) const ARCHETYPES: &[Archetype] = &[
    Archetype {
        name: "ops-dashboard",
        default_title: "Operations",
        summary: "KPI Stat tiles with sparklines and pick filter, hairlined List with overflow menu and peek, and status footer",
        primitives: &["screen", "stat", "section", "list", "row"],
        build: templates::ops_dashboard,
    },
    Archetype {
        name: "dense-table-crud",
        default_title: "Orders",
        summary: "Top-bar overflow actions, inline and folded filter facets, pinned 10-column Table with column picker and totals, and create/edit modal trigger",
        primitives: &["screen", "form", "section", "table"],
        build: templates::dense_table_crud,
    },
    Archetype {
        name: "master-detail",
        default_title: "Queue inspector",
        summary: "Filterable hairlined side rail with phone drawer, detail tab choice, primary key-value list, and folded secondary metadata",
        primitives: &["screen", "section", "form", "list", "row", "choice"],
        build: templates::master_detail,
    },
    Archetype {
        name: "settings-form",
        default_title: "Workspace settings",
        summary: "Narrow grouped Config sections with collapsible credentials group, unified inputs, and sticky save/discard footer",
        primitives: &["screen", "config"],
        build: templates::settings_form,
    },
    Archetype {
        name: "approval-detail",
        default_title: "Approval #418",
        summary: "Status header, primary and folded metadata lists, activity Timeline, and approve/reject footer with destructive confirm",
        primitives: &["screen", "section", "list", "row", "timeline"],
        build: templates::approval_detail,
    },
    Archetype {
        name: "agent-chat",
        default_title: "Agent console",
        summary: "Message stream with inline Tool trace blocks, quick follow-up Choice options, and Composer with model chips and attachment menu",
        primitives: &["screen", "message", "tool", "text", "choice", "composer"],
        build: templates::agent_chat,
    },
];

#[derive(Serialize)]
struct ArchetypeInfo {
    name: &'static str,
    default_title: &'static str,
    summary: &'static str,
    primitives: &'static [&'static str],
}

#[derive(Serialize)]
struct ListArchetypesOut {
    count: usize,
    archetypes: Vec<ArchetypeInfo>,
}

#[derive(Serialize)]
struct ScaffoldScreenOut {
    archetype: &'static str,
    title: String,
    summary: &'static str,
    primitives: &'static [&'static str],
    screen: Block,
}

pub(crate) fn find(name: &str) -> Result<&'static Archetype, String> {
    ARCHETYPES
        .iter()
        .find(|a| a.name == name)
        .ok_or_else(|| format!("unknown archetype `{name}`; available: {}", valid_names()))
}

fn valid_names() -> String {
    ARCHETYPES.iter().map(|a| a.name).collect::<Vec<_>>().join(", ")
}

pub(crate) fn mcp_scaffold_screen(args: &Map<String, Value>) -> Result<Value, String> {
    let list_flag = args.get("list").and_then(Value::as_bool).unwrap_or(false);
    let archetype = args
        .get("archetype")
        .and_then(Value::as_str)
        .map(str::trim)
        .filter(|s| !s.is_empty());
    let Some(name) = archetype.filter(|_| !list_flag) else {
        let archetypes: Vec<ArchetypeInfo> = ARCHETYPES
            .iter()
            .map(|a| ArchetypeInfo {
                name: a.name,
                default_title: a.default_title,
                summary: a.summary,
                primitives: a.primitives,
            })
            .collect();
        return serde_json::to_value(ListArchetypesOut {
            count: archetypes.len(),
            archetypes,
        })
        .map_err(|e| e.to_string());
    };
    let spec = find(name)?;
    let title = match args.get("title") {
        None | Some(Value::Null) => spec.default_title.to_owned(),
        Some(Value::String(s)) if !s.trim().is_empty() => s.trim().to_owned(),
        Some(_) => return Err("`title` must be a non-empty string".to_owned()),
    };
    let screen = (spec.build)(&title);
    serde_json::to_value(ScaffoldScreenOut {
        archetype: spec.name,
        title,
        summary: spec.summary,
        primitives: spec.primitives,
        screen,
    })
    .map_err(|e| e.to_string())
}
