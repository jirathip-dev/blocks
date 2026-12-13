use std::collections::BTreeSet;

use serde::{Deserialize, Serialize};
use serde_json::Number;

use crate::kind::{Block, Figure, Fit, Shown, Tile, Tone};

listed! { 13: Stat(Stat) = "stat" }

wire! {
    /// Making a stat's tiles a single-select group held in screen state under `name`.
    pub struct StatPick {
        name: String,
        default: Option<String>,
    }
}

kind! {
    /// Figures: a list of tiles, or one tile inline; `pick` turns the tiles into a single-select filter.
    pub struct Stat {
        id: Option<String>,
        items: Option<Vec<Tile>>,
        label: Option<String>,
        value: Option<Shown>,
        unit: Option<String>,
        tone: Option<Tone>,
        figure: Option<Figure>,
        spark: Option<Vec<Number>>,
        pick: Option<StatPick>,
    }
}

impl Stat {
    fn unfit(&self) -> Option<String> {
        let pick = self.pick.as_ref()?;
        if pick.name.is_empty() {
            return Some("`pick.name` is empty".into());
        }
        let Some(items) = self.items.as_ref() else {
            return Some("`pick` requires `items`".into());
        };
        let mut seen = BTreeSet::new();
        for tile in items {
            let Some(id) = tile.id.as_deref().filter(|id| !id.is_empty()) else {
                return Some("every tile needs a non-empty `id` when `pick` is set".into());
            };
            if !seen.insert(id) {
                return Some(format!("duplicate tile id `{id}`"));
            }
        }
        if let Some(default) = pick.default.as_deref().filter(|d| !seen.contains(d)) {
            return Some(format!("`pick.default` `{default}` names no tile"));
        }
        None
    }
}

impl Fit for Stat {
    const UNFIT: Option<fn(&Self) -> Option<String>> = Some(Self::unfit);
}

fn skills() -> Vec<Tile> {
    let tile = |id: &str, label: &str, value: u32, tone: Tone| Tile {
        id: Some(id.into()),
        label: label.into(),
        value: Shown::Number(value.into()),
        tone: Some(tone),
        ..Tile::default()
    };
    vec![
        tile("expired", "Expired", 3, Tone::Bad),
        tile("missing", "Missing", 2, Tone::Bad),
        tile("soon30", "≤ 30 days", 4, Tone::Warn),
        tile("soon90", "≤ 90 days", 7, Tone::Info),
        tile("valid", "Valid", 18, Tone::Ok),
        tile("none", "No expiry", 5, Tone::Mute),
    ]
}

pub(super) fn sample() -> Vec<Block> {
    vec![
        Block::Stat(Box::new(
            Stat::new().id("open").label("open").value(Shown::Number(3.into())),
        )),
        Block::Stat(Box::new(
            Stat::new()
                .id("pick")
                .items(skills())
                .pick(StatPick {
                    name: "cert".into(),
                    default: None,
                }),
        )),
        Block::Stat(Box::new(
            Stat::new()
                .id("pick-on")
                .items(skills())
                .pick(StatPick {
                    name: "cert-on".into(),
                    default: Some("expired".into()),
                }),
        )),
    ]
}
