use std::collections::BTreeMap;
use std::ops::Range;

use serde::{Deserialize, Serialize};
use serde_json::{Map, Number, Value};

use super::{Block, SeriesColour};
use crate::expr::Expr;

/// A field sent as `null` when it has no value, rather than left out.
pub type Nullable<T> = Option<T>;

/// A JSON object: action values, merged fields, an app's own data.
pub type Fields = Map<String, Value>;

words!(Tone {
    Ok,
    Warn,
    Bad,
    Info,
    Mute,
    Accent,
    Working,
    Needs,
    Done,
    Fail,
    Idle
});
words!(LaneState {
    Working,
    Needs,
    Done,
    Idle,
    Fail,
    Merged
});
words!(FaceName {
    Kook,
    Owo,
    Zap,
    Tin,
    Bit,
    Dj,
    Moss,
    Cat
});
words!(Keyboard { Default, Url, Number });
words!(Haptic {
    Light,
    Success,
    Warning,
    Heavy
});
words!(Accessory { Chevron, None });
words!(RowStyle { Link, Destructive });
words!(CardKind {
    Ask,
    Run,
    Secret,
    Config,
    Proposal
});
words!(ButtonStyle {
    Primary,
    Plain,
    Destructive
});
words!(TextStyle { Body, Footnote });
words!(ProsePreset { Compact, Body, Doc });
wire! {
    /// Explicit 3-knob prose rhythm overrides over an optional named preset.
    pub struct ProseKnobs {
        preset: Option<ProsePreset>,
        size: Option<Number>,
        leading: Option<Number>,
        flow: Option<Number>,
    }
}
/// Prose typography rhythm: a named container preset or explicit 3-knob overrides.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[serde(untagged)]
pub enum ProseRhythm {
    Preset(ProsePreset),
    Knobs(ProseKnobs),
}
impl From<ProsePreset> for ProseRhythm {
    fn from(p: ProsePreset) -> Self {
        Self::Preset(p)
    }
}
impl From<ProseKnobs> for ProseRhythm {
    fn from(k: ProseKnobs) -> Self {
        Self::Knobs(k)
    }
}
words!(Load { Calm, Busy, Held });
words!(Sky {
    Clear,
    Windy,
    Fog,
    Storm
});
words!(ImageSize { Small, Large });
words!(LineKind { Item, Note });
words!(RowTone { Bad, Warn });

wire! {
    /// A moment a value counts from or to; `label` shows it, `{}` the age since `since`, `{rel}` what is left until `until`.
    pub struct Time {
        since: Option<String>,
        until: Option<String>,
        label: Option<String>,
    }
}

wire! {
    /// A value bound to local state: it shows the text of state key `get`.
    pub struct Bound {
        get: String,
    }
}

/// A shown value (a row's or tile's value, a card's meta, a label's text): a string, a number, a state key's value, or a time.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[serde(untagged)]
pub enum Shown {
    Text(String),
    Number(Number),
    Get(Bound),
    Time(Time),
}

impl Default for Shown {
    fn default() -> Self {
        Self::Text(String::new())
    }
}

impl From<&str> for Shown {
    fn from(s: &str) -> Self {
        Self::Text(s.into())
    }
}

impl From<String> for Shown {
    fn from(s: String) -> Self {
        Self::Text(s)
    }
}

impl From<Time> for Shown {
    fn from(t: Time) -> Self {
        Self::Time(t)
    }
}

wire! {
    /// A short text and its tone: a badge, or a toned subtitle; `mono` sets a fixed-width face, `glyph` draws a mark before it, `popover` makes a badge open an anchored preview and `hits` marks a row subtitle's matched words, each `[from, to)` in Unicode characters.
    pub struct Label {
        text: Shown,
        tone: Option<Tone>,
        mono: Option<bool>,
        glyph: Option<String>,
        popover: Option<Popover>,
        hits: Option<Vec<[u32; 2]>>,
    }
}

fn hit(v: &Value) -> bool {
    match v {
        Value::Object(o) if o.contains_key("type") => false,
        Value::Object(o) => (o.contains_key("hits") && o.contains_key("text")) || o.values().any(hit),
        Value::Array(a) => a.iter().any(hit),
        _ => false,
    }
}

pub(crate) fn astray(kind: &str, block: &Fields) -> Option<String> {
    if block.iter().any(|(f, v)| (kind != "row" || f != "subtitle") && hit(v)) {
        return Some("hits on a label that is not a row's subtitle".into());
    }
    super::affix::astray_kbd(block)
}

