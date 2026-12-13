use serde_json::Number;

use crate::kind::sample::text;
use crate::kind::{Block, Fit, Part, Span, TextStyle, Tone};

listed! { 14: Text(Text) = "text" }

kind! {
    /// Text: short markdown, a tree of parts, or a plain styled line.
    pub struct Text {
        id: Option<String>,
        markdown: Option<String>,
        parts: Option<Vec<Part>>,
        streaming: Option<bool>,
        style: Option<TextStyle>,
        until: Option<String>,
        text: Option<String>,
        size: Option<Number>,
        weight: Option<String>,
        font: Option<String>,
        tone: Option<Tone>,
        center: Option<bool>,
        top: Option<Number>,
    }
}

impl Text {
    /// The parts of GitHub-flavored `markdown`: headings, paragraphs, nested and task lists, quotes, fenced code, rules, tables; bold, italic, strikethrough, code, links, autolinks and images.
    #[must_use]
    pub fn read(markdown: &str) -> Vec<Part> {
        crate::kind::read::read(markdown)
    }

    pub(crate) fn grow(&mut self, keep: Option<usize>, parts: &[Part], text: &str) -> Result<(), String> {
        let own = self.parts.as_mut().ok_or("a text with no parts")?;
        if let Some(keep) = keep {
            if keep > own.len() {
                return Err(format!("keep {keep} of {} parts", own.len()));
            }
            own.truncate(keep);
        }
        own.extend_from_slice(parts);
        if !text.is_empty() {
            let last = own.last_mut().and_then(Part::tail);
            last.ok_or("no text to add to")?.push_str(text);
        }
        Ok(())
    }

    fn unfit(&self) -> Option<String> {
        let held = [self.markdown.is_some(), self.parts.is_some(), self.text.is_some()];
        if held.into_iter().filter(|h| *h).count() > 1 {
            return Some("a text holds one of `markdown`, `parts` and `text`".into());
        }
        (self.streaming.is_some() && self.parts.is_none()).then(|| "`streaming` with no `parts`".into())
    }
}

impl Fit for Text {
    const UNFIT: Option<fn(&Self) -> Option<String>> = Some(Self::unfit);
}

pub(super) fn sample() -> Vec<Block> {
    let para = |t: &str| Span {
        text: t.into(),
        ..Span::default()
    };
    let parts = vec![
        Part::Heading {
            level: 2,
            spans: vec![para("Release notes")],
        },
        Part::Para {
            spans: vec![para("Text takes a tree of parts.")],
        },
    ];
    vec![
        text("note", "**Hello**"),
        Block::Text(Box::new(Text::new().id("parts").parts(parts))),
        text("code", "Run:\n```sh\njust gen\n```"),
    ]
}
