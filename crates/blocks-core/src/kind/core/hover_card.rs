use serde::{Deserialize, Serialize};
use serde_json::Value;

use crate::kind::sample::{stack, text};
use crate::kind::{
    Act, Block, Face, FaceName, Fallback, Fields, Figure, Fit, Label, LaneState, Row, Shown, Tap, Text, Tone, Toned, Tool,
    ToolState,
};

listed! { 53: HoverCard(HoverCard) = "hover_card" }

words!(HoverSide { Auto, Top, Bottom, Start, End });

words!(HoverOpen { Hover, Tap });

wire! {
    /// When a tapped card folds away: `after_ms` after it opens (never when unset), and on a tap outside it unless `tap_outside` is false.
    pub struct HoverDismiss {
        after_ms: Option<u64>,
        tap_outside: Option<bool>,
    }
}

/// The row count past which a `list` or `table` with no `virtualize` draws only its rows in view.
pub const VIRTUAL_THRESHOLD: usize = 200;

/// Whether a list or table of `rows` rows draws only the rows in view: `virtualize` when set, else past `VIRTUAL_THRESHOLD`.
#[must_use]
pub fn windowed(virtualize: Option<bool>, rows: usize) -> bool {
    virtualize.unwrap_or(rows > VIRTUAL_THRESHOLD)
}

const LONE: [(&str, &str); 2] = [("hover_card", "trigger"), ("card", "front")];

pub(crate) fn lone_key(k: &str) -> bool {
    LONE.iter().any(|(_, f)| *f == k)
}

fn lone_of(o: &Fields) -> Option<&'static str> {
    let kind = o.get("type").and_then(Value::as_str)?;
    LONE.iter().find(|(t, _)| *t == kind).map(|(_, f)| *f)
}

pub(crate) fn lone(o: &Fields) -> Option<(String, &Value)> {
    let k = lone_of(o)?;
    Some((k.into(), o.get(k).filter(|t| t.is_object())?))
}

pub(crate) fn lone_mut(o: &mut Fields) -> Option<&mut Value> {
    let k = lone_of(o)?;
    o.get_mut(k).filter(|t| t.is_object())
}

const BARRED: [&str; 9] = ["screen", "modal", "sheet", "hover_card", "nav", "sidebar", "table", "list", "section"];

kind! {
    /// A preview anchored to its `trigger`: a pointer resting 300 ms on it or keyboard focus opens a floating card (`title`, `subtitle`, `figure`, `badge`, the `blocks` and at most 2 `actions`) beside it on its `side`, flipped at the viewport's edges; it stays open while the pointer crosses onto it, closes 150 ms after the pointer leaves both, on Escape or on a scroll; on a touch screen a tap on a trigger that does nothing else opens it as a bottom sheet, and a trigger that taps through gets a trailing preview button instead; with `open: "tap"` it is a tip instead: a tap on the trigger (an avatar, an island) springs a small glass callout out under it (over it with no room), an arrow at the trigger, on every screen size, following its blocks as they change, folding away `dismiss.after_ms` after it opens, on a tap outside it (unless `dismiss.tap_outside` is false), on Escape or a second tap, and fading in under reduced motion.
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
        open: Option<HoverOpen>,
        dismiss: Option<HoverDismiss>,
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
    vec![Block::HoverCard(Box::new(card)), tip()]
}

fn tip() -> Block {
    let bird = Face::new("Kook").id("kook-face").face(FaceName::Kook).state(LaneState::Working);
    let step = Tool::new("Terminal", ToolState::Running)
        .id("kook-step")
        .summary("cargo test -p cooee-core");
    let body = vec![
        Block::Tool(Box::new(step)),
        text("kook-step-caption", "Step 3 of 5 · 0:42"),
    ];
    let dismiss = HoverDismiss {
        after_ms: Some(6000),
        tap_outside: Some(true),
    };
    let tip = HoverCard::new(Block::Face(Box::new(bird)), body)
        .id("kook-tip")
        .title("What Kook is doing")
        .open(HoverOpen::Tap)
        .dismiss(dismiss);
    Block::HoverCard(Box::new(tip))
}
