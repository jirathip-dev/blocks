use std::collections::BTreeMap;

use serde_json::Value;

use super::extract_helpers::{
    collect_option_labels, confirm_destructive, extract_generic_disclosure, is_enabled, push_act, push_field_obj,
    push_kv_data, push_submit, push_submit_val, push_tap_action, shown_text, tap_href,
};
use super::{ActionItem, DataItem, DataKind, FieldItem, Inventory, ViewItem, ViewKind, INVENTORY_VERSION};
use crate::built::{children, Built};
use crate::guard::cx::{list, md_links, sends, text, Fields};
use crate::kind::Row;

/// Extracts a canonical capability and data inventory from a single Blocks `Screen`, `Modal` or `Sheet`.
pub fn extract(source: &str, screen: &Built) -> Inventory {
    let mut inv = Inventory {
        version: INVENTORY_VERSION,
        sources: if source.is_empty() {
            vec![]
        } else {
            vec![source.to_owned()]
        },
        ..Inventory::default()
    };
    if let Some(root) = screen.value().as_object() {
        walk_block(root, "", 0, "screen", &mut inv);
    }
    inv.canonicalize();
    inv
}

/// Extracts and merges a canonical inventory across multiple Blocks screens.
pub fn extract_many(screens: &[(&str, &Built)]) -> Inventory {
    let mut inv = Inventory::default();
    for (source, screen) in screens {
        inv.merge(extract(source, screen));
    }
    inv.canonicalize();
    inv
}

fn walk_block(o: &Fields, parent_at: &str, idx: usize, inherited: &str, inv: &mut Inventory) {
    let kind = text(o, "type").unwrap_or_default();
    let id = text(o, "id");
    let seg = id.map_or_else(|| format!("{kind}~{idx}"), |i| format!("{kind}#{i}"));
    let at = if parent_at.is_empty() {
        seg
    } else {
        format!("{parent_at}/{seg}")
    };
    let container = container_for(o, kind, inherited);
    record_view(o, kind, &at, inv);
    extract_kind(o, kind, &at, &container, inv);
    extract_generic_disclosure(o, kind, &at, &container, inv);
    let mut seen: BTreeMap<&str, usize> = BTreeMap::new();
    for child in child_blocks(o) {
        let ck = text(child, "type").unwrap_or_default();
        let entry = seen.entry(ck).or_default();
        let n = *entry;
        if child.get("id").is_none() {
            *entry += 1;
        }
        walk_block(child, &at, n, &container, inv);
    }
}

fn container_for(o: &Fields, kind: &str, inherited: &str) -> String {
    match kind {
        "screen" => "screen".to_owned(),
        "modal" => {
            if text(o, "variant") == Some("side") {
                "drawer".to_owned()
            } else {
                "modal".to_owned()
            }
        }
        "sheet" => "sheet".to_owned(),
        "section" => {
            if is_enabled(o, "fold") {
                "section.fold".to_owned()
            } else if is_enabled(o, "drawer") {
                "drawer".to_owned()
            } else if is_enabled(o, "side") {
                "section.side".to_owned()
            } else {
                inherited.to_owned()
            }
        }
        "toolbar" => "toolbar".to_owned(),
        "filterbar" | "filter-bar" | "filter_bar" => "filter-bar".to_owned(),
        "description-list" | "description_list" | "descriptionlist" => "description-list".to_owned(),
        "tabs" => "tabs".to_owned(),
        "hover-card" | "hover_card" | "hovercard" | "popover" => "hover-card".to_owned(),
        "form" | "config" => {
            if o.get("inline").and_then(Value::as_bool) == Some(true) {
                "filter-bar".to_owned()
            } else if inherited == "screen" {
                "form".to_owned()
            } else {
                inherited.to_owned()
            }
        }
        "table" => "table".to_owned(),
        "card" => {
            if inherited == "screen" {
                "card".to_owned()
            } else {
                inherited.to_owned()
            }
        }
        "list" => {
            if inherited == "screen" {
                "list".to_owned()
            } else {
                inherited.to_owned()
            }
        }
        _ => inherited.to_owned(),
    }
}

