use crate::theme::{walk, with};
use blocks::theme::{Easing, Style};

fn value<T: serde::Serialize>(axis: &'static str) -> impl Fn(T) -> Style {
    move |v| with(axis, serde_json::to_value(v).unwrap())
}

#[test]
fn every_easing_writes_its_own_curve_and_nothing_else() {
    walk(Easing::ALL, value("easing"), |v| format!("--ease:{};", v.curve()));
}
