use serde::{Deserialize, Serialize};

use crate::kind::{linkable, Block, Fallback, Fit, Page};

listed! { 43: Terminal(Terminal) = "terminal" }

words!(CursorShape { Block, Bar, Underline });

/// A colour: a palette index (0 to 15 the named colours, up to 255 the xterm palette) or `[r, g, b]`.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[serde(untagged)]
pub enum TermColour {
    Index(u8),
    Rgb([u8; 3]),
}

wire! {
    /// Cells of one row that share a pen; `cells` is their width when it is not one per character.
    pub struct TermRun {
        text: String,
        fg: Option<TermColour>,
        bg: Option<TermColour>,
        bold: Option<bool>,
        italic: Option<bool>,
        underline: Option<bool>,
        inverse: Option<bool>,
        cells: Option<u16>,
        link: Option<String>,
    }
}

wire! {
    /// One row of the grid, left to right; no runs is a blank row.
    pub struct TermRow {
        runs: Vec<TermRun>,
    }
}

wire! {
    /// Where the cursor is, from 0, how it is drawn, and whether it is.
    pub struct TermCursor {
        row: u16,
        col: u16,
        shape: Option<CursorShape>,
        hidden: Option<bool>,
    }
}

kind! {
    /// A live terminal: a grid of styled rows its source keeps, a cursor, and what is typed sent as one action.
    pub struct Terminal {
        id: Option<String>,
        title: String,
        cols: u16,
        rows: Vec<TermRow>,
        cursor: TermCursor,
        input: Option<String>,
        history: Option<Vec<TermRow>>,
        earlier: Option<Page>,
    }
}

wire! {
    /// The grid's size in cells.
    pub struct TermSize {
        cols: u16,
        rows: u16,
    }
}

wire! {
    /// A row of the grid by its index, with its new runs.
    pub struct PaintRow {
        at: u16,
        runs: Vec<TermRun>,
    }
}

wire! {
    /// What changed in a terminal: rows that left the top, a new size, changed rows and the cursor.
    pub struct Paint {
        id: String,
        drop: Option<usize>,
        #[serde(default, skip_serializing_if = "Vec::is_empty")]
        scrolled: Vec<TermRow>,
        size: Option<TermSize>,
        #[serde(default, skip_serializing_if = "Vec::is_empty")]
        rows: Vec<PaintRow>,
        cursor: Option<TermCursor>,
    }
}

wire! {
    /// A key that is no text: a name of `TermKey::NAMED` or one character, with the modifiers held.
    pub struct TermKey {
        key: String,
        ctrl: Option<bool>,
        alt: Option<bool>,
        shift: Option<bool>,
    }
}

/// One thing done in a terminal; its `input` action carries them in order as `values.events`.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[serde(tag = "on", rename_all = "lowercase")]
pub enum TermEvent {
    Text { text: String },
    Key(TermKey),
    Paste { text: String },
    Resize { cols: u16, rows: u16 },
    Focus,
    Blur,
}

/// A key press as a view reads it: the key's name or the character it typed, the modifiers held, and whether the keyboard is an Apple one.
#[derive(Clone, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
pub struct Press {
    pub key: String,
    #[serde(default)]
    pub ctrl: bool,
    #[serde(default)]
    pub alt: bool,
    #[serde(default)]
    pub shift: bool,
    #[serde(default)]
    pub meta: bool,
    #[serde(default)]
    pub apple: bool,
}

/// A place in a terminal's rows: a row from the top and a cell from the left.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, PartialOrd, Ord, Serialize, Deserialize)]
pub struct TermAt {
    pub row: usize,
    pub col: usize,
}

const LEVELS: [u8; 6] = [0, 95, 135, 175, 215, 255];

fn sized(n: u16) -> bool {
    (1..=Terminal::MOST).contains(&n)
}

fn text(row: &TermRow) -> String {
    row.runs.iter().map(|r| r.text.as_str()).collect::<String>().trim_end_matches(' ').to_string()
}

impl TermColour {
    /// The colour a renderer paints: a scheme token's name (`--r`) for 0 to 15, else `#rrggbb`.
    #[must_use]
    pub fn shade(&self) -> String {
        let [r, g, b] = match self {
            Self::Index(n) => match n {
                0..=15 => return Terminal::TOKENS.get(usize::from(*n)).copied().unwrap_or("--fg").into(),
                16..=231 => {
                    let k = n - 16;
                    let level = |i: u8| LEVELS.get(usize::from(i)).copied().unwrap_or(0);
                    [level(k / 36), level(k / 6 % 6), level(k % 6)]
                }
                _ => [8 + 10 * (n - 232); 3],
            },
            Self::Rgb(c) => *c,
        };
        format!("#{r:02x}{g:02x}{b:02x}")
    }
}

