use super::{FileRef, Word};
use crate::expr::Expr;
use crate::kind::Check;

field! {
    /// A signature drawn by finger, pen or mouse on a pad, or the signer's typed name drawn in a script face (`typed: false` turns that off): sent through the file handler as a transparent PNG with black ink, as a list of its one id.
    pub struct SignatureField {
        file: Option<FileRef>,
        typed: Option<bool>,
    }
}

impl SignatureField {
    /// Its role in the drawn tree.
    pub const ROLE: &str = "group";

    /// The words it draws itself.
    pub const WORDS: &[Word] = &[
        ("signHere", "sign here", "เซ็นชื่อที่นี่"),
        ("signPad", "signature pad", "ช่องเซ็นชื่อ"),
        ("signEmpty", "empty", "ว่าง"),
        ("signed", "signed", "เซ็นแล้ว"),
        ("signClear", "clear", "ล้าง"),
        ("signDone", "done", "เสร็จ"),
        ("signChange", "change", "เซ็นใหม่"),
        (
            "sideways",
            "turn your phone sideways for more room",
            "หมุนโทรศัพท์เป็นแนวนอนเพื่อให้มีที่มากขึ้น",
        ),
        ("signOff", "signing is off here", "เซ็นชื่อไม่ได้ที่นี่"),
        ("signType", "type your name instead", "พิมพ์ชื่อแทน"),
        ("signDraw", "draw instead", "วาดแทน"),
        ("signName", "your name", "ชื่อของคุณ"),
    ];

    #[cfg(feature = "schema")]
    pub(crate) fn sample() -> Self {
        let ink = FileRef {
            id: "f-3".into(),
            name: Some("received-by.png".into()),
            src: None,
        };
        SignatureField::new("sign").label("Received by").file(ink)
    }
}

#[cfg(feature = "input")]
impl crate::kind::Sends for SignatureField {}

#[cfg(feature = "input")]
impl crate::kind::FromField<SignatureField> for Vec<String> {
    fn read(sent: &serde_json::Value) -> Result<Self, crate::kind::Misfit> {
        crate::kind::sent::ids(sent)
    }

    fn absent() -> Option<Self> {
        Some(vec![])
    }
}
