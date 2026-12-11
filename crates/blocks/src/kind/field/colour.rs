use super::Word;
use crate::expr::Expr;
use crate::kind::{Check, SeriesHue};

field! {
    /// A colour picked from swatches of the theme's twelve series hues, or only those `palette` names; sent as the hue's name (`teal`), as a timeline bar's `series` takes it.
    pub struct ColourField {
        value: Option<SeriesHue>,
        palette: Option<Vec<SeriesHue>>,
    }
}

impl ColourField {
    /// Its role in the drawn tree.
    pub const ROLE: &str = "radiogroup";

    /// The words it draws itself.
    pub const WORDS: &[Word] = &[];

    /// The swatches it draws, in order: each hue's palette slot and name; `palette`'s known hues, else all twelve.
    #[must_use]
    pub fn swatches(&self) -> Vec<(usize, String)> {
        let hues = self.palette.as_deref().unwrap_or(&SeriesHue::ALL);
        hues.iter().filter_map(|h| Some((h.index()?, h.name()))).collect()
    }

    #[cfg(feature = "schema")]
    pub(crate) fn sample() -> Self {
        ColourField::new("group")
            .label("Group colour")
            .value(SeriesHue::Teal)
            .palette(vec![
                SeriesHue::Blue,
                SeriesHue::Teal,
                SeriesHue::Green,
                SeriesHue::Amber,
                SeriesHue::Rose,
            ])
    }
}

#[cfg(feature = "input")]
impl crate::kind::Sends for ColourField {
    fn refuses(&self, sent: &serde_json::Value) -> Option<crate::kind::Misfit> {
        let text = crate::kind::sent::text(sent).ok()?;
        (!self.swatches().iter().any(|s| s.1 == text)).then_some(crate::kind::Misfit::Choice)
    }

    fn keep(&mut self, sent: &serde_json::Value) {
        if self.refuses(sent).is_none() {
            self.value = serde_json::from_value(sent.clone()).ok();
        }
    }
}

reads!(ColourField: text => [String]);
