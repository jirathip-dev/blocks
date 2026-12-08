use crate::theme::fixture;
use blocks::theme::{css, default, Backdrop};

#[test]
fn a_plain_page_makes_the_dot_grid_transparent_after_the_tiles_and_the_default_page_keeps_it() {
    let plain = css(default(), &fixture("plain-page.json"));
    let tiles = plain.find("--dot:var(--edge);").unwrap();
    assert!(plain.rfind(":root{--dot:transparent}").unwrap() > tiles, "{plain}");
    let dots = css(default(), &fixture("ledger.json"));
    assert!(!dots.contains("--dot:transparent"), "{dots}");
    assert_eq!(Backdrop::default(), Backdrop::Dots);
}
