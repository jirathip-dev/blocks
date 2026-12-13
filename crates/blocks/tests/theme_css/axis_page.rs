use crate::theme::fixture;
use blocks::theme::{css, default, Backdrop};

#[test]
fn a_dots_page_restores_the_dot_grid_after_the_tiles_and_a_plain_page_keeps_it_transparent() {
    let plain = css(default(), &fixture("plain-page.json"));
    assert!(plain.contains("--dot:transparent;"), "{plain}");
    assert!(!plain.contains("--dot:var(--edge)"), "{plain}");
    let dots = css(default(), &fixture("ledger.json"));
    let tiles = dots.find("--dot:transparent;").unwrap();
    assert!(dots.rfind(":root{--dot:var(--edge)}").unwrap() > tiles, "{dots}");
    assert!(dots.contains("html{background:conic-gradient("), "{dots}");
    assert_eq!(Backdrop::default(), Backdrop::Dots);
}