fn record_view(o: &Fields, kind: &str, at: &str, inv: &mut Inventory) {
    let id = text(o, "id").map(ToOwned::to_owned);
    match kind {
        "modal" | "sheet" => {
            let vk = if text(o, "variant") == Some("side") {
                ViewKind::Drawer
            } else {
                ViewKind::Modal
            };
            let label = text(o, "title").or_else(|| text(o, "id")).unwrap_or(kind).to_owned();
            inv.views.push(ViewItem {
                kind: vk,
                id,
                label,
                at: at.to_owned(),
            });
        }
        "section" => {
            let label = text(o, "header")
                .or_else(|| text(o, "title"))
                .or_else(|| text(o, "drawer"))
                .or_else(|| text(o, "id"))
                .unwrap_or("section")
                .to_owned();
            if is_enabled(o, "fold") {
                inv.views.push(ViewItem {
                    kind: ViewKind::Section,
                    id,
                    label,
                    at: at.to_owned(),
                });
            } else if is_enabled(o, "drawer") {
                inv.views.push(ViewItem {
                    kind: ViewKind::Drawer,
                    id,
                    label,
                    at: at.to_owned(),
                });
            }
        }
        "hover-card" | "hover_card" | "hovercard" | "popover" => {
            let label = text(o, "title")
                .or_else(|| text(o, "label"))
                .or_else(|| text(o, "id"))
                .unwrap_or("popover")
                .to_owned();
            inv.views.push(ViewItem {
                kind: ViewKind::Popover,
                id,
                label,
                at: at.to_owned(),
            });
        }
        _ => {}
    }
}

fn child_blocks(o: &Fields) -> Vec<&Fields> {
    let mut out: Vec<&Fields> = children(o).filter_map(Value::as_object).collect();
    if let Some(peek) = o.get("peek").and_then(Value::as_array) {
        out.extend(peek.iter().filter_map(Value::as_object));
    }
    if let Some(results) = o
        .get("search")
        .and_then(Value::as_object)
        .and_then(|s| s.get("results"))
        .and_then(Value::as_array)
    {
        out.extend(results.iter().filter_map(Value::as_object));
    }
    for key in ["tabs", "panels", "content", "modals", "sheets", "primary", "secondary"] {
        if let Some(arr) = o.get(key).and_then(Value::as_array) {
            for item in arr.iter().filter_map(Value::as_object) {
                if item.get("type").and_then(Value::as_str).is_some() {
                    out.push(item);
                } else if let Some(blocks) = item.get("blocks").and_then(Value::as_array) {
                    out.extend(blocks.iter().filter_map(Value::as_object));
                }
            }
        }
    }
    if let Some(modal) = o
        .get("modal")
        .and_then(Value::as_object)
        .filter(|m| m.get("type").and_then(Value::as_str).is_some())
    {
        out.push(modal);
    }
    out
}

fn extract_kind(o: &Fields, kind: &str, at: &str, container: &str, inv: &mut Inventory) {
    match kind {
        "screen" => extract_screen(o, at, inv),
        "modal" | "sheet" => extract_modal(o, at, container, inv),
        "section" => extract_section(o, at, container, inv),
        "button" => extract_button(o, at, container, inv),
        "row" => extract_row(o, at, container, inv),
        "card" => extract_card(o, at, container, inv),
        "table" => extract_table(o, at, inv),
        "form" | "config" => extract_form(o, at, container, inv),
        "stat" => extract_stat(o, at, container, inv),
        "gauge" => extract_gauge(o, at, inv),
        "nav" | "sidebar" => extract_nav(o, at, inv),
        "choice" | "chips" => extract_choice(o, at, container, inv),
        "composer" => extract_composer(o, at, inv),
        "import" => extract_import(o, at, inv),
        "text" | "prose" => extract_text(o, at, container, inv),
        "lines" => extract_lines(o, at, container, inv),
        _ => {}
    }
}

