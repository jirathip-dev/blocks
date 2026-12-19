use std::collections::BTreeMap;

use blocks_core::{
    Act, Align, Bar, Block, BulkAction, Cell, Choice, ChoiceOption, Column, ColumnKind, Composer, ComposerChip,
    Confirm, ExportFormat, Field, FieldGroup, FieldValue, Fields, Form, Label, List, Message, PhonePart, Picked,
    PickerField, PickerLook, Role, Row, Screen, ScreenFooter, ScreenWidth, SearchField, SecretField, Section,
    SectionEdge, SectionFold, Shown, SliderField, Stat, StatPick, Table, TablePhone, TableRow, TableSelect, Tap, Text,
    TextField, Tile, TimeBar, TimeRow, Timeline, ToggleField, Tone, Toned, Tool, ToolState, Total,
};
use serde_json::{Number, Value};

fn act(label: &str, action: &str) -> Act {
    Act {
        label: label.into(),
        action: Some(action.into()),
        ..Act::default()
    }
}

fn act_icon(label: &str, icon: &str, action: &str) -> Act {
    Act {
        icon: Some(icon.into()),
        ..act(label, action)
    }
}

fn destructive_act(label: &str, action: &str, title: &str, message: &str, ok: &str) -> Act {
    Act {
        tone: Some(Tone::Bad),
        confirm: Some(Confirm {
            title: title.into(),
            message: Some(message.into()),
            ok: Some(ok.into()),
            destructive: Some(true),
        }),
        ..act(label, action)
    }
}

fn overflow_menu(items: Vec<Act>) -> Act {
    Act {
        label: "More".into(),
        icon: Some("more".into()),
        menu: Some(items),
        ..Act::default()
    }
}

fn label(text: &str, tone: Tone) -> Label {
    Label {
        text: Shown::Text(text.into()),
        tone: Some(tone),
        ..Label::default()
    }
}

fn kv_row(id: &str, title: &str, value: &str) -> Block {
    Block::Row(Box::new(Row::new(title).id(id).value(Shown::Text(value.into()))))
}

fn kv_badge_row(id: &str, title: &str, badge_text: &str, tone: Tone) -> Block {
    Block::Row(Box::new(Row::new(title).id(id).badge(label(badge_text, tone))))
}

fn tap_action(action: &str, key: &str, val: &str) -> Tap {
    let mut values = Fields::new();
    values.insert(key.into(), Value::String(val.into()));
    Tap {
        action: Some(action.into()),
        values: Some(values),
        ..Tap::default()
    }
}

fn tap_sheet(sheet: &str, key: &str, val: &str) -> Tap {
    let mut values = Fields::new();
    values.insert(key.into(), Value::String(val.into()));
    Tap {
        sheet: Some(sheet.into()),
        values: Some(values),
        ..Tap::default()
    }
}

fn nums(values: &[u32]) -> Vec<Number> {
    values.iter().copied().map(Number::from).collect()
}

fn stat_tile(id: &str, label: &str, value: u32, tone: Option<Tone>, spark: &[u32]) -> Tile {
    Tile {
        id: Some(id.into()),
        label: label.into(),
        value: Shown::Number(value.into()),
        unit: None,
        tone,
        spark: Some(nums(spark)),
        figure: None,
    }
}

fn choice_opt(value: &str, label: &str) -> ChoiceOption {
    ChoiceOption {
        value: value.into(),
        label: label.into(),
        ..ChoiceOption::default()
    }
}

fn ops_row(id: &str, key: &str, title: &str, sub: &str, age: &str, pct: u8, tone: Tone, peek_md: &str) -> Block {
    let bar = Bar {
        label: format!("{pct}%"),
        value: pct,
        tone: Some(tone.clone()),
        sub: None,
    };
    let peek = vec![Block::Text(Box::new(
        Text::new().id(format!("{id}-peek")).markdown(peek_md),
    ))];
    let menu = vec![
        act("Open logs", "open-lane-logs"),
        act("Retry step", "retry-lane"),
        destructive_act(
            "Stop lane",
            "stop-lane",
            &format!("Stop {key}?"),
            "Active work in this lane will stop and require a restart.",
            "Stop lane",
        ),
    ];
    Block::Row(Box::new(
        Row::new(title)
            .id(id)
            .key(key)
            .subtitle(Toned::Text(sub.into()))
            .value(Shown::Text(age.into()))
            .badge(label(if pct == 100 { "Ready" } else { "Running" }, tone))
            .bar(bar)
            .tap(tap_sheet("lane-inspector", "id", id))
            .peek(peek)
            .menu(menu),
    ))
}