/// Splits `0..len` into runs, each `true` inside the sorted union of the hit `spans`.
pub fn hit_runs(mut spans: Vec<(usize, usize)>, len: usize) -> Vec<(Range<usize>, bool)> {
    spans.retain(|(a, b)| a < b);
    spans.sort_unstable();
    let mut merged: Vec<(usize, usize)> = vec![];
    for (a, b) in spans {
        match merged.last_mut() {
            Some(last) if a <= last.1 => last.1 = last.1.max(b),
            _ => merged.push((a, b)),
        }
    }
    let mut out = vec![];
    let mut done = 0;
    for (a, b) in merged {
        if a > done {
            out.push((done..a, false));
        }
        out.push((a..b, true));
        done = b;
    }
    if done < len {
        out.push((done..len, false));
    }
    out
}

impl Chip {
    /// The chip's `color` as RGB when it is `#rrggbb`, and whether that fill reads better under light text than dark.
    #[must_use]
    pub fn fill(&self) -> Option<([u8; 3], bool)> {
        let digits = self.color.as_deref()?.strip_prefix('#').filter(|d| d.len() == 6)?;
        let n = u32::from_str_radix(digits, 16).ok()?;
        let [_, r, g, b] = n.to_be_bytes();
        let linear = |c: u8| {
            let v = f64::from(c) / 255.0;
            if v <= 0.040_45 {
                v / 12.92
            } else {
                ((v + 0.055) / 1.055).powf(2.4)
            }
        };
        let lum = 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
        Some(([r, g, b], lum < 0.19))
    }

    pub(crate) fn unfit_all(chips: Option<&Vec<Chip>>) -> Option<String> {
        chips?
            .iter()
            .find(|c| c.color.is_some() && c.fill().is_none())
            .map(|c| {
                format!(
                    "a chip colour {:?} that is not #rrggbb",
                    c.color.as_deref().unwrap_or_default()
                )
            })
    }
}

impl Label {
    pub(crate) fn unfit_hits(&self) -> Option<String> {
        let hits = self.hits.as_ref()?;
        let Shown::Text(text) = &self.text else {
            return Some("hits on a subtitle whose text is not a plain string".into());
        };
        let n = text.chars().count();
        hits.iter().find_map(|&[from, to]| {
            if from >= to {
                Some(format!("a hit [{from}, {to}) that is empty or reversed"))
            } else if usize::try_from(to).map_or(true, |to| to > n) {
                Some(format!("a hit [{from}, {to}) past the subtitle's {n} characters"))
            } else {
                None
            }
        })
    }
}

wire! {
    /// A small chip in a row's or card's wrapping line: a label whose `color` (`#rrggbb`) fills it in place of its tone, its text kept readable, and whose `tap` runs on its own, not the row's or card's.
    pub struct Chip {
        text: Shown,
        tone: Option<Tone>,
        color: Option<String>,
        mono: Option<bool>,
        glyph: Option<String>,
        popover: Option<Popover>,
        tap: Option<Tap>,
    }
}

wire! {
    /// A badge's anchored preview: hover or tap opens it beside the badge without dimming the screen, an outside tap or Escape closes it; each item is a line.
    pub struct Popover {
        title: Option<String>,
        items: Vec<Label>,
    }
}

/// A subtitle: plain text, or text with a tone.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[serde(untagged)]
pub enum Toned {
    Text(String),
    Label(Label),
}

wire! {
    /// A table's or list's next page: the action to send and the app's opaque cursor.
    pub struct Page {
        action: String,
        cursor: String,
    }
}

/// A list's next page: a link to it, or an action that loads it in place.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[serde(untagged)]
pub enum More {
    Link(String),
    Page(Page),
}

impl From<&str> for Toned {
    fn from(s: &str) -> Self {
        Self::Text(s.into())
    }
}

wire! {
    /// What a tap does: open a screen or sheet, send an action, open a thread or a URL, focus, copy.
    pub struct Tap {
        open: Option<String>,
        sheet: Option<String>,
        action: Option<String>,
        values: Option<Fields>,
        thread: Option<String>,
        url: Option<String>,
        focus: Option<String>,
        copy: Option<String>,
        set: Option<Vec<Set>>,
        keep: Option<bool>,
    }
}

wire! {
    /// A listed item that cannot be picked: drawn in the muted tone, its name saying it is unavailable; its own `tap` (such as signing in) runs instead of a pick, a link or a selection change.
    pub struct Muted {
        tap: Option<Tap>,
    }
}