fn extract_screen(o: &Fields, at: &str, inv: &mut Inventory) {
    if let Some(back) = text(o, "back") {
        inv.actions.push(ActionItem {
            label: back.to_owned(),
            id: Some("back".to_owned()),
            container: "toolbar".to_owned(),
            at: at.to_owned(),
            ..ActionItem::default()
        });
    }
    for act in list(o, "actions") {
        push_act(act, "toolbar", at, inv);
    }
    if let Some(done) = o.get("done").and_then(Value::as_object) {
        push_submit(done, None, "toolbar", at, inv);
    }
    if let Some(search) = o.get("search").and_then(Value::as_object) {
        let label = text(search, "placeholder").unwrap_or("Search");
        inv.fields.push(FieldItem {
            name: "q".to_owned(),
            label: Some(label.to_owned()),
            kind: "search".to_owned(),
            container: "screen.search".to_owned(),
            at: at.to_owned(),
            ..FieldItem::default()
        });
    }
    if let Some(chrome) = o.get("chrome").and_then(Value::as_object) {
        if let Some(corner) = chrome.get("corner").and_then(Value::as_object) {
            push_act(corner, "toolbar", at, inv);
        }
        if let Some(search) = chrome.get("search").and_then(Value::as_object) {
            push_field_obj(search, "screen.search", at, inv);
        }
    }
    extract_screen_call_and_footer(o, at, inv);
}

fn extract_screen_call_and_footer(o: &Fields, at: &str, inv: &mut Inventory) {
    if let Some(call) = o.get("call").and_then(Value::as_object) {
        if let Some(tap) = call.get("tap").and_then(Value::as_object) {
            push_act(tap, "toolbar", at, inv);
        }
        if let Some(end) = call.get("end").and_then(Value::as_object) {
            push_act(end, "toolbar", at, inv);
        }
    }
    if let Some(footer) = o.get("footer").and_then(Value::as_object) {
        if let Some(title) = text(footer, "title") {
            inv.data.push(DataItem {
                kind: DataKind::Summary,
                key: None,
                label: title.to_owned(),
                container: "footer".to_owned(),
                at: at.to_owned(),
            });
        }
        for act in list(footer, "actions") {
            push_act(act, "footer", at, inv);
        }
        if let Some(primary) = footer.get("primary").and_then(Value::as_object) {
            push_act(primary, "footer", at, inv);
        }
    }
}

fn extract_modal(o: &Fields, at: &str, container: &str, inv: &mut Inventory) {
    for act in list(o, "actions") {
        push_act(act, container, at, inv);
    }
    if let Some(done) = o.get("done").and_then(Value::as_object) {
        push_submit(done, None, container, at, inv);
    }
    if let Some(ok) = text(o, "ok") {
        let destructive = o.get("destructive").and_then(Value::as_bool) == Some(true);
        let confirm = text(o, "variant") == Some("alert");
        inv.actions.push(ActionItem {
            label: ok.to_owned(),
            id: text(o, "id").map(ToOwned::to_owned),
            destructive,
            confirm,
            container: container.to_owned(),
            at: at.to_owned(),
            ..ActionItem::default()
        });
    }
}

fn extract_section(o: &Fields, at: &str, container: &str, inv: &mut Inventory) {
    for act in list(o, "bar") {
        push_act(act, "toolbar", at, inv);
    }
    if let Some(foot) = o.get("foot").and_then(Value::as_object) {
        if let Some(p) = foot.get("profile").and_then(Value::as_object) {
            push_act(p, container, at, inv);
        }
        if let Some(q) = foot.get("quick").and_then(Value::as_object) {
            push_act(q, container, at, inv);
        }
    }
}

