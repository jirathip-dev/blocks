use serde_json::Number;

use crate::kind::sample::text;
use crate::kind::{Block, Fit, Part, ProseRhythm, Span, TextStyle, Tone};

listed! { 14: Text(Text) = "text" }

kind! {
    /// Text: short markdown, a tree of parts, or a plain styled line.
    pub struct Text {
        id: Option<String>,
        markdown: Option<String>,
        parts: Option<Vec<Part>>,
        streaming: Option<bool>,
        style: Option<TextStyle>,
        rhythm: Option<ProseRhythm>,
        until: Option<String>,
        text: Option<String>,
        size: Option<Number>,
        weight: Option<String>,
        font: Option<String>,
        tone: Option<Tone>,
        center: Option<bool>,
        top: Option<Number>,
        sources: Option<String>,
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
        if self.sources.is_some() && self.parts.is_none() {
            return Some("`sources` with no `parts`".into());
        }
        if self.parts.iter().flatten().any(Part::cites_zero) {
            return Some("a citation `cite: 0`: sources count from 1".into());
        }
        if self.streaming.is_some() && self.parts.is_none() {
            return Some("`streaming` with no `parts`".into());
        }
        if let Some(rhythm) = &self.rhythm {
            if self.parts.is_none() && self.markdown.is_none() {
                return Some("`rhythm` requires `parts` or `markdown`".into());
            }
            if let ProseRhythm::Knobs(k) = rhythm {
                for (name, val, min, max) in [
                    ("size", k.size.as_ref(), 0.75, 2.0),
                    ("leading", k.leading.as_ref(), 1.15, 2.2),
                    ("flow", k.flow.as_ref(), 0.25, 2.0),
                ] {
                    if val.is_some_and(|n| n.as_f64().is_none_or(|x| !x.is_finite() || !(min..=max).contains(&x))) {
                        return Some(format!("`rhythm.{name}` must be between {min} and {max}"));
                    }
                }
            }
        }
        None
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
