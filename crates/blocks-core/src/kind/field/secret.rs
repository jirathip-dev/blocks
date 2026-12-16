use super::Word;
use crate::expr::Expr;
use crate::kind::{Affix, Check};

field! {
    /// A password input: an empty one is not sent and its value is never drawn back, but a `set` one with `reveal` draws its `value` masked, with reveal and copy buttons inside its trailing edge; `prefix` and `suffix` draw inline adornments inside the input frame.
    pub struct SecretField {
        placeholder: Option<String>,
        set: Option<bool>,
        value: Option<String>,
        reveal: Option<bool>,
        prefix: Option<Affix>,
        suffix: Option<Affix>,
    }
}

impl SecretField {
    pub(crate) fn unfit(&self) -> Option<String> {
        self.prefix
            .as_ref()
            .and_then(Affix::unfit)
            .or_else(|| self.suffix.as_ref().and_then(Affix::unfit))
    }

    /// Its role in the drawn tree.
    pub const ROLE: &str = "textbox";

    /// The words it draws itself.
    pub const WORDS: &[Word] = &[
        ("set", "set ✓ · type to replace", "ตั้งไว้แล้ว ✓ · พิมพ์เพื่อแทนที่"),
        ("unset", "not set", "ยังไม่ได้ตั้ง"),
    ];

    #[cfg(feature = "schema")]
    pub(crate) fn sample() -> Self {
        SecretField::new("key")
            .label("API key")
            .set(true)
            .value("sk-test-4f9a2c")
            .reveal(true)
    }
}

#[cfg(feature = "input")]
impl crate::kind::Sends for SecretField {}

reads!(SecretField: text => [String]);