fn extract_button(o: &Fields, at: &str, container: &str, inv: &mut Inventory) {
    let label = text(o, "label").unwrap_or_default().to_owned();
    let id = sends(o).map(ToOwned::to_owned);
    let href = tap_href(o.get("tap").and_then(Value::as_object)).or_else(|| text(o, "href").map(ToOwned::to_owned));
    let confirm = is_enabled(o, "confirm");
    let destructive = matches!(text(o, "tone"), Some("bad" | "danger"))
        || text(o, "style") == Some("destructive")
        || o.get("destructive").and_then(Value::as_bool) == Some(true)
        || confirm_destructive(o);
    if !label.is_empty() || id.is_some() || href.is_some() {
        inv.actions.push(ActionItem {
            label,
            id,
            href,
            destructive,
            confirm,
            container: container.to_owned(),
            at: at.to_owned(),
        });
    }
    for sub in list(o, "menu") {
        push_act(sub, "button.menu", at, inv);
    }
}

fn extract_row(o: &Fields, at: &str, container: &str, inv: &mut Inventory) {
    let row_ctx = if container == "list" || container == "screen" {
        "row"
    } else {
        container
    };
    if let Some(btn) = o.get("button").and_then(Value::as_object) {
        push_act(btn, row_ctx, at, inv);
    }
    if let Some(act) = o.get("action").and_then(Value::as_object) {
        push_act(act, row_ctx, at, inv);
    }
    if Row::holds_acts(o, "buttons") {
        for btn in list(o, "buttons") {
            push_act(btn, row_ctx, at, inv);
        }
    }
    for act in list(o, "swipe") {
        push_act(act, "row.swipe", at, inv);
    }
    for act in list(o, "menu") {
        push_act(act, "row.menu", at, inv);
    }
    if let Some(tap) = o.get("tap").and_then(Value::as_object) {
        push_tap_action(tap, text(o, "title").unwrap_or_default(), row_ctx, at, inv);
    }
    if let Some(tick) = o.get("tick").and_then(Value::as_object) {
        if let Some(action) = text(tick, "action") {
            inv.actions.push(ActionItem {
                label: text(o, "title").unwrap_or(action).to_owned(),
                id: Some(action.to_owned()),
                container: row_ctx.to_owned(),
                at: at.to_owned(),
                ..ActionItem::default()
            });
        }
    }
    extract_badge_popovers(o, at, inv);
    extract_row_data_and_rounds(o, at, container, row_ctx, inv);
}

fn extract_row_data_and_rounds(o: &Fields, at: &str, container: &str, row_ctx: &str, inv: &mut Inventory) {
    let title = text(o, "title").unwrap_or_default();
    let has_data = o.get("value").is_some_and(|v| !v.is_null())
        || o.get("subtitle").is_some_and(|v| !v.is_null())
        || o.get("badge").is_some_and(|v| !v.is_null())
        || o.get("meta").is_some_and(|v| !v.is_null());
    if !title.is_empty() && has_data {
        inv.data.push(DataItem {
            kind: DataKind::Field,
            key: text(o, "key").map(ToOwned::to_owned),
            label: title.to_owned(),
            container: container.to_owned(),
            at: at.to_owned(),
        });
    }
    for round in list(o, "rounds") {
        if let Some(tap) = round.get("tap").and_then(Value::as_object) {
            push_tap_action(tap, text(round, "name").unwrap_or_default(), row_ctx, at, inv);
        }
        for link in list(round, "links") {
            if let Some(tap) = link.get("tap").and_then(Value::as_object) {
                push_tap_action(tap, text(link, "label").unwrap_or_default(), row_ctx, at, inv);
            }
        }
    }
}

fn extract_card(o: &Fields, at: &str, container: &str, inv: &mut Inventory) {
    for act in list(o, "menu") {
        push_act(act, "card.menu", at, inv);
    }
    if let Some(tap) = o.get("tap").and_then(Value::as_object) {
        push_tap_action(tap, text(o, "title").unwrap_or_default(), container, at, inv);
    }
    extract_badge_popovers(o, at, inv);
    if is_enabled(o, "fold") {
        inv.views.push(ViewItem {
            kind: ViewKind::Section,
            id: text(o, "id").map(ToOwned::to_owned),
            label: text(o, "title").or_else(|| text(o, "id")).unwrap_or("card").to_owned(),
            at: at.to_owned(),
        });
    }
}

