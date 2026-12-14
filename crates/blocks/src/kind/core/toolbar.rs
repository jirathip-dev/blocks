use serde::{Deserialize, Serialize};

use crate::kind::{Act, Block, ButtonStyle, Confirm, Fit, Shown, Tap, Tone};

listed! { 52: Toolbar(Toolbar) = "toolbar" }

words!(ToolbarStyle { Actions, Status });
words!(ToolbarPriority { Normal, Low });

wire! {
    /// One toolbar item: a button (`label`, `icon`, `style`, `tap`, `confirm`), a menu trigger (`menu`) or a joined group (`group`, its `pressed` item the picked view); in the status form a quiet `label` with its `value` and a `tone` dot; a `low` item folds into the ⋯ menu on a phone, or hides there in the status form.
    pub struct ToolbarItem {
        id: Option<String>,
        label: String,
        value: Option<Shown>,
        icon: Option<String>,
        tone: Option<Tone>,
        style: Option<ButtonStyle>,
        tap: Option<Tap>,
        confirm: Option<Confirm>,
        menu: Option<Vec<Act>>,
        group: Option<Vec<ToolbarItem>>,
        pressed: Option<bool>,
        priority: Option<ToolbarPriority>,
    }
}

kind! {
    /// A slim bar named `label`: items in `start`, `center` and `end` slots and `overflow` acts behind one ⋯ menu, with no box of its own; `style: "status"` draws it as a quiet strip of live values (`10/10 lanes · staging · synced 4s ago`), one line on a wide screen, wrapping on a phone with its `low` items hidden.
    pub struct Toolbar {
        id: Option<String>,
        label: String,
        style: Option<ToolbarStyle>,
        start: Option<Vec<ToolbarItem>>,
        center: Option<Vec<ToolbarItem>>,
        end: Option<Vec<ToolbarItem>>,
        overflow: Option<Vec<Act>>,
    }
}

impl Toolbar {
    fn items(&self) -> impl Iterator<Item = &ToolbarItem> {
        [&self.start, &self.center, &self.end].into_iter().flatten().flatten()
    }

    fn unfit(&self) -> Option<String> {
        if self.label.trim().is_empty() {
            return Some("an empty `label`".into());
        }
        if self.items().next().is_none() && self.overflow.as_ref().is_none_or(Vec::is_empty) {
            return Some("no item in `start`, `center`, `end` or `overflow`".into());
        }
        self.items().find_map(|i| {
            let group = i.group.as_ref()?;
            if group.len() < 2 {
                Some(format!("the group {:?} with fewer than two items", i.label))
            } else if group.iter().any(|g| g.group.is_some()) {
                Some(format!("a group inside the group {:?}", i.label))
            } else if group.iter().filter(|g| g.pressed == Some(true)).count() > 1 {
                Some(format!("more than one `pressed` item in the group {:?}", i.label))
            } else {
                None
            }
        })
    }
}

impl Fit for Toolbar {
    const UNFIT: Option<fn(&Self) -> Option<String>> = Some(Self::unfit);
}

fn tap(action: &str) -> Tap {
    Tap {
        action: Some(action.into()),
        ..Tap::default()
    }
}

fn item(label: &str, action: &str) -> ToolbarItem {
    ToolbarItem {
        id: Some(action.into()),
        label: label.into(),
        tap: Some(tap(action)),
        ..ToolbarItem::default()
    }
}

fn act(label: &str, action: &str) -> Act {
    Act {
        label: label.into(),
        action: Some(action.into()),
        ..Act::default()
    }
}

fn shown(label: &str, value: &str, tone: Option<Tone>) -> ToolbarItem {
    ToolbarItem {
        label: label.into(),
        value: Some(Shown::Text(value.into())),
        tone,
        ..ToolbarItem::default()
    }
}

fn actions() -> Toolbar {
    let search = ToolbarItem {
        icon: Some("search".into()),
        ..item("Search lanes", "search")
    };
    let view = |label: &str, action: &str, current: bool| ToolbarItem {
        pressed: current.then_some(true),
        ..item(label, action)
    };
    let views = ToolbarItem {
        id: Some("view".into()),
        label: "View".into(),
        group: Some(vec![view("List", "view-list", true), view("Board", "view-board", false)]),
        ..ToolbarItem::default()
    };
    let filter = ToolbarItem {
        icon: Some("filter".into()),
        value: Some(Shown::Number(2.into())),
        menu: Some(vec![act("Running", "filter-running"), act("Failed", "filter-failed")]),
        ..item("Filter", "filter")
    };
    let pause = ToolbarItem {
        priority: Some(ToolbarPriority::Low),
        confirm: Some(Confirm {
            title: "Pause every lane?".into(),
            ok: Some("Pause".into()),
            ..Confirm::default()
        }),
        ..item("Pause all", "pause")
    };
    let spawn = ToolbarItem {
        icon: Some("plus".into()),
        style: Some(ButtonStyle::Primary),
        ..item("Spawn", "spawn")
    };
    Toolbar::new("Lanes")
        .id("lanes-bar")
        .start(vec![search, filter])
        .center(vec![views])
        .end(vec![pause, spawn])
        .overflow(vec![act("Export", "export"), act("Settings", "settings")])
}

fn status() -> Toolbar {
    let branch = ToolbarItem {
        label: "staging".into(),
        ..ToolbarItem::default()
    };
    let synced = ToolbarItem {
        priority: Some(ToolbarPriority::Low),
        ..shown("synced", "4s ago", None)
    };
    let failed = ToolbarItem {
        tap: Some(Tap {
            url: Some("https://example.com/lanes?state=failed".into()),
            ..Tap::default()
        }),
        ..shown("failed", "1", Some(Tone::Bad))
    };
    Toolbar::new("Fleet status")
        .id("status")
        .style(ToolbarStyle::Status)
        .start(vec![shown("lanes", "10/10", Some(Tone::Ok)), branch, failed])
        .end(vec![synced])
}

pub(super) fn sample() -> Vec<Block> {
    vec![Block::Toolbar(Box::new(actions())), Block::Toolbar(Box::new(status()))]
}
