use serde::{Deserialize, Serialize};

#[macro_use]
mod macros;
mod affix;
mod backdrop;
mod core;
mod craft;
mod field;
mod fit;
mod locale;
mod mood;
mod parts;
mod read;
mod sample;
#[cfg(feature = "input")]
mod sent;
pub mod syntax;
pub mod trace;
#[doc(hidden)]
pub mod tracks;

pub use affix::*;
pub use backdrop::*;
#[doc(hidden)]
pub use core::words as timeline_words;
pub use core::*;
pub use craft::*;
pub use field::*;
pub(crate) use fit::{BuilderSpec, Fit, Held};
pub use locale::{Era, Lang, Locale};
pub use mood::{css as mood_css, Mood, Pose, BACK};
pub use parts::*;
#[doc(hidden)]
pub use read::{image_url, linkable};
pub use sample::{fixtures, samples};
#[cfg(feature = "input")]
pub use sent::{FromField, Misfit, Sends, Sometimes};
pub use trace::{
    auto_group_summary, format_duration_ms, highlight_set, is_settled_tool, is_settled_tool_block, item_glyph,
    max_line_chars, message_runs, split_summary, state_glyph, trace_summary_blocks, trace_summary_values, TraceSummary,
    WRAP_CHAR_THRESHOLD,
};

wire! {
    /// A block of a `type` that is no core kind: an app's own, kept whole.
    pub struct AppBlock {
        #[serde(rename = "type", deserialize_with = "app_kind")]
        kind: String,
        id: Option<String>,
        fallback: Option<Fallback>,
        #[serde(flatten)]
        more: Fields,
    }
}

/// A name or a field that still reads and draws, and what to write instead.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Old {
    pub was: &'static str,
    pub field: Option<&'static str>,
    pub write: &'static str,
    pub gone: u8,
}

/// One compiled Rust constructor form and its chainable setter methods.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct BuilderCtor {
    pub variant: Option<&'static str>,
    pub rust_type: &'static str,
    pub params: &'static [(&'static str, &'static str)],
    pub setters: &'static [(&'static str, &'static str)],
}

/// One compiled Rust block or field kind's builder metadata.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct BuilderInfo {
    pub kind: &'static str,
    pub variant: &'static str,
    pub rust_type: &'static str,
    pub ctors: &'static [BuilderCtor],
}

fn app_kind<'de, D: serde::Deserializer<'de>>(d: D) -> Result<String, D::Error> {
    let kind = String::deserialize(d)?;
    if Block::KINDS.contains(&kind.as_str()) {
        return Err(serde::de::Error::custom(format!(
            "a `{kind}` block that does not fit its kind"
        )));
    }
    Ok(kind)
}
