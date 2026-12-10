use crate::kind::Block;

listed! { 46: Keyrow(Keyrow) = "keyrow" }

kind! {
    /// Terminal keys over the on-screen keyboard: esc, tab, ctrl, the arrows, / | ~ and -; `ctrl` latches for the next key, and each tap sends `action` with `values.key`, the key's name, and `values.ctrl`.
    pub struct Keyrow {
        id: Option<String>,
        action: String,
    }
}

pub(super) fn sample() -> Vec<Block> {
    vec![Block::Keyrow(Box::new(Keyrow::new("key").id("keys")))]
}
