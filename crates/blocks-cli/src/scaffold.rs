use blocks::Block;
use serde::Serialize;
use serde_json::{Map, Value};

use crate::scaffold_templates;

pub(crate) struct Archetype {
    pub(crate) name: &'static str,
    pub(crate) default_title: &'static str,
    pub(crate) summary: &'static str,
    pub(crate) primitives: &'static [&'static str],
    build: fn(&str) -> Block,
}

const ARCHETYPES: &[Archetype] = &[
    Archetype {
        name: "ops-dashboard",
        default_title: "Operations",
        summary: "KPI Stat tiles with sparklines and pick filter, hairlined List with overflow menu and peek, and status footer",
        primitives: &["screen", "stat", "section", "list", "row"],
        build: scaffold_templates::ops_dashboard,
    },
    Archetype {
        name: "dense-table-crud",
        default_title: "Orders",
        summary: "Top-bar overflow actions, inline and folded filter facets, pinned 10-column Table with column picker and totals, and create/edit modal trigger",
        primitives: &["screen", "form", "section", "table"],
        build: scaffold_templates::dense_table_crud,
    },
    Archetype {
        name: "master-detail",
        default_title: "Queue inspector",
        summary: "Filterable hairlined side rail with phone drawer, detail tab choice, primary key-value list, and folded secondary metadata",
        primitives: &["screen", "section", "form", "list", "row", "choice"],
        build: scaffold_templates::master_detail,
    },
    Archetype {
        name: "settings-form",
        default_title: "Workspace settings",
        summary: "Narrow grouped Config sections with collapsible credentials group, unified inputs, and sticky save/discard footer",
        primitives: &["screen", "config"],
        build: scaffold_templates::settings_form,
    },
    Archetype {
        name: "approval-detail",
        default_title: "Approval #418",
        summary: "Status header, primary and folded metadata lists, activity Timeline, and approve/reject footer with destructive confirm",
        primitives: &["screen", "section", "list", "row", "timeline"],
        build: scaffold_templates::approval_detail,
    },
    Archetype {
        name: "agent-chat",
        default_title: "Agent console",
        summary: "Message stream with inline Tool trace blocks, quick follow-up Choice options, and Composer with model chips and attachment menu",
        primitives: &["screen", "message", "tool", "text", "choice", "composer"],
        build: scaffold_templates::agent_chat,
    },
];

const SCAFFOLD_USAGE: &str =
    "usage: blocks scaffold --list | blocks scaffold <archetype> [--title <title>] [--out <path>]";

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

#[derive(Default)]
struct Args {
    list: bool,
    help: bool,
    archetype: Option<String>,
    title: Option<String>,
    out: Option<String>,
}

fn find(name: &str) -> Result<&'static Archetype, String> {
    ARCHETYPES
        .iter()
        .find(|a| a.name == name)
        .ok_or_else(|| format!("unknown archetype `{name}`; available: {}", valid_names()))
}

fn valid_names() -> String {
    ARCHETYPES.iter().map(|a| a.name).collect::<Vec<_>>().join(", ")
}

fn parse_args(args: &[String]) -> Result<Args, String> {
    let mut parsed = Args::default();
    let mut it = args.iter();
    while let Some(arg) = it.next() {
        match arg.as_str() {
            "--help" | "-h" => parsed.help = true,
            "--list" | "-l" => parsed.list = true,
            "--title" => {
                let val = it.next().cloned().ok_or_else(|| "--title needs a value".to_owned())?;
                if val.trim().is_empty() {
                    return Err("--title must not be empty".to_owned());
                }
                parsed.title = Some(val);
            }
            "--out" => {
                let val = it.next().cloned().ok_or_else(|| "--out needs a value".to_owned())?;
                parsed.out = Some(val);
            }
            other if other.starts_with('-') => {
                return Err(format!("{other}: unknown flag; {SCAFFOLD_USAGE}"));
            }
            name => {
                if parsed.archetype.is_some() {
                    return Err(format!("unexpected argument `{name}`; {SCAFFOLD_USAGE}"));
                }
                parsed.archetype = Some(name.to_owned());
            }
        }
    }
    Ok(parsed)
}

pub(crate) fn run(args: &[String]) -> Result<bool, String> {
    let parsed = parse_args(args)?;
    if parsed.help {
        return crate::write(None, &format!("{SCAFFOLD_USAGE}\n")).map(|()| true);
    }
    if parsed.list {
        if parsed.archetype.is_some() || parsed.title.is_some() || parsed.out.is_some() {
            return Err(format!(
                "--list cannot be combined with archetype or output flags; {SCAFFOLD_USAGE}"
            ));
        }
        let mut lines = String::new();
        for item in ARCHETYPES {
            lines.push_str(&format!("{:<18} {}\n", item.name, item.summary));
        }
        return crate::write(None, &lines).map(|()| true);
    }
    let Some(name) = parsed.archetype.as_deref() else {
        return Err(SCAFFOLD_USAGE.to_owned());
    };
    let spec = find(name)?;
    let title = parsed.title.as_deref().unwrap_or(spec.default_title);
    let block = (spec.build)(title);
    let body = crate::json(&block)?;
    crate::write(parsed.out.as_ref(), &body)?;
    Ok(true)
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