wire! {
    /// A tap's change of local state: `key` becomes the value of `to`; nothing is sent.
    #[cfg_attr(feature = "schema", schemars(rename = "SetState"))]
    pub struct Set {
        key: String,
        to: Expr,
    }
}

wire! {
    /// A field's test: while `ok` does not hold, the field shows `say` and its form's submit is off.
    pub struct Check {
        ok: Expr,
        say: String,
    }
}

wire! {
    /// The question asked before an action runs.
    pub struct Confirm {
        title: String,
        message: Option<String>,
        ok: Option<String>,
        destructive: Option<bool>,
    }
}

wire! {
    /// A labelled action: a screen's button, a swipe, a menu item; its `icon` names a symbol (`plus`, `gear`, `share`, `info`, `filter`, `more`) or is a glyph drawn as it is, and a renderer that draws neither shows the label; its `style` sets primary, plain, or destructive emphasis where supported; its `haptic` plays when it is tapped where the renderer can play one; `form` names a form on the screen whose values its action sends too, over its own `values`; `kbd` shows keycap hints and `pressed` marks toggle state.
    pub struct Act {
        label: String,
        icon: Option<String>,
        action: Option<String>,
        values: Option<Fields>,
        tone: Option<Tone>,
        style: Option<ButtonStyle>,
        tap: Option<Tap>,
        confirm: Option<Confirm>,
        menu: Option<Vec<Act>>,
        enabled: Option<Expr>,
        haptic: Option<Haptic>,
        form: Option<String>,
        kbd: Option<Vec<String>>,
        pressed: Option<bool>,
    }
}

wire! {
    /// An acted-on block's one-line result: its mark's tone, its text, and the label of the action that opens the full block again.
    pub struct Settled {
        text: String,
        tone: Option<Tone>,
        reopen: Option<String>,
    }
}

wire! {
    /// A form's or a sheet's submit button; a form refuses to send with every field empty unless `empty` is true.
    pub struct Submit {
        label: String,
        action: String,
        off: Option<bool>,
        values: Option<Fields>,
        empty: Option<bool>,
    }
}

/// A field's value: text, a number or a switch.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[serde(untagged)]
pub enum FieldValue {
    Text(String),
    Number(Number),
    Flag(bool),
}

impl Default for FieldValue {
    fn default() -> Self {
        Self::Text(String::new())
    }
}

wire! {
    /// A field's default value paired with the short note shown when overridden (e.g. "company 0.005 %").
    pub struct NamedDefault {
        value: FieldValue,
        label: Option<String>,
    }
}

/// A field's default: a bare value, or a value paired with a short `label` shown when overridden.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[serde(untagged)]
pub enum FieldDefault {
    Value(FieldValue),
    Named(NamedDefault),
}

impl FieldDefault {
    /// The underlying default value the field is compared against.
    #[must_use]
    pub fn value(&self) -> &FieldValue {
        match self {
            Self::Value(v) => v,
            Self::Named(n) => &n.value,
        }
    }

    /// The custom short note naming the default, when supplied.
    #[must_use]
    pub fn label(&self) -> Option<&str> {
        match self {
            Self::Value(_) => None,
            Self::Named(n) => n.label.as_deref().filter(|s| !s.is_empty()),
        }
    }

    /// The underlying default value formatted as plain text.
    #[must_use]
    pub fn shown(&self) -> String {
        match self.value() {
            FieldValue::Text(s) => s.clone(),
            FieldValue::Number(n) => n.to_string(),
            FieldValue::Flag(b) => if *b { "on" } else { "off" }.into(),
        }
    }
}

impl From<FieldValue> for FieldDefault {
    fn from(v: FieldValue) -> Self {
        Self::Value(v)
    }
}

impl From<NamedDefault> for FieldDefault {
    fn from(n: NamedDefault) -> Self {
        Self::Named(n)
    }
}

impl From<&str> for FieldDefault {
    fn from(s: &str) -> Self {
        Self::Value(FieldValue::Text(s.into()))
    }
}

impl From<String> for FieldDefault {
    fn from(s: String) -> Self {
        Self::Value(FieldValue::Text(s))
    }
}

impl From<bool> for FieldDefault {
    fn from(b: bool) -> Self {
        Self::Value(FieldValue::Flag(b))
    }
}

wire! {
    /// A screen's bar of unsaved changes.
    pub struct Pending {
        count: String,
        text: String,
        discard: Tap,
        review: Tap,
    }
}