fn ops_lanes_section() -> Block {
    let rows = vec![
        ops_row(
            "lane-1156",
            "#1156",
            "Dense-screen packing guide",
            "impl · staging",
            "4m",
            72,
            Tone::Ok,
            "**#1156** · 0 check findings · branch `issue-1156`",
        ),
        ops_row(
            "lane-1155",
            "#1155",
            "Zero-loss refactor contract",
            "impl · staging",
            "9m",
            48,
            Tone::Info,
            "**#1155** · running parser tests · branch `issue-1155`",
        ),
        ops_row(
            "lane-1092",
            "#1092",
            "Icon tiles & inset frames",
            "review · staging",
            "16m",
            100,
            Tone::Warn,
            "**#1092** · awaiting final review round",
        ),
    ];
    Block::Section(Box::new(
        Section::new(vec![Block::List(Box::new(
            List::new(rows).id("ops-lanes").empty("No active lanes."),
        ))])
        .id("ops-lanes-section")
        .header("Active lanes"),
    ))
}

pub(crate) fn ops_dashboard(title: &str) -> Block {
    let kpis = Stat::new()
        .id("ops-kpis")
        .pick(StatPick {
            name: "lane_filter".into(),
            default: Some("all".into()),
        })
        .items(vec![
            stat_tile("all", "Active lanes", 12, None, &[6, 8, 9, 11, 12]),
            stat_tile("blocked", "Needs attention", 2, Some(Tone::Warn), &[0, 1, 1, 3, 2]),
            stat_tile("merged", "Merged 24h", 19, Some(Tone::Ok), &[11, 14, 15, 17, 19]),
            Tile {
                unit: Some("m".into()),
                ..stat_tile("p95", "Queue p95", 14, Some(Tone::Info), &[18, 16, 15, 14, 14])
            },
        ]);
    let actions = vec![
        act_icon("New run", "plus", "new-run"),
        act("Refresh", "refresh-ops"),
        overflow_menu(vec![
            act("Export snapshot", "export-snapshot"),
            act("Pause queue", "pause-queue"),
            destructive_act(
                "Clear stalled",
                "clear-stalled",
                "Clear stalled lanes?",
                "Stalled lanes will be aborted and returned to the queue.",
                "Clear stalled",
            ),
        ]),
    ];
    let footer = ScreenFooter {
        title: Some("10/10 lanes · staging".into()),
        subtitle: Some("Synced 4s ago".into()),
        actions: Some(vec![act("View logs", "open-logs")]),
        primary: Some(act("Sync now", "sync-ops")),
    };
    Block::Screen(Box::new(
        Screen::new()
            .id("ops-dashboard")
            .title(title)
            .width(ScreenWidth::Wide)
            .status(label("10/10 healthy", Tone::Ok))
            .actions(actions)
            .footer(footer)
            .blocks(vec![Block::Stat(Box::new(kpis)), ops_lanes_section()]),
    ))
}

fn col(id: &str, label: &str, kind: ColumnKind) -> Column {
    Column {
        id: id.into(),
        label: label.into(),
        kind,
        align: None,
        unit: None,
        digits: None,
        currency: None,
        era: None,
        max: None,
        tone: None,
        total: None,
        sort: None,
        hide: None,
        width: None,
        phone: None,
        edit: None,
        fill: None,
        options: None,
        facet: None,
        pin: None,
        highlight: None,
    }
}

