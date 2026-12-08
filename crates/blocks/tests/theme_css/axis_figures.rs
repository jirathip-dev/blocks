use crate::theme::fixture;
use blocks::theme::{css, default, Figures};

#[test]
fn tabular_figures_set_number_and_money_cells_tiles_and_chart_labels_and_the_default_sets_none() {
    let ledger = css(default(), &fixture("ledger.json"));
    assert!(ledger.contains(".b-stat,.b-table,.b-lines,.b-chart{font-variant-numeric:tabular-nums}"));
    let plain = css(default(), &fixture("still.json"));
    assert!(!plain.contains("tabular-nums"), "{plain}");
    assert_eq!(Figures::default(), Figures::Default);
}