use super::craft::{FigureTile, Swatch};

wire! {
    /// A row's or stat's figure: its state, tool, icon or avatar; non-avatar `icon` renders in a tinted rounded-square tile by default (`tile: false` opts out, or a `Tone` overrides the tint); `avatars` draws a stack of up to `limit` (default 3) overlapped faces, the last a `+N` circle past it, with `count` the whole group's size; `swatch` draws a colour sample.
    pub struct Figure {
        state: Option<Tone>,
        tool: Option<String>,
        icon: Option<String>,
        tile: Option<FigureTile>,
        avatar: Option<String>,
        avatars: Option<Vec<Person>>,
        limit: Option<u8>,
        count: Option<u32>,
        coat: Option<String>,
        grow: Option<String>,
        act: Option<String>,
        issue: Option<u64>,
        moment: Option<String>,
        load: Option<String>,
        swatch: Option<Swatch>,
    }
}

wire! {
    /// One face in an avatar stack: the person's name (read aloud, its first letter drawn with no `image`), `arriving` to fade it in once, and `mood` to move it.
    pub struct Person {
        name: String,
        image: Option<String>,
        arriving: Option<bool>,
        mood: Option<super::Mood>,
    }
}

impl Person {
    /// The face's palette slot from `0` to `11`, the same one a group message from this name gets.
    #[must_use]
    pub fn hue(&self) -> usize {
        super::slot(&self.name)
    }
}

impl Figure {
    /// The faces the stack draws and the `+N` count past its `limit`: three people show all three, six show two and `+4`.
    pub fn stack(&self) -> (&[Person], Option<u32>) {
        let all = self.avatars.as_deref().unwrap_or_default();
        let limit = usize::from(self.limit.unwrap_or(3).max(2));
        let total = self
            .count
            .map_or(all.len(), |c| usize::try_from(c).unwrap_or(usize::MAX).max(all.len()));
        if total <= limit {
            return (all, None);
        }
        let shown = all.get(..limit - 1).unwrap_or(all);
        (shown, u32::try_from(total - shown.len()).ok())
    }

    /// The stack read as one name in `locale`'s words: "Ana and Ben", "Ana, Ben and Chai", "Ana, Ben and 4 more".
    pub fn said(&self, locale: &super::Locale) -> String {
        let (faces, more) = self.stack();
        let names: Vec<&str> = faces.iter().map(|p| p.name.as_str()).collect();
        if let Some(n) = more {
            return names.join(", ") + &locale.word("more").replace("{n}", &n.to_string());
        }
        match names.split_last() {
            Some((last, rest)) if !rest.is_empty() => rest.join(", ") + locale.word("and") + last,
            _ => names.join(""),
        }
    }
}

wire! {
    /// A scene's lane.
    pub struct Lane {
        id: String,
        title: String,
        stage: Option<String>,
        state: LaneState,
        tool: Option<String>,
        since: Option<String>,
        tap: Option<Tap>,
    }
}

wire! {
    /// The lane that ran a round.
    pub struct RoundLane {
        name: Option<String>,
        harness: Option<String>,
        model: Option<String>,
        host: Option<String>,
        lines: Option<Vec<String>>,
    }
}

wire! {
    /// A labelled tap.
    pub struct Link {
        label: String,
        tap: Tap,
    }
}

wire! {
    /// One round of a row's work: its state, lane, blocks and links.
    pub struct Round {
        id: String,
        name: String,
        state: LaneState,
        summary: Option<String>,
        since: Option<String>,
        tap: Option<Tap>,
        lane: Option<RoundLane>,
        blocks: Option<Vec<Block>>,
        links: Option<Vec<Link>>,
    }
}

wire! {
    /// A scene's sky: its kind, wind from 0 to 1, fog from 0 to 2, a storm, and its line.
    pub struct Weather {
        sky: Sky,
        wind: Option<Number>,
        fog: Option<u8>,
        storm: Option<bool>,
        line: Option<String>,
    }
}

wire! {
    /// A scene's repo: its colour, its summary line and its bands of lanes.
    pub struct SceneRepo {
        id: String,
        title: String,
        color: Option<String>,
        subtitle: Option<String>,
        blocks: Vec<Band>,
    }
}

wire! {
    /// A band of a scene's repo: a header over its rows, or over blocks.
    pub struct Band {
        #[serde(rename = "type")]
        kind: String,
        id: String,
        header: Option<String>,
        rows: Option<Vec<SceneRow>>,
        blocks: Option<Vec<Block>>,
    }
}