fn order_columns() -> Vec<Column> {
    vec![
        Column {
            pin: Some(Align::Start),
            phone: Some(PhonePart::Meta),
            ..col("code", "Order", ColumnKind::Text)
        },
        Column {
            phone: Some(PhonePart::Title),
            ..col("customer", "Customer", ColumnKind::Text)
        },
        Column {
            facet: Some(true),
            ..col("status", "Status", ColumnKind::Tone)
        },
        col("due", "Due", ColumnKind::Date),
        Column {
            currency: Some("USD".into()),
            total: Some(Total::Sum),
            phone: Some(PhonePart::Value),
            ..col("amount", "Amount", ColumnKind::Money)
        },
        Column {
            hide: Some(true),
            facet: Some(true),
            ..col("region", "Region", ColumnKind::Text)
        },
        Column {
            hide: Some(true),
            ..col("owner", "Owner", ColumnKind::Text)
        },
        Column {
            hide: Some(true),
            ..col("po", "PO ref", ColumnKind::Text)
        },
        Column {
            digits: Some(1),
            hide: Some(true),
            ..col("margin", "Margin %", ColumnKind::Number)
        },
        Column {
            hide: Some(true),
            ..col("updated", "Updated", ColumnKind::Date)
        },
    ]
}

fn order_row(
    id: &str,
    code: &str,
    customer: &str,
    status: (&str, Tone),
    due: &str,
    amount: u32,
    extra: (&str, &str, &str, u32, &str),
) -> TableRow {
    let mut cells = BTreeMap::new();
    cells.insert("code".into(), Cell::Text(code.into()));
    cells.insert("customer".into(), Cell::Text(customer.into()));
    cells.insert("status".into(), Cell::Label(label(status.0, status.1)));
    cells.insert("due".into(), Cell::Text(due.into()));
    cells.insert("amount".into(), Cell::Number(amount.into()));
    cells.insert("region".into(), Cell::Text(extra.0.into()));
    cells.insert("owner".into(), Cell::Text(extra.1.into()));
    cells.insert("po".into(), Cell::Text(extra.2.into()));
    cells.insert("margin".into(), Cell::Number(extra.3.into()));
    cells.insert("updated".into(), Cell::Text(extra.4.into()));
    TableRow {
        id: id.into(),
        cells,
        tap: Some(tap_sheet("order-editor", "id", id)),
        fixed: None,
        group: None,
        head: None,
        fold: None,
        tone: None,
        estimated: None,
        detail: None,
    }
}

fn order_filters() -> (Block, Block) {
    let picker = |name: &str, label: &str, opts: &[&str], search: bool| -> Field {
        let mut p = PickerField::new(name)
            .label(label)
            .clear(true)
            .options(opts.iter().copied().map(String::from).collect::<Vec<String>>());
        if search {
            p = p.search(true);
        }
        p.into()
    };
    let primary = Block::Form(Box::new(
        Form::new(vec![
            SearchField::new("q")
                .label("Search")
                .placeholder("Order or customer")
                .filters("orders-table")
                .into(),
            picker("status", "Status", &["Pending", "Approved", "Shipped", "Held"], false),
            picker("region", "Region", &["North", "Central", "East", "South"], false),
            picker("owner", "Owner", &["Ann", "Ben", "Chai", "Dao"], true),
        ])
        .id("order-filters")
        .inline(true)
        .live(true)
        .action("filter-orders"),
    ));
    let extra_form = Block::Form(Box::new(
        Form::new(vec![
            picker("tier", "Priority", &["Urgent", "Standard", "Bulk"], false),
            ToggleField::new("overdue_only").label("Overdue only").into(),
        ])
        .id("order-advanced-filters")
        .inline(true)
        .live(true)
        .action("filter-orders-more"),
    ));
    let extra = Block::Section(Box::new(
        Section::new(vec![extra_form])
            .id("order-extra-filters")
            .header("More filters")
            .fold(SectionFold { open: false }),
    ));
    (primary, extra)
}