impl TermRun {
    /// The run's width in cells: `cells`, else its number of characters.
    #[must_use]
    pub fn column(&self) -> usize {
        self.cells.map_or_else(|| self.text.chars().count(), usize::from)
    }
}

impl TermKey {
    /// The keys that are no character.
    pub const NAMED: [&'static str; 26] = [
        "enter", "tab", "esc", "backspace", "delete", "insert", "up", "down", "left", "right", "home", "end",
        "page-up", "page-down", "f1", "f2", "f3", "f4", "f5", "f6", "f7", "f8", "f9", "f10", "f11", "f12",
    ];
}

impl TermEvent {
    /// The event a key press is, or none when it is the host's own (Cmd, Win or Meta) or no key a terminal knows.
    #[must_use]
    pub fn typed(p: &Press) -> Option<Self> {
        let one = p.key.chars().count() == 1;
        let key = |key: String| {
            Self::Key(TermKey {
                key,
                ctrl: p.ctrl.then_some(true),
                alt: p.alt.then_some(true),
                shift: p.shift.then_some(true),
            })
        };
        if p.meta || p.key.is_empty() {
            None
        } else if TermKey::NAMED.contains(&p.key.as_str()) {
            Some(key(p.key.clone()))
        } else if !one {
            None
        } else if p.ctrl || (p.alt && !p.apple) {
            Some(key(p.key.to_lowercase()))
        } else {
            Some(Self::Text { text: p.key.clone() })
        }
    }

    /// The events with neighbours joined: text with the text after it; of resizes in a row, the last.
    #[must_use]
    pub fn batch(events: &[Self]) -> Vec<Self> {
        let mut out: Vec<Self> = Vec::with_capacity(events.len());
        for e in events {
            match (out.last_mut(), e) {
                (Some(Self::Text { text }), Self::Text { text: more }) => text.push_str(more),
                (Some(last @ Self::Resize { .. }), Self::Resize { .. }) => last.clone_from(e),
                _ => out.push(e.clone()),
            }
        }
        out
    }
}

impl Terminal {
    /// Rows through the cursor or last painted cell, excluding history and unused trailing space.
    pub fn used_rows(&self) -> usize {
        let painted = self.rows.iter().rposition(|row| {
            row.runs.iter().any(|r| {
                r.bg.is_some() || r.inverse == Some(true) || r.underline == Some(true) || !r.text.trim_matches(' ').is_empty()
            })
        });
        painted.map_or(0, |i| i + 1).max(usize::from(self.cursor.row) + 1).min(self.rows.len())
    }

    /// The colour tokens of the sixteen named colours, by index.
    pub const TOKENS: [&'static str; 16] = [
        "--bg", "--r", "--g", "--a", "--link", "--p", "--c", "--fg", "--mute", "--r", "--g", "--a", "--link", "--p",
        "--c", "--fg",
    ];
    /// The most rows `history` holds.
    pub const HISTORY: usize = 2000;
    /// The most columns, and the most rows, of a grid.
    pub const MOST: u16 = 500;

    /// A terminal of `cols` by `rows` blank cells, the cursor top left.
    #[must_use]
    pub fn blank(title: impl Into<String>, cols: u16, rows: u16) -> Self {
        Self::new(title, cols, vec![TermRow::default(); usize::from(rows)], TermCursor::default())
    }

    /// Why the terminal is unfit to send: a grid outside 1 to 500, the cursor off it, `history` over 2,000 rows, or a link no screen may carry.
    #[must_use]
    pub fn unfit(&self) -> Option<String> {
        let (cols, rows) = (self.cols, self.rows.len());
        if !sized(cols) || !u16::try_from(rows).is_ok_and(sized) {
            return Some(format!("a grid of {cols} by {rows}: each from 1 to {}", Self::MOST));
        }
        let c = &self.cursor;
        if usize::from(c.row) >= rows || c.col >= cols {
            return Some(format!("the cursor at row {}, column {} is off the {cols} by {rows} grid", c.row, c.col));
        }
        let held = self.history.as_ref().map_or(0, Vec::len);
        if held > Self::HISTORY {
            return Some(format!("{held} rows of history: at most {}", Self::HISTORY));
        }
        let all = self.history.iter().flatten().chain(&self.rows).flat_map(|r| &r.runs);
        all.filter_map(|r| r.link.as_deref())
            .find(|l| !linkable(l))
            .map(|l| format!("{l}: a run links only to http, https, mailto, tel or sms"))
    }