wire! {
    /// One row of a scene's band: an issue or a lane, with its host, the issue it needs you on and its blocker.
    pub struct SceneRow {
        id: String,
        title: String,
        subtitle: Option<String>,
        figure: Option<Figure>,
        tone: Option<Tone>,
        value: Option<String>,
        tap: Option<Tap>,
        #[serde(deserialize_with = "null_kept")]
        host: Option<Nullable<String>>,
        #[serde(deserialize_with = "null_kept")]
        needs: Option<Nullable<u64>>,
        #[serde(deserialize_with = "null_kept")]
        blocked_by: Option<Nullable<u64>>,
    }
}

fn null_kept<'de, D: serde::Deserializer<'de>, T: Deserialize<'de>>(d: D) -> Result<Option<Nullable<T>>, D::Error> {
    Option::<T>::deserialize(d).map(Some)
}

/// A diagram's nodes: a list of nodes by `id`, or a map of nodes by name.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[serde(untagged)]
pub enum Nodes {
    List(Vec<Node>),
    Map(BTreeMap<String, Node>),
}

impl Nodes {
    /// The node of this id.
    #[must_use]
    pub fn get(&self, id: &str) -> Option<&Node> {
        match self {
            Self::List(l) => l.iter().find(|n| n.id.as_deref() == Some(id)),
            Self::Map(m) => m.get(id),
        }
    }
}

wire! {
    /// A node of a diagram.
    pub struct Node {
        id: Option<String>,
        state: Option<Tone>,
        coat: Option<String>,
        tap: Option<Tap>,
        limit: Option<String>,
        label: Option<String>,
        value: Option<String>,
        look: Option<NodeLook>,
        chips: Option<Vec<String>>,
    }
}

words!(NodeLook { Ghost, Dim });

wire! {
    /// A folded card's main action.
    pub struct FoldMain {
        label: String,
        action: String,
        block: Option<String>,
        value: Option<String>,
        values: Option<Fields>,
    }
}

wire! {
    /// What a folded card shows: one line and its main action.
    pub struct Fold {
        line: String,
        main: Option<FoldMain>,
    }
}

wire! {
    /// A section that folds: whether the screen draws it open; a tap on its header sends `fold` with the other state.
    pub struct SectionFold {
        open: bool,
    }
}

words!(SaveState {
    Saved,
    Dirty,
    Saving,
    Conflict
});

impl SaveState {
    /// The words an autosave status shows for this state.
    pub fn said(&self) -> &str {
        match self {
            Self::Dirty => "Unsaved changes",
            Self::Saving => "Saving…",
            Self::Saved => "Saved",
            Self::Conflict => "Not saved: changed elsewhere, reload to see it",
            Self::Other(s) => s,
        }
    }
}

wire! {
    /// Debounced autosave: `action` goes out once, `wait` ms (800 by default) after the last edit, with the values and `version`; `state` is the host's answer, `conflict` when it refused the version, and the renderer shows it instead of saving over it.
    pub struct Autosave {
        action: String,
        wait: Option<u32>,
        version: Option<String>,
        state: Option<SaveState>,
    }
}

wire! {
    /// What a board's `move` sends: the moved card's id and the id of the lane it goes to.
    pub struct CardMove {
        card: String,
        lane: String,
    }
}

wire! {
    /// A section's place in a `columns` section: `width` px, else a `fill` share of the width left (1); never under `min` or over `max` px, a drag on its `stretch` included.
    pub struct SectionColumn {
        width: Option<u32>,
        fill: Option<u32>,
        min: Option<u32>,
        max: Option<u32>,
    }
}

wire! {
    /// One figure of a stat.
    pub struct Tile {
        id: Option<String>,
        label: String,
        value: Shown,
        unit: Option<String>,
        tone: Option<Tone>,
        figure: Option<Figure>,
        spark: Option<Vec<Number>>,
    }
}

wire! {
    /// One step of a stepper: a done one with a tap can be pressed.
    pub struct Stage {
        id: String,
        label: String,
        sub: Option<String>,
        tap: Option<Tap>,
    }
}

wire! {
    /// One progress bar: its value from 0 to 100 and its tone.
    pub struct Bar {
        label: String,
        value: u8,
        tone: Option<Tone>,
        sub: Option<String>,
    }
}

