use crate::theme::style_of;
use blocks::theme::{css, default, Style, TypeDesign};

#[test]
fn a_serif_style_sets_labels_in_a_serif_system_stack_and_the_others_set_no_font() {
    let serif = style_of(r#""format": 2, "type": "serif", "radius": 0"#);
    assert_eq!(serde_json::to_value(serif.type_).unwrap(), "serif");
    assert!(css(default(), &serif).contains(":root{font-family:ui-serif,Georgia,Cambria,serif}"));
    for t in ["default", "mono"] {
        let out = css(
            default(),
            &style_of(&format!(r#""format": 1, "type": "{t}", "radius": 0"#)),
        );
        assert!(!out.contains("serif,"), "{t}");
    }
    assert_eq!(TypeDesign::default(), TypeDesign::Default);
    assert!(serde_json::from_str::<Style>(r#"{"format": 1, "type": "sans"}"#)
        .unwrap_err()
        .to_string()
        .contains("expected one of `default`, `mono`, `serif`, `inter`"));
}

#[test]
fn a_mono_style_sets_a_monospace_stack() {
    let mono = style_of(r#""format": 1, "type": "mono", "radius": 0"#);
    assert!(
        css(default(), &mono)
            .contains(":root{font-family:var(--font-code,ui-monospace,SFMono-Regular,Menlo,monospace)}"),
        "{}",
        css(default(), &mono)
    );
}

#[test]
fn an_inter_style_sets_inter_first_in_its_stack() {
    let inter = css(default(), &style_of(r#""format": 2, "type": "inter", "radius": 1"#));
    assert!(inter.contains(":root{font-family:Inter,-apple-system,"), "{inter}");
}
