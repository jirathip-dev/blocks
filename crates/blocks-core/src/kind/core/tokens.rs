use std::collections::BTreeSet;

use crate::kind::{slot, BarToken, Block, Fit, Row, SeriesColour, Tap};

listed! { 47: Tokens(Tokens) = "tokens" }

kind! {
    /// A To: bar: picked tokens with ×, then a field whose text filters `rows`, ordinary rows, in a pick list with ⌘1–⌘9; each pick or removal sends `action` with `values.tokens`, the ids left, and `values.picked` or `values.removed`, and with `filter` set the typed text is sent as `values.query`.
    pub struct Tokens {
        id: Option<String>,
        label: String,
        placeholder: Option<String>,
        action: String,
        tokens: Vec<BarToken>,
        query: Option<String>,
        filter: Option<String>,
        rows: Vec<Block>,
        empty: Option<String>,
    }
}

impl BarToken {
    /// The token's palette slot from `0` to `11`: `color`'s, else one from its name.
    #[must_use]
    pub fn hue(&self) -> usize {
        self.color
            .as_ref()
            .and_then(SeriesColour::index)
            .unwrap_or_else(|| slot(&self.name))
    }
}

impl Tokens {
    fn unfit(&self) -> Option<String> {
        let mut seen = BTreeSet::new();
        let twice = self.tokens.iter().find(|t| !seen.insert(t.id.as_str()));
        twice.map(|t| format!("two tokens with the id {}", t.id))
    }
}

/// Why a token bar's or a pairs list's `rows`, a row's `cells` or a table row's `detail` fail their rules, if they do.
#[must_use]
pub fn stray(kind: &str, o: &crate::kind::Fields) -> Option<String> {
    if kind == "row" {
        return Row::stray(o);
    }
    if kind == "table" {
        return super::Table::stray(o);
    }
    let pairs = kind == "list" && o.get("style").and_then(serde_json::Value::as_str) == Some("pairs");
    let rows = o.get("rows").filter(|_| kind == "tokens" || pairs);
    let rows = rows
        .and_then(serde_json::Value::as_array)
        .into_iter()
        .flatten();
    let other = rows
        .into_iter()
        .any(|r| r.get("type").and_then(serde_json::Value::as_str) != Some("row"));
    let what = if pairs { "a block other than a `row` in a pairs list" } else { "a block other than a `row` in `rows`" };
    other.then(|| what.into())
}

impl Fit for Tokens {
    const UNFIT: Option<fn(&Self) -> Option<String>> = Some(Self::unfit);
}

pub(super) fn sample() -> Vec<Block> {
    let token = |id: &str, name: &str| BarToken {
        id: id.into(),
        name: name.into(),
        ..BarToken::default()
    };
    let row = |id: &str, title: &str, subtitle: &str| {
        let tap = Tap {
            action: Some("pick".into()),
            ..Tap::default()
        };
        Block::Row(Box::new(Row::new(title).id(id).subtitle(subtitle).tap(tap)))
    };
    vec![Block::Tokens(Box::new(
        Tokens::new(
            "To:",
            "to",
            vec![token("mira", "Mira"), token("scout", "Scout")],
            vec![
                row("kit", "Kit", "agent · builds and rebases"),
                row("kira", "Kira", "agent · reviews designs"),
                row("kiko", "Kiko", "owner · kiko@studio"),
            ],
        )
        .id("to")
        .query("ki"),
    ))]
}