fn extract_badge_popovers(o: &Fields, at: &str, inv: &mut Inventory) {
    if let Some(badge) = o.get("badge").and_then(Value::as_object) {
        extract_popover(badge, at, inv);
    }
    for chip in list(o, "badges") {
        extract_popover(chip, at, inv);
        if let Some(tap) = chip.get("tap").and_then(Value::as_object) {
            let label = shown_text(chip.get("text")).unwrap_or_default();
            push_tap_action(tap, &label, "chip", at, inv);
        }
    }
}

fn extract_popover(holder: &Fields, at: &str, inv: &mut Inventory) {
    let Some(pop) = holder.get("popover").and_then(Value::as_object) else {
        return;
    };
    let title = text(pop, "title").or_else(|| text(holder, "text")).unwrap_or("popover");
    inv.views.push(ViewItem {
        kind: ViewKind::Popover,
        id: None,
        label: title.to_owned(),
        at: at.to_owned(),
    });
    if let Some(items) = pop.get("items").and_then(Value::as_array) {
        for item in items {
            if let Some(s) = item.as_str() {
                push_popover_label(s, at, inv);
            } else if let Some(obj) = item.as_object() {
                if let Some(t) = shown_text(obj.get("text")) {
                    push_popover_label(&t, at, inv);
                } else {
                    push_kv_data(obj, "hover-card", at, inv);
                }
            }
        }
    }
}

fn push_popover_label(s: &str, at: &str, inv: &mut Inventory) {
    let label = s.split_once(':').map_or(s, |(k, _)| k).trim();
    if !label.is_empty() {
        inv.data.push(DataItem {
            kind: DataKind::Field,
            key: None,
            label: label.to_owned(),
            container: "hover-card".to_owned(),
            at: at.to_owned(),
        });
    }
}

fn extract_table(o: &Fields, at: &str, inv: &mut Inventory) {
    for col in list(o, "columns") {
        extract_table_column(col, at, inv);
    }
    extract_table_summaries(o, at, inv);
    if o.get("filter").and_then(Value::as_bool) == Some(true) {
        inv.fields.push(FieldItem {
            name: "filter".to_owned(),
            label: Some("Filter".to_owned()),
            kind: "search".to_owned(),
            container: "table.filter".to_owned(),
            at: at.to_owned(),
            ..FieldItem::default()
        });
    }
    if let Some(sel) = o.get("select").and_then(Value::as_object) {
        for act in list(sel, "actions") {
            let label = text(act, "label").unwrap_or_default().to_owned();
            let id = text(act, "action").map(ToOwned::to_owned);
            let destructive = act.get("bad").and_then(Value::as_bool) == Some(true);
            inv.actions.push(ActionItem {
                label,
                id,
                destructive,
                container: "table.bulk".to_owned(),
                at: at.to_owned(),
                ..ActionItem::default()
            });
        }
    }
    if let Some(exports) = o.get("export").and_then(Value::as_array) {
        for fmt in exports.iter().filter_map(Value::as_str) {
            inv.actions.push(ActionItem {
                label: format!("Export {}", fmt.to_ascii_uppercase()),
                id: Some(format!("export-{}", fmt.to_ascii_lowercase())),
                container: "table.export".to_owned(),
                at: at.to_owned(),
                ..ActionItem::default()
            });
        }
    }
    let act_cols: Vec<&str> = list(o, "columns")
        .filter(|c| text(c, "kind") == Some("act"))
        .filter_map(|c| text(c, "id"))
        .collect();
    for row in list(o, "rows") {
        if let Some(tap) = row.get("tap").and_then(Value::as_object) {
            let label = text(tap, "action").or_else(|| text(row, "id")).unwrap_or("row");
            push_tap_action(tap, label, "table", at, inv);
        }
        if let Some(cells) = row.get("cells").and_then(Value::as_object) {
            for col_id in &act_cols {
                if let Some(act) = cells.get(*col_id).and_then(Value::as_object) {
                    let inner = act.get("value").and_then(Value::as_object).unwrap_or(act);
                    if inner.contains_key("label") {
                        push_act(inner, "table", at, inv);
                    }
                }
            }
        }
    }
}

