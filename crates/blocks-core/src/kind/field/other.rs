use serde::Deserialize;

use super::Field;
use crate::expr::Expr;
use crate::kind::Check;

field! {
    /// A field of a type this version does not know: kept whole, drawn as a one-line text input.
    pub struct OtherField {
        #[serde(rename = "type", deserialize_with = "other_type")]
        kind: String,
    }
}

fn other_type<'de, D: serde::Deserializer<'de>>(d: D) -> Result<String, D::Error> {
    let kind = String::deserialize(d)?;
    if Field::TYPES.contains(&kind.as_str()) {
        return Err(serde::de::Error::custom(format!(
            "a `{kind}` field that does not fit its type"
        )));
    }
    Ok(kind)
}
