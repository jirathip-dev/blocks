use crate::theme::{fixture, with};
use blocks::theme::{css, default, Figures};

#[test]
fn default_figures_reset_tabular_nums_and_tabular_figures_use_the_base_default() {
    let ledger = css(default(), &fixture("ledger.json"));
    assert!(!ledger.contains("font-variant-numeric:normal"), "{ledger}");
    let omitted = css(default(), &fixture("still.json"));
    assert!(!omitted.contains("font-variant-numeric:normal"), "{omitted}");
    let proportional = css(default(), &with("figures", "default".into()));
    assert!(
        proportional.contains(".b-stat,.b-table,.b-lines,.b-chart{font-variant-numeric:normal}"),
        "{proportional}"
    );
    assert_eq!(Figures::default(), Figures::Default);
}