fn orders_table(title: &str) -> Block {
    let rows = vec![
        order_row(
            "ord-401",
            "ORD-401",
            "Northwind Steel",
            ("Pending", Tone::Warn),
            "2026-12-18",
            14_800,
            ("Central", "Ann", "PO-418", 24, "2026-12-13"),
        ),
        order_row(
            "ord-402",
            "ORD-402",
            "Harbour Rd Builders",
            ("Approved", Tone::Ok),
            "2026-12-20",
            9250,
            ("East", "Ben", "PO-419", 28, "2026-12-13"),
        ),
        order_row(
            "ord-403",
            "ORD-403",
            "Siam Fabrication",
            ("Held", Tone::Bad),
            "2026-12-15",
            21_400,
            ("North", "Chai", "PO-420", 19, "2026-12-12"),
        ),
    ];
    Block::Table(Box::new(
        Table::new(order_columns(), rows)
            .id("orders-table")
            .title(title)
            .filter(true)
            .export(vec![ExportFormat::Csv])
            .phone(TablePhone::Grid)
            .empty("No orders match the active filters.")
            .select(TableSelect {
                actions: vec![
                    BulkAction {
                        action: "bulk-approve".into(),
                        label: "Approve".into(),
                        bad: None,
                    },
                    BulkAction {
                        action: "bulk-archive".into(),
                        label: "Archive".into(),
                        bad: Some(true),
                    },
                ],
            }),
    ))
}

pub(crate) fn dense_table_crud(title: &str) -> Block {
    let (primary_filters, extra_filters) = order_filters();
    let new_order = Act {
        tap: Some(Tap {
            sheet: Some("order-editor".into()),
            ..Tap::default()
        }),
        ..act_icon("New order", "plus", "open-create-order")
    };
    let actions = vec![
        new_order,
        act_icon("Export CSV", "share", "export-csv"),
        overflow_menu(vec![
            act("Import CSV", "import-csv"),
            act("Bulk assign", "bulk-assign"),
            destructive_act(
                "Archive closed",
                "archive-closed",
                "Archive closed orders?",
                "Closed orders move out of the active queue and remain searchable.",
                "Archive",
            ),
        ]),
    ];
    Block::Screen(Box::new(
        Screen::new()
            .id("dense-table-crud")
            .title(title)
            .width(ScreenWidth::Wide)
            .status(label("48 open", Tone::Info))
            .actions(actions)
            .blocks(vec![primary_filters, extra_filters, orders_table(title)]),
    ))
}

fn queue_row(id: &str, key: &str, title: &str, sub: &str, age: &str, current: bool, unread: bool) -> Block {
    let mut row = Row::new(title)
        .id(id)
        .key(key)
        .subtitle(Toned::Text(sub.into()))
        .value(Shown::Text(age.into()))
        .tap(tap_action("select-item", "id", id));
    if current {
        row = row.current(true);
    }
    if unread {
        row = row.unread(true);
    }
    Block::Row(Box::new(row))
}

fn md_rail_section() -> Block {
    let rail_search = Block::Form(Box::new(
        Form::new(vec![SearchField::new("q")
            .label("Filter queue")
            .placeholder("Filter queue")
            .filters("md-list")
            .into()])
        .id("md-search")
        .inline(true)
        .live(true)
        .action("filter-queue"),
    ));
    let rail_list = Block::List(Box::new(
        List::new(vec![
            queue_row("q-412", "#412", "Pin theme checksum", "In review", "4m", true, false),
            queue_row("q-413", "#413", "Fix phone tap targets", "Queued", "12m", false, true),
            queue_row("q-414", "#414", "Compact table totals", "Ready", "29m", false, false),
        ])
        .id("md-list")
        .empty("No items in queue."),
    ));
    Block::Section(Box::new(
        Section::new(vec![rail_search, rail_list])
            .id("md-rail")
            .header("Queue")
            .side(SectionEdge::Start)
            .drawer("Queue"),
    ))
}

fn md_metadata_sections() -> (Block, Block) {
    let primary = Block::Section(Box::new(
        Section::new(vec![Block::List(Box::new(
            List::new(vec![
                kv_row("md-owner", "Owner", "Ann K."),
                kv_badge_row("md-priority", "Priority", "High", Tone::Warn),
                kv_row("md-branch", "Target branch", "staging"),
                kv_row("md-sla", "SLA due", "2026-12-16 17:00"),
                kv_row("md-budget", "Diff budget", "+180 lines"),
            ])
            .id("md-meta-list")
            .empty("No attributes."),
        ))])
        .id("md-primary-meta")
        .header("Primary details"),
    ));
    let secondary = Block::Section(Box::new(
        Section::new(vec![Block::List(Box::new(
            List::new(vec![
                kv_row("md-created-by", "Created by", "Ben T."),
                kv_row("md-created-at", "Created at", "2026-12-12 09:40"),
                kv_row("md-rev", "Revision", "84354c7"),
                kv_row("md-region", "Region", "ap-southeast-1"),
                kv_row("md-cost", "Cost center", "ENG-102"),
                kv_row("md-retention", "Retention", "90 days"),
            ])
            .id("md-audit-list")
            .empty("No audit attributes."),
        ))])
        .id("md-secondary-meta")
        .header("Audit & system metadata")
        .fold(SectionFold { open: false }),
    ));
    (primary, secondary)
}

