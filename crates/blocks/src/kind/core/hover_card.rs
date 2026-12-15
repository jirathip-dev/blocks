use serde::{Deserialize, Serialize};
use serde_json::Value;

use crate::kind::sample::{stack, text};
use crate::kind::{Act, Block, Fallback, Fields, Figure, Fit, Label, Row, Shown, Tap, Text, Tone, Toned};

listed! { 53: HoverCard(HoverCard) = "hover_card" }

words!(HoverSide { Auto, Top, Bottom, Start, End });

/// The row count past which a `list` or `table` with no `virtualize` draws only its rows in view.
pub const VIRTUAL_THRESHOLD: usize = 200;

/// Whether a list or table of `rows` rows draws only the rows in view: `virtualize` when set, else past `VIRTUAL_THRESHOLD`.
#[must_use]
pub fn windowed(virtualize: Option<bool>, rows: usize) -> bool {
    virtualize.unwrap_or(rows > VIRTUAL_THRESHOLD)
}

impl HoverCard {
    pub(crate) fn trigger(o: &Fields) -> Option<(String, &Value)> {
        Some(("trigger".into(), o.get("trigger").filter(|t| t.is_object() && is_card(o))?))
    }

    pub(crate) fn trigger_mut(o: &mut Fields) -> Option<&mut Value> {
        let card = is_card(o);
        o.get_mut("trigger").filter(|t| t.is_object() && card)
    }
}

fn is_card(o: &Fields) -> bool {
    o.get("type").and_then(Value::as_str) == Some("hover_card")
}

const BARRED: [&str; 9] = ["screen", "modal", "sheet", "hover_card", "nav", "sidebar", "table", "list", "section"];

kind! {
    /// A preview anchored to its `trigger`: a pointer resting 300 ms on it or keyboard focus opens a floating card (`title`, `subtitle`, `figure`, `badge`, the `blocks` and at most 2 `actions`) beside it on its `side`, flipped at the viewport's edges; it stays open while the pointer crosses onto it, closes 150 ms after the pointer leaves both, on Escape or on a scroll; on a touch screen a tap on a trigger that does nothing else opens it as a bottom sheet, and a trigger that taps through gets a trailing preview button instead.
    pub struct HoverCard {
        id: Option<String>,
        trigger: Box<Block>,
        title: Option<String>,
        subtitle: Option<Toned>,
        figure: Option<Figure>,
        badge: Option<Label>,
        blocks: Vec<Block>,
        actions: Option<Vec<Act>>,
        side: Option<HoverSide>,
    }
}

impl Default for Block {
    fn default() -> Self {
        Self::Text(Box::new(Text::new()))
    }
}

impl HoverCard {
    fn unfit(&self) -> Option<String> {
        let trigger = self.trigger.kind();
        if BARRED.contains(&trigger) {
            return Some(format!("a `{trigger}` as the trigger"));
        }
        if let Some(b) = self.blocks.iter().find(|b| matches!(b.kind(), "hover_card" | "modal" | "sheet")) {
            return Some(format!("a `{}` in the card's blocks", b.kind()));
        }
        let n = self.actions.as_ref().map_or(0, Vec::len);
        (n > 2).then(|| format!("{n} actions, more than 2"))
    }

    fn fallback(&self) -> Fallback {
        let t = serde_json::to_value(&*self.trigger).unwrap_or_default();
        let said = |k: &str| t.get(k).and_then(serde_json::Value::as_str).map(String::from);
        let title = self.title.clone().or_else(|| ["title", "label", "markdown"].into_iter().find_map(said));
        let subtitle = match &self.subtitle {
            Some(Toned::Text(s) | Toned::Label(Label { text: Shown::Text(s), .. })) => Some(s.clone()),
            _ => None,
        };
        let tap = t.get("tap").and_then(|v| serde_json::from_value::<Tap>(v.clone()).ok());
        Fallback {
            title: title.unwrap_or_else(|| "Preview".into()),
            subtitle,
            tap,
        }
    }
}

impl Fit for HoverCard {
    const UNFIT: Option<fn(&Self) -> Option<String>> = Some(Self::unfit);
    const FALLBACK: Option<fn(&Self) -> Fallback> = Some(Self::fallback);
}

pub(super) fn sample() -> Vec<Block> {
    let trigger = Row::new("PR #1148").id("pr-1148").subtitle("HoverCard and virtual rows");
    let badge = Label {
        text: "Open".into(),
        tone: Some(Tone::Ok),
        ..Label::default()
    };
    let review = Act {
        label: "Review".into(),
        action: Some("review".into()),
        ..Act::default()
    };
    let body = vec![text("pr-1148-summary", "Adds `hover_card` and windowed `list` and `table` rows.")];
    let card = HoverCard::new(Block::Row(Box::new(trigger)), body)
        .id("pr-1148-card")
        .title("PR #1148")
        .subtitle("Mira · 2 hours ago")
        .figure(stack(&["Mira", "Kit"]))
        .badge(badge)
        .actions(vec![review]);
    vec![Block::HoverCard(Box::new(card))]
}
