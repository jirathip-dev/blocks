use serde::{Deserialize, Serialize};

use crate::kind::sample::text;
use crate::kind::{Act, Block, Confirm, Label, Locale, Section, SectionPhone, Shown, Submit, Tone};

listed! { 1: Modal(Modal) = "modal", 1: #[doc = "The modal kind under its older name, drawn the same way: write `modal` in a new screen."] Sheet(Modal) = "sheet" }

words!(ModalVariant { Dialog, Alert, Tool, Side, Full });

words!(ModalPhone { Full, Sheet });

words!(ModalEdge { Start, End });

words!(ModalScale { Standard, Wide, Full });

wire! {
    /// Explicit opening bounds for a modal: `w` and `h` px (`tall` the viewport's height), a tool window at its `at` edge; the person's own move or resize wins.
    pub struct ModalBox {
        w: Option<u32>,
        h: Option<u32>,
        tall: Option<bool>,
        at: Option<ModalEdge>,
    }
}

/// How big a modal opens: a named size (`standard`, `wide` about 860 px, or `full` the viewport less a margin; `wide` and `full` are full screen on a phone), or explicit `w`/`h` px bounds (`tall` the viewport's height, a tool window at its `at` edge).
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[serde(untagged)]
pub enum ModalSize {
    Scale(ModalScale),
    Box(ModalBox),
}

impl From<ModalScale> for ModalSize {
    fn from(s: ModalScale) -> Self {
        Self::Scale(s)
    }
}

impl From<ModalBox> for ModalSize {
    fn from(b: ModalBox) -> Self {
        Self::Box(b)
    }
}

wire! {
    /// An edge tab that opens a closed modal: a toned strip at the screen's trailing edge, a pill at the bottom centre on a phone; `flag` is a chip beside its label.
    pub struct ModalTab {
        label: String,
        tone: Option<Tone>,
        flag: Option<String>,
    }
}

kind! {
    /// A box over a screen: a dialog (dragged by its header with `drag: true`; `size` `standard`, `wide` about 860 px, or `full` the viewport less a margin, full screen on a phone for `wide` and `full`), a fixed confirm or alert, a tool window that resizes and folds to a pill, a `side` drawer at the trailing edge (full screen on a phone, a bottom sheet with `phone: "sheet"`) or a `full` near-full-screen modal. The header draws `meta` and `actions`, the footer a `status` line before its buttons; omit `cancel` on read-only dismissible modals and sheets (only non-alert modals with `done`/`ok`, or `alert` modals, render a footer `cancel` button because the header close button, Escape, backdrop tap, and phone swipe already dismiss). A `side` section before the other blocks is a start column, one after them an end column (a `full` modal folds them, and its end column resizes); `tab` draws an edge tab that opens it, and the app keeps it open or closed. Every dismiss (Escape, a tap outside, the close or cancel button, a swipe) sends `close`; nothing dismisses it while `busy`, and `unsaved` is asked first once a field inside it changed.
    pub struct Modal {
        id: Option<String>,
        title: String,
        variant: Option<ModalVariant>,
        message: Option<String>,
        ok: Option<String>,
        destructive: Option<bool>,
        cancel: Option<String>,
        done: Option<Submit>,
        blocks: Vec<Block>,
        locale: Option<Locale>,
        meta: Option<String>,
        actions: Option<Vec<Act>>,
        status: Option<Label>,
        size: Option<ModalSize>,
        phone: Option<ModalPhone>,
        tab: Option<ModalTab>,
        drag: Option<bool>,
        close: Option<String>,
        busy: Option<bool>,
        unsaved: Option<Confirm>,
    }
}

fn side(id: &str, header: &str, blocks: Vec<Block>) -> Block {
    Block::Section(Box::new(Section::new(blocks).id(id).header(header).side(true)))
}

fn save(label: &str, action: &str) -> Submit {
    Submit {
        label: label.into(),
        action: action.into(),
        ..Submit::default()
    }
}

fn drawers() -> Vec<Block> {
    let status = Label {
        text: Shown::Text("2 unsaved".into()),
        tone: Some(Tone::Warn),
        ..Label::default()
    };
    let crew = Modal::new(
        "Workers & rates",
        vec![
            side("crew-list", "Crew", vec![text("crew-rows", "Ann, Bo, Cy")]),
            text("crew-detail", "Ann · 42 an hour"),
        ],
    )
    .id("workers")
    .variant(ModalVariant::Side)
    .meta("Job 14 · 3 workers")
    .actions(vec![super::screen::act("Edit crew", "edit-crew")])
    .status(status)
    .size(ModalBox {
        w: Some(720),
        ..ModalBox::default()
    })
    .cancel("close")
    .done(save("save", "save-crew"));
    let tab = ModalTab {
        label: "To bill 3".into(),
        tone: Some(Tone::Accent),
        flag: Some("1 overdue".into()),
    };
    let bill = Modal::new("To bill", vec![text("bill-note", "3 jobs ready")])
        .id("bill")
        .variant(ModalVariant::Side)
        .phone(ModalPhone::Sheet)
        .size(ModalBox {
            w: Some(360),
            ..ModalBox::default()
        })
        .tab(tab);
    vec![Block::Modal(Box::new(crew)), Block::Modal(Box::new(bill))]
}

fn wide() -> Vec<Block> {
    let viewer = Modal::new("Document", vec![text("viewer-body", "Section one")])
        .id("viewer")
        .size(ModalScale::Wide)
        .cancel("close");
    let invoice = Modal::new(
        "Invoice 12",
        vec![
            side("invoice-form", "Details", vec![text("invoice-fields", "Client, date")]),
            text("invoice-pages", "The invoice as printed"),
            side("invoice-lines", "Lines", vec![text("invoice-rows", "2 lines")]),
        ],
    )
    .id("invoice")
    .variant(ModalVariant::Full)
    .cancel("cancel")
    .done(save("send", "send-invoice"));
    let calc = Modal::new(
        "Loan",
        vec![
            text("calc-inputs", "Amount, rate, years"),
            side("calc-results", "Results", vec![text("calc-total", "Total 1,200")]),
        ],
    )
    .id("calc")
    .variant(ModalVariant::Tool)
    .size(ModalBox {
        w: Some(600),
        tall: Some(true),
        at: Some(ModalEdge::End),
        ..ModalBox::default()
    });
    vec![
        Block::Modal(Box::new(viewer)),
        Block::Modal(Box::new(invoice)),
        Block::Modal(Box::new(calc)),
    ]
}

fn crew_tabs() -> Block {
    let pane = |id: &str, header: &str, body: &str| Block::Section(Box::new(Section::new(vec![text(&format!("{id}-note"), body)]).id(id).header(header)));
    let panes = Section::new(vec![
        pane("assign-seats", "Seats", "Seat 1 Somchai K., seat 2 open"),
        pane("assign-picker", "Requirements", "Pick a worker for seat 2"),
    ])
    .id("assign-panes")
    .columns(SectionPhone::Tabs)
    .pane("assign-picker");
    Block::Modal(Box::new(
        Modal::new("Assign crew", vec![Block::Section(Box::new(panes))])
            .id("assign-crew")
            .variant(ModalVariant::Full)
            .cancel("close"),
    ))
}

pub(super) fn sample() -> Vec<Block> {
    let mut out = vec![
        Block::Modal(Box::new(
            Modal::new("Edit item", vec![text("modal-note", "Pick a name")])
                .id("edit-item")
                .cancel("cancel")
                .done(save("save", "save-item")),
        )),
        Block::Modal(Box::new(
            Modal::new("Delete 3 items?", vec![text("delete-note", "Plan, Notes and Draft")])
                .id("delete-items")
                .variant(ModalVariant::Alert)
                .message("They move to the bin.")
                .ok("delete")
                .destructive(true)
                .cancel("cancel"),
        )),
        Block::Modal(Box::new(
            Modal::new("Layers", vec![text("layers-note", "Header, Title, Body")])
                .id("layers")
                .variant(ModalVariant::Tool),
        )),
    ];
    out.extend(drawers());
    out.extend(wide());
    out.push(Block::Modal(Box::new(
        Modal::new("Crew schedule", vec![super::timeline::crew_timeline("cdoc-timeline", "cdoc")])
            .id("crew-docs")
            .variant(ModalVariant::Full)
            .cancel("close"),
    )));
    out.push(crew_tabs());
    out.push(Block::Sheet(Box::new(
        Modal::new("Add a repo", vec![text("sheet-note", "Pick one")]).id("add"),
    )));
    out
}