fn extract_table_column(col: &Fields, at: &str, inv: &mut Inventory) {
    let col_id = text(col, "id").or_else(|| text(col, "key")).map(ToOwned::to_owned);
    let col_label = text(col, "label")
        .or_else(|| text(col, "id"))
        .or_else(|| text(col, "key"))
        .unwrap_or_default()
        .to_owned();
    if !col_label.is_empty() || col_id.is_some() {
        inv.data.push(DataItem {
            kind: DataKind::Column,
            key: col_id.clone(),
            label: col_label.clone(),
            container: "table".to_owned(),
            at: at.to_owned(),
        });
    }
    if col.get("facet").and_then(Value::as_bool) == Some(true) {
        let opts = collect_option_labels(col.get("options"));
        inv.fields.push(FieldItem {
            name: col_id.clone().unwrap_or_else(|| col_label.clone()),
            label: (!col_label.is_empty()).then_some(col_label.clone()),
            kind: "facet".to_owned(),
            required: false,
            options: opts,
            container: "table.facet".to_owned(),
            at: at.to_owned(),
        });
    }
    if let Some(total) = text(col, "total") {
        inv.data.push(DataItem {
            kind: DataKind::Summary,
            key: col_id,
            label: if col_label.is_empty() {
                total.to_owned()
            } else {
                format!("{col_label} {total}")
            },
            container: "table.total".to_owned(),
            at: at.to_owned(),
        });
    }
}

fn extract_table_summaries(o: &Fields, at: &str, inv: &mut Inventory) {
    let push_sum = |obj: &Fields, inv: &mut Inventory| {
        if let Some(label) = text(obj, "label").or_else(|| text(obj, "title")) {
            inv.data.push(DataItem {
                kind: DataKind::Summary,
                key: text(obj, "key").or_else(|| text(obj, "id")).map(ToOwned::to_owned),
                label: label.to_owned(),
                container: "table.total".to_owned(),
                at: at.to_owned(),
            });
        }
    };
    if let Some(sum) = o.get("summary").and_then(Value::as_object) {
        push_sum(sum, inv);
    }
    for tot in list(o, "totals") {
        push_sum(tot, inv);
    }
}

fn extract_form(o: &Fields, at: &str, container: &str, inv: &mut Inventory) {
    push_submit_val(o, container, at, inv);
    if let Some(beside) = o.get("beside").and_then(Value::as_object) {
        push_act(beside, container, at, inv);
    }
    for field in list(o, "fields") {
        push_field_obj(field, container, at, inv);
    }
    for group in list(o, "groups") {
        let g_ctx = if is_enabled(group, "fold") {
            inv.views.push(ViewItem {
                kind: ViewKind::Section,
                id: text(group, "id").map(ToOwned::to_owned),
                label: text(group, "label").unwrap_or("group").to_owned(),
                at: at.to_owned(),
            });
            "section.fold"
        } else {
            container
        };
        for field in list(group, "fields") {
            push_field_obj(field, g_ctx, at, inv);
        }
    }
}

fn extract_stat(o: &Fields, at: &str, container: &str, inv: &mut Inventory) {
    let stat_ctx = if container == "screen" { "stat" } else { container };
    if let Some(label) = text(o, "label") {
        inv.data.push(DataItem {
            kind: DataKind::Stat,
            key: text(o, "key").map(ToOwned::to_owned),
            label: label.to_owned(),
            container: stat_ctx.to_owned(),
            at: at.to_owned(),
        });
    }
    let mut tile_opts = vec![];
    for tile in list(o, "items") {
        let label = text(tile, "label").unwrap_or_default().to_owned();
        let tid = text(tile, "key").or_else(|| text(tile, "id")).map(ToOwned::to_owned);
        if !label.is_empty() {
            tile_opts.push(label.clone());
            inv.data.push(DataItem {
                kind: DataKind::Stat,
                key: tid,
                label,
                container: stat_ctx.to_owned(),
                at: at.to_owned(),
            });
        }
    }
    if let Some(pick) = o.get("pick").and_then(Value::as_object) {
        if let Some(name) = text(pick, "name") {
            inv.fields.push(FieldItem {
                name: name.to_owned(),
                label: Some(name.to_owned()),
                kind: "facet".to_owned(),
                required: false,
                options: tile_opts,
                container: "filter-bar".to_owned(),
                at: at.to_owned(),
            });
        }
    }
}