    /// Applies `p`: drops then adds history, takes a new size, replaces rows, moves the cursor; changes nothing when it does not fit.
    pub fn paint(&mut self, p: &Paint) -> Result<(), String> {
        let held = self.history.as_ref().map_or(0, Vec::len);
        let drop = p.drop.unwrap_or(0);
        if drop > held {
            return Err(format!("drop {drop} of {held} rows of history"));
        }
        let kept = held - drop + p.scrolled.len();
        if kept > Self::HISTORY {
            return Err(format!("{kept} rows of history: at most {}", Self::HISTORY));
        }
        let (cols, rows) = match &p.size {
            Some(s) if !sized(s.cols) || !sized(s.rows) => {
                return Err(format!("a size of {} by {}: each from 1 to {}", s.cols, s.rows, Self::MOST));
            }
            Some(s) => (s.cols, usize::from(s.rows)),
            None => (self.cols, self.rows.len()),
        };
        if let Some(r) = p.rows.iter().find(|r| usize::from(r.at) >= rows) {
            return Err(format!("row {} of {rows} rows", r.at));
        }
        let c = p.cursor.as_ref().unwrap_or(&self.cursor);
        if usize::from(c.row) >= rows || c.col >= cols {
            return Err(format!("the cursor at row {}, column {} is off the {cols} by {rows} grid", c.row, c.col));
        }
        if drop > 0 || !p.scrolled.is_empty() {
            let h = self.history.get_or_insert_with(Vec::new);
            h.drain(..drop);
            h.extend_from_slice(&p.scrolled);
        }
        if let Some(s) = &p.size {
            self.cols = s.cols;
            self.rows = vec![TermRow::default(); usize::from(s.rows)];
        }
        for r in &p.rows {
            if let Some(row) = self.rows.get_mut(usize::from(r.at)) {
                row.runs.clone_from(&r.runs);
            }
        }
        if let Some(c) = &p.cursor {
            self.cursor = c.clone();
        }
        Ok(())
    }

    pub(crate) fn painted(&self, new: &Self, id: &str, fields: &mut crate::kind::Fields) -> Option<Paint> {
        for k in ["cols", "rows", "cursor"] {
            fields.remove(k);
        }
        let (drop, scrolled) = match (self.history.as_deref(), new.history.as_deref()) {
            (Some(a), Some(b)) if a != b => {
                let joined = (0..a.len().max(1)).find_map(|d| {
                    let kept = a.get(d..)?;
                    Some((d, b.strip_prefix(kept)?.to_vec()))
                });
                if joined.is_some() {
                    fields.remove("history");
                }
                joined.unwrap_or_default()
            }
            _ => (0, vec![]),
        };
        let size = (self.cols != new.cols || self.rows.len() != new.rows.len()).then(|| TermSize {
            cols: new.cols,
            rows: u16::try_from(new.rows.len()).unwrap_or(Self::MOST),
        });
        let rows = new.rows.iter().enumerate().filter(|(i, r)| match size {
            Some(_) => !r.runs.is_empty(),
            None => self.rows.get(*i) != Some(*r),
        });
        let rows: Vec<PaintRow> = rows
            .filter_map(|(i, r)| {
                Some(PaintRow {
                    at: u16::try_from(i).ok()?,
                    runs: r.runs.clone(),
                })
            })
            .collect();
        let cursor = (self.cursor != new.cursor).then(|| new.cursor.clone());
        let p = Paint {
            id: id.into(),
            drop: (drop > 0).then_some(drop),
            scrolled,
            size,
            rows,
            cursor,
        };
        (p.drop.is_some() || !p.scrolled.is_empty() || p.size.is_some() || !p.rows.is_empty() || p.cursor.is_some())
            .then_some(p)
    }

    /// What a client with no terminal view draws: the title, and the text of the cursor's row or else the last row that is not blank.
    #[must_use]
    pub fn fallback(&self) -> Fallback {
        let at = self.rows.get(usize::from(self.cursor.row)).map(text).filter(|t| !t.is_empty());
        let line = at.or_else(|| self.rows.iter().rev().map(text).find(|t| !t.is_empty()));
        Fallback {
            title: self.title.clone(),
            subtitle: line,
            tap: None,
        }
    }

    /// The size a box of `width` by `height` holds in cells of `cell_w` by `cell_h`: each floored, held to 1 to 500.
    #[must_use]
    pub fn fit(width: f64, height: f64, cell_w: f64, cell_h: f64) -> TermSize {
        let count = |span: f64, cell: f64| {
            let n = if cell > 0.0 { (span / cell).floor() } else { 0.0 };
            (1..=Self::MOST).rev().find(|m| f64::from(*m) <= n).unwrap_or(1)
        };
        TermSize {
            cols: count(width, cell_w),
            rows: count(height, cell_h),
        }
    }