pub(crate) fn master_detail(title: &str) -> Block {
    let tabs = Choice::new(vec![
        choice_opt("overview", "Overview"),
        choice_opt("activity", "Activity"),
        choice_opt("files", "Files"),
    ])
    .id("md-tabs")
    .name("detail_tab")
    .selected(Picked::One("overview".into()));
    let (primary_meta, secondary_meta) = md_metadata_sections();
    let actions = vec![
        act("Edit", "edit-item"),
        overflow_menu(vec![
            act("Assign owner", "assign-owner"),
            act("Duplicate", "duplicate-item"),
            destructive_act(
                "Delete item",
                "delete-item",
                "Delete #412?",
                "This permanently removes the queue item and its history.",
                "Delete",
            ),
        ]),
    ];
    Block::Screen(Box::new(
        Screen::new()
            .id("master-detail")
            .title(title)
            .trail(vec!["Workspace".into(), "Queue".into()])
            .status(label("In review", Tone::Info))
            .width(ScreenWidth::Wide)
            .actions(actions)
            .blocks(vec![
                md_rail_section(),
                Block::Choice(Box::new(tabs)),
                primary_meta,
                secondary_meta,
            ]),
    ))
}

fn settings_general_group() -> FieldGroup {
    FieldGroup {
        id: Some("general".into()),
        label: "General".into(),
        meta: Some("Workspace identity".into()),
        fold: Some(SectionFold { open: true }),
        fields: vec![
            TextField::new("workspace_name")
                .label("Workspace name")
                .value(FieldValue::Text("Operations Hub".into()))
                .into(),
            PickerField::new("default_branch")
                .label("Integration branch")
                .look(PickerLook::Segmented)
                .value(FieldValue::Text("staging".into()))
                .options(vec!["staging".into(), "main".into()])
                .into(),
            PickerField::new("timezone")
                .label("Timezone")
                .search(true)
                .value(FieldValue::Text("Asia/Bangkok".into()))
                .options(vec![
                    "Asia/Bangkok".into(),
                    "Asia/Singapore".into(),
                    "Asia/Tokyo".into(),
                    "UTC".into(),
                ])
                .into(),
        ],
    }
}

fn settings_notifications_group() -> FieldGroup {
    FieldGroup {
        id: Some("notifications".into()),
        label: "Notifications".into(),
        meta: Some("2 enabled".into()),
        fold: Some(SectionFold { open: true }),
        fields: vec![
            ToggleField::new("ci_failures")
                .label("Alert on failed CI")
                .value(FieldValue::Flag(true))
                .into(),
            ToggleField::new("review_requests")
                .label("Notify on review requests")
                .value(FieldValue::Flag(true))
                .into(),
            ToggleField::new("daily_digest")
                .label("Daily digest email")
                .value(FieldValue::Flag(false))
                .into(),
        ],
    }
}

fn settings_security_group() -> FieldGroup {
    FieldGroup {
        id: Some("security".into()),
        label: "Security & credentials".into(),
        meta: Some("Admin".into()),
        fold: Some(SectionFold { open: false }),
        fields: vec![
            SecretField::new("webhook_secret")
                .label("Webhook signing secret")
                .set(true)
                .reveal(true)
                .value("whsec-9f2a4c7e")
                .into(),
            ToggleField::new("require_mfa")
                .label("Require MFA for approvals")
                .value(FieldValue::Flag(true))
                .into(),
            SliderField::new("session_hours", 1, 72)
                .label("Session lifetime")
                .step(1)
                .value(24)
                .unit("h")
                .into(),
        ],
    }
}

fn settings_groups() -> Vec<FieldGroup> {
    vec![
        settings_general_group(),
        settings_notifications_group(),
        settings_security_group(),
    ]
}