fn extract_gauge(o: &Fields, at: &str, inv: &mut Inventory) {
    if let Some(title) = text(o, "title") {
        inv.data.push(DataItem {
            kind: DataKind::Stat,
            key: text(o, "key").map(ToOwned::to_owned),
            label: title.to_owned(),
            container: "gauge".to_owned(),
            at: at.to_owned(),
        });
    }
    for side in list(o, "sides") {
        if let Some(label) = text(side, "label") {
            inv.data.push(DataItem {
                kind: DataKind::Stat,
                key: None,
                label: label.to_owned(),
                container: "gauge".to_owned(),
                at: at.to_owned(),
            });
        }
    }
}

fn extract_nav(o: &Fields, at: &str, inv: &mut Inventory) {
    let is_bar = text(o, "variant") == Some("bar");
    if let Some(brand) = o.get("brand").and_then(Value::as_object) {
        push_nav_link(brand, "nav", at, false, inv);
    }
    for group in list(o, "groups") {
        for link in list(group, "links") {
            push_nav_link(link, "nav", at, is_bar, inv);
            for child in list(link, "children") {
                push_nav_link(child, "nav", at, false, inv);
            }
        }
    }
    for foot in list(o, "footer") {
        if foot.get("href").is_some() {
            push_nav_link(foot, "nav", at, false, inv);
        }
        for act in list(foot, "menu") {
            push_act(act, "nav.menu", at, inv);
        }
    }
}

fn push_nav_link(link: &Fields, container: &str, at: &str, as_tab: bool, inv: &mut Inventory) {
    let label = text(link, "label").unwrap_or_default().to_owned();
    let href = text(link, "href").map(ToOwned::to_owned);
    if !label.is_empty() || href.is_some() {
        inv.actions.push(ActionItem {
            label: label.clone(),
            href: href.clone(),
            container: container.to_owned(),
            at: at.to_owned(),
            ..ActionItem::default()
        });
    }
    if as_tab && !label.is_empty() {
        inv.views.push(ViewItem {
            kind: ViewKind::Tab,
            id: href,
            label,
            at: at.to_owned(),
        });
    }
}

fn extract_choice(o: &Fields, at: &str, container: &str, inv: &mut Inventory) {
    let opts = collect_option_labels(o.get("options"));
    if let Some(name) = text(o, "name").or_else(|| text(o, "question")) {
        inv.fields.push(FieldItem {
            name: name.to_owned(),
            label: text(o, "question").or_else(|| text(o, "name")).map(ToOwned::to_owned),
            kind: "choice".to_owned(),
            required: false,
            options: opts,
            container: if container == "screen" {
                "filter-bar".to_owned()
            } else {
                container.to_owned()
            },
            at: at.to_owned(),
        });
    }
    for opt in list(o, "options") {
        let label = text(opt, "label").unwrap_or_default();
        if let Some(tap) = opt.get("tap").and_then(Value::as_object) {
            push_tap_action(tap, label, container, at, inv);
        }
        for act in list(opt, "acts") {
            push_act(act, "choice.menu", at, inv);
        }
    }
}