    /// What a copy from `from` to `to` holds: the characters row by row, trailing blanks dropped, rows joined by a newline.
    #[must_use]
    pub fn copied(rows: &[TermRow], from: TermAt, to: TermAt) -> String {
        let (a, b) = if from <= to { (from, to) } else { (to, from) };
        let mut out = vec![];
        for (i, row) in rows.iter().enumerate().skip(a.row).take(b.row.saturating_sub(a.row) + 1) {
            let lo = if i == a.row { a.col } else { 0 };
            let hi = if i == b.row { b.col } else { usize::MAX };
            let mut line = String::new();
            let mut at = 0;
            for run in &row.runs {
                let n = run.text.chars().count().max(1);
                let w = run.column();
                for (k, ch) in run.text.chars().enumerate() {
                    let col = at + k * w / n;
                    if (lo..hi).contains(&col) {
                        line.push(ch);
                    }
                }
                at += w;
            }
            out.push(line.trim_end_matches(' ').to_string());
        }
        out.join("\n")
    }
}

fn run(text: &str) -> TermRun {
    TermRun {
        text: text.into(),
        ..TermRun::default()
    }
}

fn pen(text: &str, fg: u8) -> TermRun {
    TermRun {
        fg: Some(TermColour::Index(fg)),
        ..run(text)
    }
}

fn row(runs: Vec<TermRun>) -> TermRow {
    TermRow { runs }
}

fn prompt(cmd: &str) -> Vec<TermRun> {
    vec![
        TermRun {
            bold: Some(true),
            ..pen("~/blocks ", 4)
        },
        run(&format!("$ {cmd}")),
    ]
}

fn styled() -> TermRow {
    row(vec![
        TermRun {
            bold: Some(true),
            ..run("bold")
        },
        run(" "),
        TermRun {
            italic: Some(true),
            ..run("italic")
        },
        run(" "),
        TermRun {
            underline: Some(true),
            ..run("underline")
        },
        run(" "),
        TermRun {
            inverse: Some(true),
            ..run("inverse")
        },
    ])
}

fn linked() -> TermRow {
    row(vec![
        run("docs: "),
        TermRun {
            underline: Some(true),
            link: Some("https://github.com/jirathip-dev/blocks".into()),
            ..pen("github.com/jirathip-dev/blocks", 4)
        },
    ])
}

fn shell() -> Terminal {
    let colours = ["black", "red", "green", "yellow", "blue", "magenta", "cyan", "white"];
    let named = |base: u8| {
        let runs = colours.iter().zip(base..).map(|(n, i)| pen(&format!("{n} "), i));
        row(runs.collect())
    };
    let palette = (16..=255).step_by(4).map(|i| TermRun {
        bg: Some(TermColour::Index(i)),
        ..run(" ")
    });
    let rgb = (0..12_u8).map(|i| TermRun {
        bg: Some(TermColour::Rgb([i * 21, 128, 255 - i * 21])),
        ..run("  ")
    });
    let wide = |t: &str, cells: u16| TermRun {
        cells: Some(cells),
        ..run(t)
    };
    let rows = vec![
        row(prompt("ls --color")),
        named(0),
        named(8),
        styled(),
        row(palette.collect()),
        row(rgb.collect()),
        row(vec![run("│"), wide("日本語", 6), run(" "), wide("한글", 4), run("│")]),
        linked(),
        row(prompt("")),
    ];
    let mut t = Terminal::blank("Shell", 60, 16).id("term").input("type");
    for (r, new) in t.rows.iter_mut().zip(rows) {
        *r = new;
    }
    t.history = Some(vec![row(vec![run("Last login: Sat Dec  5 09:12 on ttys001")])]);
    t.cursor = TermCursor {
        row: 8,
        col: 11,
        ..TermCursor::default()
    };
    t
}

fn watch() -> Terminal {
    let log = |i: u16| {
        let (fg, what) = if i % 4 == 3 { (3, "warning") } else { (2, "Compiling") };
        row(vec![pen(&format!("{what:>12} "), fg), run(&format!("crate-{i} v0.{i}.0"))])
    };
    let mut t = Terminal::blank("Agent: build", 48, 12).id("watch");
    t.history = Some((0..8).map(log).collect());
    for (r, i) in t.rows.iter_mut().zip(8..) {
        *r = log(i);
    }
    if let Some(last) = t.rows.last_mut() {
        *last = row(vec![pen("    Finished ", 2), run("dev profile in 4.2s")]);
    }
    t.earlier = Some(Page {
        action: "earlier".into(),
        cursor: "1200".into(),
    });
    t.cursor = TermCursor {
        row: 11,
        col: 0,
        hidden: Some(true),
        ..TermCursor::default()
    };
    t
}

pub(super) fn sample() -> Vec<Block> {
    vec![Block::Terminal(Box::new(shell())), Block::Terminal(Box::new(watch()))]
}

impl Fit for Terminal {
    const UNFIT: Option<fn(&Self) -> Option<String>> = Some(Self::unfit);
    const FALLBACK: Option<fn(&Self) -> Fallback> = Some(Self::fallback);
}