pub(crate) fn settings_form(title: &str) -> Block {
    let config = Form::new(vec![])
        .id("workspace-config")
        .action("save-settings")
        .groups(settings_groups());
    let save = Act {
        form: Some("workspace-config".into()),
        ..act("Save changes", "save-settings")
    };
    let footer = ScreenFooter {
        title: Some("Workspace settings".into()),
        subtitle: Some("All fields validated".into()),
        actions: Some(vec![act("Discard", "discard-settings")]),
        primary: Some(save),
    };
    Block::Screen(Box::new(
        Screen::new()
            .id("settings-form")
            .title(title)
            .trail(vec!["Admin".into()])
            .status(label("Saved", Tone::Ok))
            .width(ScreenWidth::Narrow)
            .footer(footer)
            .blocks(vec![Block::Config(Box::new(config))]),
    ))
}

fn time_row(id: &str, title: &str, sub: &str, start: &str, end: &str, bar_label: &str, tone: Tone) -> TimeRow {
    TimeRow {
        id: id.into(),
        title: title.into(),
        subtitle: Some(sub.into()),
        flags: None,
        aside: None,
        detail: None,
        children: None,
        fold: None,
        actions: None,
        moves: None,
        stretch: None,
        draw: None,
        bars: vec![TimeBar {
            id: format!("{id}-bar"),
            start: start.into(),
            end: end.into(),
            label: Some(bar_label.into()),
            tone: Some(tone),
            series: None,
            progress: None,
            fixed: Some(true),
            tap: None,
        }],
        tap: None,
    }
}

fn approval_timeline_section() -> Block {
    let timeline = Timeline::new(
        "2026-12-08",
        "2026-12-18",
        vec![
            time_row(
                "tr-submit",
                "Submitted",
                "A. Somchai",
                "2026-12-08",
                "2026-12-09",
                "Done",
                Tone::Ok,
            ),
            time_row(
                "tr-finance",
                "Finance check",
                "N. Chai",
                "2026-12-10",
                "2026-12-12",
                "Verified",
                Tone::Ok,
            ),
            time_row(
                "tr-signoff",
                "Final sign-off",
                "Pending",
                "2026-12-13",
                "2026-12-18",
                "Due Dec 18",
                Tone::Warn,
            ),
        ],
    )
    .id("approval-timeline")
    .empty("No review activity.");
    Block::Section(Box::new(
        Section::new(vec![Block::Timeline(Box::new(timeline))])
            .id("approval-schedule")
            .header("Review timeline"),
    ))
}

fn approval_sections() -> Vec<Block> {
    let summary = Block::Section(Box::new(
        Section::new(vec![Block::List(Box::new(
            List::new(vec![
                kv_row("ap-requester", "Requester", "A. Somchai"),
                kv_row("ap-dept", "Department", "Operations"),
                kv_row("ap-amount", "Amount", "$14,800.00"),
                kv_row("ap-cost", "Cost center", "OPS-204"),
                kv_row("ap-effective", "Effective date", "2026-12-18"),
                kv_badge_row("ap-risk", "Risk tier", "Standard", Tone::Ok),
            ])
            .id("approval-meta")
            .empty("No metadata."),
        ))])
        .id("approval-summary")
        .header("Request details"),
    ));
    let extra = Block::Section(Box::new(
        Section::new(vec![Block::List(Box::new(
            List::new(vec![
                kv_row("ap-vendor", "Vendor ID", "VND-00418"),
                kv_row("ap-tax", "Tax code", "TH-VAT-7"),
                kv_row("ap-contract", "Contract ref", "MSA-2025-19"),
                kv_row("ap-po", "PO number", "PO-2026-418"),
                kv_row("ap-note", "Finance note", "Within Q4 budget"),
            ])
            .id("approval-extra-list")
            .empty("No additional details."),
        ))])
        .id("approval-extra")
        .header("Compliance & billing details")
        .fold(SectionFold { open: false }),
    ));
    vec![summary, extra, approval_timeline_section()]
}