fn extract_composer(o: &Fields, at: &str, inv: &mut Inventory) {
    if let Some(action) = text(o, "action") {
        let label = text(o, "label").unwrap_or("Send");
        inv.actions.push(ActionItem {
            label: label.to_owned(),
            id: Some(action.to_owned()),
            container: "composer".to_owned(),
            at: at.to_owned(),
            ..ActionItem::default()
        });
    }
    if let Some(acts) = o.get("acts").and_then(Value::as_object) {
        for (k, v) in acts {
            if let Some(act) = v.as_str() {
                inv.actions.push(ActionItem {
                    label: k.clone(),
                    id: Some(act.to_owned()),
                    container: "composer".to_owned(),
                    at: at.to_owned(),
                    ..ActionItem::default()
                });
            }
        }
    }
    if let Some(add) = o.get("add").and_then(Value::as_object) {
        push_act(add, "composer", at, inv);
    }
    for chip in list(o, "chips") {
        if let Some(name) = text(chip, "name") {
            let opts = collect_option_labels(chip.get("all"));
            inv.fields.push(FieldItem {
                name: name.to_owned(),
                label: Some(name.to_owned()),
                kind: "choice".to_owned(),
                options: opts,
                container: "composer".to_owned(),
                at: at.to_owned(),
                ..FieldItem::default()
            });
        }
    }
}

fn extract_import(o: &Fields, at: &str, inv: &mut Inventory) {
    if let Some(action) = text(o, "action") {
        inv.actions.push(ActionItem {
            label: text(o, "title").unwrap_or("Import").to_owned(),
            id: Some(action.to_owned()),
            container: "import".to_owned(),
            at: at.to_owned(),
            ..ActionItem::default()
        });
    }
    if let Some(tpl) = o.get("template").and_then(Value::as_object) {
        if let Some(src) = text(tpl, "src") {
            inv.actions.push(ActionItem {
                label: text(tpl, "name").unwrap_or("Template").to_owned(),
                href: Some(src.to_owned()),
                container: "import".to_owned(),
                at: at.to_owned(),
                ..ActionItem::default()
            });
        }
    }
    for col in list(o, "columns") {
        let name = text(col, "key").or_else(|| text(col, "label")).unwrap_or_default();
        if !name.is_empty() {
            inv.fields.push(FieldItem {
                name: name.to_owned(),
                label: text(col, "label").map(ToOwned::to_owned),
                kind: text(col, "type").unwrap_or("text").to_owned(),
                required: col.get("required").and_then(Value::as_bool) == Some(true),
                options: collect_option_labels(col.get("values")),
                container: "import".to_owned(),
                at: at.to_owned(),
            });
        }
    }
}

fn extract_text(o: &Fields, at: &str, container: &str, inv: &mut Inventory) {
    if let Some(md) = text(o, "markdown") {
        for url in md_links(md) {
            inv.actions.push(ActionItem {
                label: url.to_owned(),
                href: Some(url.to_owned()),
                container: container.to_owned(),
                at: at.to_owned(),
                ..ActionItem::default()
            });
        }
    }
}

fn extract_lines(o: &Fields, at: &str, container: &str, inv: &mut Inventory) {
    let lines_ctx = if container == "screen" { "lines" } else { container };
    push_submit_val(o, lines_ctx, at, inv);
    for col in list(o, "columns") {
        push_field_obj(col, lines_ctx, at, inv);
    }
    for field in list(o, "detail") {
        push_field_obj(field, "lines.detail", at, inv);
    }
    if let Some(sums) = o.get("sum").and_then(Value::as_array) {
        for col_name in sums.iter().filter_map(Value::as_str).filter(|s| !s.is_empty()) {
            let label = list(o, "columns")
                .find(|c| text(c, "name") == Some(col_name))
                .and_then(|c| text(c, "label"))
                .map_or_else(|| format!("{col_name} total"), |l| format!("{l} total"));
            inv.data.push(DataItem {
                kind: DataKind::Summary,
                key: Some(col_name.to_owned()),
                label,
                container: "lines.total".to_owned(),
                at: at.to_owned(),
            });
        }
    }
    for item in list(o, "items") {
        for act in list(item, "menu") {
            push_act(act, "lines.menu", at, inv);
        }
        if item.get("values").is_none() {
            push_kv_data(item, lines_ctx, at, inv);
        }
    }
}
