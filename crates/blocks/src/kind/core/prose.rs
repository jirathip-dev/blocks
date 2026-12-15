use serde::{Deserialize, Serialize};

use crate::kind::{Block, Fields, Text};

listed! { 23: #[doc = "The text kind's parts under their older name: write `text` with the same `parts`."] Prose(Text) = "prose" }
old! { "prose" => "`text` with the same `parts`", gone: 4 }

wire! {
    /// A run of text and how it is set.
    pub struct Span {
        text: String,
        bold: Option<bool>,
        italic: Option<bool>,
        code: Option<bool>,
        strike: Option<bool>,
        link: Option<String>,
        image: Option<String>,
        check: Option<bool>,
        kbd: Option<Vec<String>>,
        cite: Option<u32>,
    }
}

words!(CellAlign {
    Auto,
    Start,
    Center,
    End
});

/// One part of a prose tree.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[serde(tag = "part", rename_all = "kebab-case")]
pub enum Part {
    Heading {
        level: u8,
        spans: Vec<Span>,
    },
    Para {
        spans: Vec<Span>,
    },
    List {
        ordered: bool,
        items: Vec<Vec<Span>>,
        #[serde(default, skip_serializing_if = "Option::is_none")]
        depth: Option<u8>,
        #[serde(default, skip_serializing_if = "Option::is_none")]
        start: Option<u32>,
    },
    Quote {
        spans: Vec<Span>,
    },
    Code {
        #[serde(default, skip_serializing_if = "Option::is_none")]
        lang: Option<String>,
        text: String,
        #[serde(default, skip_serializing_if = "Option::is_none")]
        fold: Option<u32>,
        #[serde(default, skip_serializing_if = "Option::is_none")]
        highlight: Option<Vec<u32>>,
        #[serde(default, skip_serializing_if = "Option::is_none")]
        first: Option<u32>,
        #[serde(default, skip_serializing_if = "Option::is_none")]
        line: Option<String>,
        #[serde(default, skip_serializing_if = "Option::is_none")]
        mark: Option<u32>,
    },
    Rule,
    Table {
        #[serde(default, skip_serializing_if = "Vec::is_empty")]
        align: Vec<CellAlign>,
        head: Vec<Vec<Span>>,
        rows: Vec<Vec<Vec<Span>>>,
    },
}

impl Part {
    /// The line count over which a settled `Part::Code` without `fold` folds automatically.
    pub const AUTO_FOLD_OVER: usize = 30;

    /// The leading lines shown when a settled `Part::Code` folds automatically.
    pub const AUTO_FOLD_SHOW: usize = 20;

    /// The line count a `Part::Code` folds after, or `None` when it shows all lines.
    #[must_use]
    pub fn code_fold(fold: Option<u32>, lines: usize, streaming: bool) -> Option<usize> {
        match fold {
            Some(0) => None,
            Some(n) => usize::try_from(n).ok().filter(|n| lines > *n),
            None if !streaming && lines > Self::AUTO_FOLD_OVER => Some(Self::AUTO_FOLD_SHOW),
            None => None,
        }
    }

    pub(super) fn tail(&mut self) -> Option<&mut String> {
        match self {
            Self::Heading { spans, .. } | Self::Para { spans } | Self::Quote { spans } => Span::open(spans),
            Self::List { items, .. } => Span::open(items.last_mut()?),
            Self::Code { text, .. } => Some(text),
            Self::Table { head, rows, .. } => Span::open(rows.last_mut().unwrap_or(head).last_mut()?),
            Self::Rule => None,
        }
    }

    pub(super) fn cites_zero(&self) -> bool {
        let zero = |spans: &[Span]| spans.iter().any(|s| s.cite == Some(0));
        match self {
            Self::Heading { spans, .. } | Self::Para { spans } | Self::Quote { spans } => zero(spans),
            Self::List { items, .. } => items.iter().any(|i| zero(i)),
            Self::Table { head, rows, .. } => head.iter().chain(rows.iter().flatten()).any(|c| zero(c)),
            Self::Code { .. } | Self::Rule => false,
        }
    }

    pub(crate) fn last_text(&self) -> Option<String> {
        self.clone().tail().map(std::mem::take)
    }
}

impl Span {
    fn open(spans: &mut Vec<Span>) -> Option<&mut String> {
        if spans.last()?.cite.is_some() {
            spans.push(Span::default());
        }
        spans.last_mut().map(|s| &mut s.text)
    }
}

pub(super) fn current(b: Box<Text>) -> Block {
    Block::Text(b)
}

pub(super) fn before(o: &mut Fields) {
    if o.get("type").is_some_and(|t| t == "text") && o.get("parts").is_some_and(serde_json::Value::is_array) {
        o.retain(|k, _| ["id", "parts", "streaming", "show"].contains(&k.as_str()));
        o.insert("type".into(), "prose".into());
    }
}

fn span(text: &str) -> Span {
    Span {
        text: text.into(),
        ..Span::default()
    }
}

pub(super) fn sample() -> Vec<Block> {
    let prose = Text::new().parts(vec![
        Part::Heading {
            level: 2,
            spans: vec![span("Blocks")],
        },
        Part::Para {
            spans: vec![
                span("Typed "),
                Span {
                    bold: Some(true),
                    ..span("screens")
                },
            ],
        },
        Part::List {
            ordered: false,
            items: vec![vec![span("one")], vec![span("two")]],
            depth: None,
            start: None,
        },
        Part::Quote {
            spans: vec![span("Built by type.")],
        },
        Part::Code {
            lang: Some("rust".into()),
            text: "Row::new(\"a\")\n    .title(\"A\")\n    .subtitle(\"B\")\n    .badge(\"new\")\n    .chevron()".into(),
            fold: Some(3),
            highlight: None,
            first: None,
            line: None,
            mark: None,
        },
        Part::Rule,
    ]);
    let gfm = Text::new().parts(Text::read(GFM)).id("gfm");
    vec![Block::Prose(Box::new(prose.id("about"))), Block::Prose(Box::new(gfm))]
}

const GFM: &str = "Release notes\n=============\n\n\
Shipped ~~Friday~~ Monday, see https://blocks.dev/notes.\n\n\
- [x] Tables\n- [ ] Footnotes\n\n\
1. Read\n   - pipes\n   - rows\n2. Draw\n\n\
| Kind | Web | Swift | Desktop | Notes |\n\
|:-----|:---:|:-----:|:-------:|------:|\n\
| table | yes | yes | yes | scrolls sideways at 390 inside its own box |\n\
| image | yes | yes | yes | alt text when it cannot load |\n\n\
![The sample image](/media/a.png)";