wire! {
    /// A row's leading checkbox, ticked while `checked`; a tap sends `action` with `values` and `checked` set to its new state, and `disabled` or no `action` draws it read-only.
    pub struct RowTick {
        checked: Option<bool>,
        action: Option<String>,
        values: Option<Fields>,
        disabled: Option<bool>,
    }
}

wire! {
    /// A row's leading rail label (such as a day number and weekday) beside its content or paired cells.
    pub struct RowRail {
        label: String,
        sub: Option<String>,
    }
}

wire! {
    /// One image: its caption drawn under it, its badge on its corner.
    pub struct Image {
        src: String,
        alt: Option<String>,
        caption: Option<String>,
        badge: Option<Label>,
    }
}

wire! {
    /// One hunk of a diff: its `@@` line, its lines, and the old and new line numbers it starts at.
    pub struct Hunk {
        at: String,
        lines: Vec<String>,
        old: Option<u32>,
        new: Option<u32>,
    }
}

wire! {
    /// An editor's error on a line.
    pub struct LineError {
        line: i64,
        message: String,
    }
}

wire! {
    /// One row of a `lines` block: its id and values by column name; a `note` row draws `values.note` across the row and is left out of `calc`, `sum` and `balance`; `parent` names the row it sits under, listed after it, drawn indented and removed with it; `menu` sends each act with `row`, the row's id; `blocks` fold out under the row with the block's `detail` fields, `open` at first.
    pub struct LineItem {
        id: String,
        values: Fields,
        kind: Option<LineKind>,
        parent: Option<String>,
        menu: Option<Vec<Act>>,
        blocks: Option<Vec<Block>>,
        open: Option<bool>,
    }
}

wire! {
    /// An app's check on a `lines` block: on a row and a column, or on the whole block; a `warn` mark draws the cell in the warn tone and never holds the submit, and an empty `message` adds no line.
    pub struct RowError {
        row: Option<String>,
        name: Option<String>,
        #[serde(default)]
        message: String,
        tone: Option<RowTone>,
    }
}

wire! {
    /// A composer's picker: its name, current value and choices, and an `icon` drawn before the value.
    pub struct ComposerChip {
        name: String,
        cur: Nullable<String>,
        all: Vec<String>,
        icon: Option<String>,
    }
}

wire! {
    /// A message queued for the turn's end.
    pub struct Queued {
        q: u64,
        text: String,
    }
}

wire! {
    /// A composer's turn in progress: when it started.
    pub struct Working {
        since: String,
    }
}

wire! {
    /// A composer's dictation in progress, drawn in place of its pill: the words `heard` so far after the field's text, up to 3 lines; a waveform at `level`, from 0 to 1; a plain Stop (`Esc`, named "Stop and edit") sending `stop` and a primary Send (`Return`) sending `send`, each with `values.text`, the field's text and the words heard; Send is disabled while nothing is heard.
    pub struct Dictating {
        heard: Option<String>,
        level: Option<Number>,
        stop: String,
        send: String,
    }
}

wire! {
    /// What a message's speaker is doing now: a short phrase and when it began; a sheen sweeps across it by default (`shimmer: false` turns it off, `shimmer: true` draws one quiet line), still under reduced motion.
    pub struct Activity {
        phrase: String,
        since: String,
        shimmer: Option<bool>,
    }
}

wire! {
    /// One emoji reaction on a message: the emoji, how many reacted with it and whether I did.
    pub struct Reaction {
        emoji: String,
        count: u64,
        mine: Option<bool>,
    }
}

wire! {
    /// A picked recipient in a token bar: its id, its name and its face.
    pub struct BarToken {
        id: String,
        name: String,
        avatar: Option<String>,
        color: Option<SeriesColour>,
    }
}

wire! {
    /// A gesture a block allows: the action its result is sent as, under `name` in the action's values.
    pub struct Gesture {
        action: String,
        name: String,
        enabled: Option<Expr>,
    }
}

wire! {
    /// What a client with no view for a block's `type` draws: a plain row.
    pub struct Fallback {
        title: String,
        subtitle: Option<String>,
        tap: Option<Tap>,
    }
}

wire! {
    /// A toast's undo: its label (default "undo") and the action it sends, with any confirm.
    pub struct Undo {
        label: Option<String>,
        action: String,
        values: Option<Fields>,
        confirm: Option<Confirm>,
    }
}

wire! {
    /// One page of a `pages` block: its picture, what it shows, and its size in pixels.
    pub struct PageImage {
        src: String,
        alt: String,
        width: u32,
        height: u32,
    }
}