pub(crate) fn approval_detail(title: &str) -> Block {
    let actions = vec![
        act("Request changes", "request-changes"),
        overflow_menu(vec![
            act("Download packet", "download-packet"),
            act("Reassign approver", "reassign-approver"),
            destructive_act(
                "Cancel request",
                "cancel-request",
                "Cancel approval #418?",
                "Cancelling closes the request and notifies the requester.",
                "Cancel request",
            ),
        ]),
    ];
    let reject = destructive_act(
        "Reject",
        "reject-approval",
        "Reject approval #418?",
        "The requester will be notified and must revise before resubmitting.",
        "Reject",
    );
    let approve = Act {
        tone: Some(Tone::Ok),
        ..act("Approve", "approve-request")
    };
    let footer = ScreenFooter {
        title: Some("PO-2026-418 · $14,800".into()),
        subtitle: Some("Requires 1 approval".into()),
        actions: Some(vec![reject]),
        primary: Some(approve),
    };
    Block::Screen(Box::new(
        Screen::new()
            .id("approval-detail")
            .title(title)
            .trail(vec!["Approvals".into()])
            .status(label("Pending sign-off", Tone::Warn))
            .width(ScreenWidth::Medium)
            .actions(actions)
            .footer(footer)
            .blocks(approval_sections()),
    ))
}

fn chat_messages() -> Vec<Block> {
    let owner_msg = Message::new(Role::Owner, "You")
        .id("msg-1")
        .time("10:12")
        .blocks(vec![Block::Text(Box::new(Text::new().id("msg-1-text").markdown(
            "Pack the orders screen so all 10 columns and 8 actions stay reachable with 0 guard findings.",
        )))]);
    let trace_inspect = Tool::new("Inspect", ToolState::Done)
        .id("trace-1")
        .summary("orders.json (10 cols, 8 actions)")
        .body("Mapped 5 secondary columns to hide: true and 6 secondary actions into top-bar overflow menu.");
    let trace_check = Tool::new("Check", ToolState::Done)
        .id("trace-2")
        .summary("blocks check (0 findings)")
        .body("Verified 0 errors and 0 warnings across static lint rules.");
    let agent_msg = Message::new(Role::Agent, "Scout")
        .id("msg-2")
        .time("10:13")
        .blocks(vec![
            Block::Tool(Box::new(trace_inspect)),
            Block::Tool(Box::new(trace_check)),
            Block::Text(Box::new(Text::new().id("msg-2-text").markdown(
                "Packed the screen to 5 default columns (5 toggleable in the columns picker) and moved 6 secondary actions into the overflow menu. Guard check passes with 0 findings.",
            ))),
        ]);
    vec![Block::Message(Box::new(owner_msg)), Block::Message(Box::new(agent_msg))]
}

pub(crate) fn agent_chat(title: &str) -> Block {
    let follow_ups = Choice::new(vec![
        choice_opt("render-check", "Run render check"),
        choice_opt("add-empty-state", "Add empty state fixture"),
        choice_opt("inspect-phone", "Inspect 390px layout"),
    ])
    .id("follow-ups")
    .action("follow-up")
    .question("Next step");
    let composer = Composer::new("send-message")
        .id("agent-composer")
        .placeholder("Reply or steer the agent")
        .chips(vec![ComposerChip {
            name: "model".into(),
            cur: Some("sonnet".into()),
            all: vec!["sonnet".into(), "opus".into()],
            icon: None,
        }])
        .adds(Act {
            label: "Attach".into(),
            menu: Some(vec![
                act("Attach screen JSON", "attach-screen"),
                act("Attach log", "attach-log"),
            ]),
            ..Act::default()
        });
    let actions = vec![
        act_icon("New thread", "plus", "new-thread"),
        overflow_menu(vec![
            act("Export transcript", "export-transcript"),
            destructive_act(
                "Clear history",
                "clear-history",
                "Clear thread history?",
                "All messages and traces in this thread will be removed.",
                "Clear",
            ),
        ]),
    ];
    let mut blocks = chat_messages();
    blocks.push(Block::Choice(Box::new(follow_ups)));
    blocks.push(Block::Composer(Box::new(composer)));
    Block::Screen(Box::new(
        Screen::new()
            .id("agent-chat")
            .title(title)
            .status(label("Ready", Tone::Ok))
            .width(ScreenWidth::Medium)
            .actions(actions)
            .blocks(blocks),
    ))
}
