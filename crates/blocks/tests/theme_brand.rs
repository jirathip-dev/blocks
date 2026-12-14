use std::path::{Path, PathBuf};

use blocks::theme::{
    resolve, Backdrop, Brand, Buttons, Corners, Current, Easing, Figures, Frames, LabelCase, LabelRole, Mode, Name,
    Pinned, Scale, Sections, Sizes, Style, Surface, ThemeError, ThemeVariant,
};

fn repo() -> PathBuf {
    Path::new(env!("CARGO_MANIFEST_DIR")).join("../../fixtures/theme-repo")
}

fn bytes(path: &str) -> Vec<u8> {
    let root = Path::new(env!("CARGO_MANIFEST_DIR")).join("../../themes").join(path);
    std::fs::read(if root.exists() {
        root
    } else {
        repo().join("themes").join(path)
    })
    .unwrap()
}

fn name(n: &str) -> Name {
    Name::try_from(n.to_owned()).unwrap()
}

fn theme(brand: &str, variant: Option<&str>) -> Result<Pinned, ThemeError> {
    let b = Brand::read(&bytes(&format!("{brand}/theme.json")))?;
    let v = variant
        .map(|v| ThemeVariant::read(&bytes(&format!("{brand}/variants/{v}.json"))))
        .transpose()?;
    resolve(b, &name(brand), v)
}

fn acme(variant: Option<&str>) -> Result<Pinned, ThemeError> {
    theme("acme", variant)
}

#[test]
fn the_goldens_are_what_css_and_json_write() {
    let dir = repo().join("gen");
    for (file, brand, variant) in [
        ("acme", "acme", None),
        ("acme.night", "acme", Some("night")),
        ("acme.app", "acme", Some("app")),
        ("clean.neutral", "clean", Some("neutral")),
        ("clean.neutral-pill", "clean", Some("neutral-pill")),
        ("terminal", "terminal", None),
    ] {
        let pinned = theme(brand, variant).unwrap();
        let (css, json) = (pinned.css(), pinned.json());
        if std::env::var_os("BLOCKS_GEN").is_some() {
            std::fs::create_dir_all(&dir).unwrap();
            std::fs::write(dir.join(format!("{file}.css")), &css).unwrap();
            std::fs::write(dir.join(format!("{file}.json")), &json).unwrap();
        }
        assert_eq!(std::fs::read_to_string(dir.join(format!("{file}.css"))).unwrap(), css);
        assert_eq!(std::fs::read_to_string(dir.join(format!("{file}.json"))).unwrap(), json);
        assert_eq!(Pinned::read(&json).unwrap(), pinned);
    }
}

#[test]
fn a_variant_overrides_only_what_it_sets_and_the_rest_is_its_brands() {
    let (brand, night) = (acme(None).unwrap(), acme(Some("night")).unwrap());
    let (b, n) = (brand.schemes(), night.schemes());
    assert_eq!(n.dark.tokens.l.as_str(), "#9ad1ff");
    assert_eq!(n.dark.tokens.fk_l.as_str(), "#9ad1ff");
    assert_ne!(b.dark.tokens.l, n.dark.tokens.l);
    assert_eq!(n.light.tokens, b.light.tokens);
    assert_eq!(n.dark.tokens.bg, b.dark.tokens.bg);
    assert_eq!(n.light.label, "Acme night light");
    assert_eq!(b.dark.label, "Acme dark");
    assert_eq!(f64::from(night.style().radius), 0.5);
    assert_eq!(night.style().space, brand.style().space);
    assert!(night.css().contains("--radius: 6px;"));
    assert!(night.css().contains("--font: \"Inter\", system-ui"));
    assert!(night.css().contains("--font-code: \"Fira Code\", ui-monospace"));
}

#[test]
fn a_variant_sets_the_style_axes_and_label_cases_and_tokens_css_draws_them() {
    let (brand, app) = (acme(None).unwrap(), acme(Some("app")).unwrap());
    let s = app.style();
    assert_eq!(
        (s.buttons, s.page, s.figures, s.corners, s.sizes),
        (
            Buttons::Filled,
            Backdrop::Plain,
            Figures::Tabular,
            Corners::Nested,
            Sizes::Readable
        )
    );
    assert_eq!(
        (brand.style().figures, brand.style().corners, brand.style().sizes),
        (Figures::Tabular, Corners::Nested, Sizes::Readable)
    );
    for role in [LabelRole::Button, LabelRole::Title] {
        assert_eq!(s.labels[&role].case, LabelCase::AsIs);
    }
    assert_eq!(app.schemes(), &{
        let mut b = brand.schemes().clone();
        b.light.label = "Acme app light".into();
        b.dark.label = "Acme app dark".into();
        b
    });
    let css = app.css();
    for rule in [
        ".as-button-label{text-transform:none}",
        ".as-title-label{text-transform:none}",
    ] {
        assert!(css.contains(rule), "{rule} in {css}");
        assert!(!brand.css().contains(rule), "{rule}");
    }
    for rule in [
        "--dot:var(--edge)",
        "background:none;color:var(--l);padding:0 1ch;font-weight:inherit",
    ] {
        assert!(brand.css().contains(rule), "{rule} in {}", brand.css());
        assert!(!css.contains(rule), "{rule} in {css}");
    }
    assert!(!css.contains("font-family:system-ui"), "{css}");
}

fn acme_with_style_over() -> Brand {
    let mut b: serde_json::Value = serde_json::from_slice(&bytes("acme/theme.json")).unwrap();
    b["style"] = serde_json::json!({
        "current": "fill",
        "frames": "fill",
        "corners": "one",
        "sizes": "fit",
        "figures": "default",
        "motion": 0.5,
        "easing": "calm",
        "buttons": "filled",
        "page": "plain"
    });
    Brand::read(b.to_string().as_bytes()).unwrap()
}

#[test]
fn style_over_exposes_all_twelve_axes_plus_motion_and_easing_with_opt_out() {
    let pinned = resolve(acme_with_style_over(), &name("acme"), None).unwrap();
    let s = pinned.style();
    assert_eq!(
        (s.current, s.frames, s.corners, s.sizes, s.figures, s.easing),
        (
            Current::Fill,
            Frames::Fill,
            Corners::One,
            Sizes::Fit,
            Figures::Default,
            Easing::Calm
        )
    );
    assert_eq!(s.motion, Scale::try_from(0.5).unwrap());
    let css = pinned.css();
    assert!(css.contains("--motion: 0.5;"), "{css}");
    assert!(css.contains(&format!("--ease: {};", Easing::Calm.curve())), "{css}");
    assert!(
        css.contains(":root{--r-row:var(--radius);--r-pill:var(--radius)}"),
        "{css}"
    );
    assert!(css.contains("font-variant-numeric:normal"), "{css}");
    assert!(css.contains("--fs:13px;--fs-meta:11px;"), "{css}");
}

#[test]
fn variant_style_over_overrides_brand_axes_and_motion() {
    let brand = acme_with_style_over();
    let pinned_brand = resolve(brand.clone(), &name("acme"), None).unwrap();
    let variant = ThemeVariant::read(
        br#"{"format": 1, "brand": "acme", "style": {"current": "bar", "frames": "line", "corners": "nested", "sizes": "readable", "figures": "tabular", "motion": 0, "easing": "bouncy"}}"#,
    )
    .unwrap();
    let pinned_var = resolve(brand, &name("acme"), Some(variant)).unwrap();
    let vs = pinned_var.style();
    assert_eq!(
        (vs.current, vs.frames, vs.corners, vs.sizes, vs.figures, vs.easing),
        (
            Current::Bar,
            Frames::Line,
            Corners::Nested,
            Sizes::Readable,
            Figures::Tabular,
            Easing::Bouncy
        )
    );
    assert_eq!(vs.motion, Scale::try_from(0.0).unwrap());
    assert_eq!(pinned_var.schemes().light.tokens, pinned_brand.schemes().light.tokens);
    let vcss = pinned_var.css();
    assert!(vcss.contains("--motion: 0;"), "{vcss}");
    assert!(vcss.contains(&format!("--ease: {};", Easing::Bouncy.curve())), "{vcss}");
    assert!(!vcss.contains("font-variant-numeric:normal"), "{vcss}");
    assert!(!vcss.contains("--r-row:var(--radius)"), "{vcss}");
    assert!(!vcss.contains("--fs:13px;"), "{vcss}");
}

#[test]
fn a_neutral_accent_draws_the_accent_in_each_modes_text_colour_over_its_brands_style() {
    let (clean, neutral) = (theme("clean", None).unwrap(), theme("clean", Some("neutral")).unwrap());
    for (s, c) in [
        (&neutral.schemes().light, &clean.schemes().light),
        (&neutral.schemes().dark, &clean.schemes().dark),
    ] {
        assert_eq!((&s.tokens.l, &s.tokens.fk_l), (&s.tokens.fg, &s.tokens.fg));
        assert_ne!(c.tokens.l, c.tokens.fg);
        assert_eq!(s.tokens.link, c.tokens.link);
    }
    assert_eq!(neutral.style(), clean.style());
    assert_eq!(
        (
            clean.style().surface,
            clean.style().current,
            clean.style().frames,
            clean.style().sections,
            clean.style().buttons,
            clean.style().page,
            clean.style().figures,
            clean.style().corners,
            clean.style().sizes,
        ),
        (
            Surface::Glass,
            Current::Fill,
            Frames::Fill,
            Sections::Quiet,
            Buttons::Filled,
            Backdrop::Plain,
            Figures::Tabular,
            Corners::Nested,
            Sizes::Readable,
        )
    );
    assert_eq!(clean.style().labels[&LabelRole::Screen].case, LabelCase::AsIs);
    assert_eq!(clean.style().labels[&LabelRole::Chip].case, LabelCase::AsIs);
    assert!(clean.css().contains(".as-screen-label{text-transform:none}"));
    assert!(clean.css().contains(".as-chip-label{text-transform:none}"));
}

#[test]
fn clean_neutral_pill_is_clean_neutral_with_pill_buttons_on_glass() {
    let (neutral, pill) = (
        theme("clean", Some("neutral")).unwrap(),
        theme("clean", Some("neutral-pill")).unwrap(),
    );
    assert_eq!(pill.schemes().light.tokens, neutral.schemes().light.tokens);
    assert_eq!(pill.schemes().dark.tokens, neutral.schemes().dark.tokens);
    assert_eq!(
        (pill.style().buttons, pill.style().surface),
        (Buttons::Pill, Surface::Glass)
    );
    assert_eq!(
        Style {
            buttons: Buttons::Filled,
            ..pill.style().clone()
        },
        *neutral.style()
    );
    let css = pill.css();
    assert!(css.contains("button,a.btn{border-radius:999px}"), "{css}");
    assert!(
        !neutral.css().contains("button,a.btn{border-radius:999px}"),
        "{}",
        neutral.css()
    );
}

#[test]
fn a_solid_fill_holds_the_theme_to_the_solid_gate() {
    let solid = r#"{"format": 1, "brand": "acme", "style": {"fills": "solid"}}"#;
    let v = ThemeVariant::read(solid.as_bytes()).unwrap();
    let brand = Brand::read(&bytes("acme/theme.json")).unwrap();
    let e = resolve(brand, &name("acme"), Some(v)).unwrap_err();
    let ThemeError::Gate(misses) = &e else { panic!("{e}") };
    assert!(misses.iter().all(|(_, m)| m.what.starts_with("--bg on ")), "{e}");
    let json = acme(None)
        .unwrap()
        .json()
        .replace("\"fills\": \"tint\"", "\"fills\": \"solid\"");
    assert!(matches!(Pinned::read(&json), Err(ThemeError::Gate(_))));
}

#[test]
fn a_key_outside_the_format_is_refused_by_name() {
    let e = Brand::read(&bytes("shadow/theme.json")).unwrap_err().to_string();
    assert!(e.contains("unknown field `shadow`"), "{e}");
    let e = ThemeVariant::read(&bytes("acme/variants/token.json"))
        .unwrap_err()
        .to_string();
    assert!(e.contains("unknown field `--zz`"), "{e}");
    let e = Brand::read(&bytes("newer/theme.json")).unwrap_err().to_string();
    assert!(e.contains("format 2: this reader takes 1"), "{e}");
    for key in [r#""motion": 1"#, r#""fills": "solid""#, r#""labels": {}"#] {
        let text = String::from_utf8(bytes("acme/variants/night.json")).unwrap();
        let bad = text.replacen('{', &format!("{{{key},"), 1);
        let e = ThemeVariant::read(bad.as_bytes()).unwrap_err().to_string();
        let k = key.split('"').nth(1).unwrap();
        assert!(e.contains(&format!("unknown field `{k}`")), "{e}");
    }
    let e = ThemeVariant::read(br#"{"format": 1, "brand": "acme", "style": {"shadow": 1}}"#)
        .unwrap_err()
        .to_string();
    assert!(e.contains("unknown field `shadow`"), "{e}");
}

#[test]
fn a_variant_of_another_brand_or_that_sets_nothing_is_refused() {
    assert_eq!(
        acme(Some("other")).unwrap_err(),
        ThemeError::Brand {
            names: "zeta".into(),
            under: "acme".into()
        }
    );
    assert_eq!(
        acme(Some("other")).unwrap_err().to_string(),
        "names brand \"zeta\", it sits under acme"
    );
    assert_eq!(acme(Some("empty")).unwrap_err(), ThemeError::Empty);
}

#[test]
fn a_theme_that_fails_the_gate_cannot_be_made_or_read_back() {
    let e = acme(Some("dim")).unwrap_err();
    let ThemeError::Gate(misses) = &e else { panic!("{e}") };
    assert!(misses.iter().all(|(m, _)| *m == Mode::Dark));
    assert!(
        e.to_string().starts_with("fails the gate: dark: --fg on --bg is "),
        "{e}"
    );
    let json = acme(None).unwrap().json().replace("#ececec", "#2a2a2a");
    assert!(matches!(Pinned::read(&json), Err(ThemeError::Gate(_))));
}

#[test]
fn names_follow_the_scheme_name_rule() {
    for ok in ["acme", "a-1", "x"] {
        assert!(Name::try_from(ok.to_owned()).is_ok(), "{ok}");
    }
    for bad in ["default", "Acme", "-a", "", &"a".repeat(33)] {
        assert!(Name::try_from(bad.to_owned()).is_err(), "{bad}");
    }
}

#[test]
fn a_brand_and_variant_declare_named_extra_tones_that_css_json_and_site_draw() {
    let mut base: serde_json::Value = serde_json::from_slice(&bytes("acme/theme.json")).unwrap();
    base["tones"] = serde_json::json!({
        "orange": { "light": "#c2410c", "dark": "#fb923c" }
    });
    let brand = Brand::read(serde_json::to_vec(&base).unwrap().as_slice()).unwrap();
    let pinned = resolve(brand.clone(), &name("acme"), None).unwrap();
    assert_eq!(pinned.tones(), vec!["orange".to_owned()]);
    assert_eq!(pinned.schemes().light.tones["orange"].as_str(), "#c2410c");
    assert_eq!(pinned.schemes().dark.tones["orange"].as_str(), "#fb923c");
    let css = pinned.css();
    assert!(css.contains("--tone-orange: #c2410c;"), "{css}");
    assert!(css.contains("--tone-orange: #fb923c;"), "{css}");
    let json = pinned.json();
    assert_eq!(Pinned::read(&json).unwrap(), pinned);

    let variant_json = br##"{
        "format": 1,
        "brand": "acme",
        "tones": {
            "orange": { "dark": "#fdba74" },
            "plum": { "light": "#7e22ce", "dark": "#d8b4fe" }
        }
    }"##;
    let v = ThemeVariant::read(variant_json).unwrap();
    let varied = resolve(brand, &name("acme"), Some(v)).unwrap();
    assert_eq!(varied.tones(), vec!["orange".to_owned(), "plum".to_owned()]);
    assert_eq!(varied.schemes().light.tones["orange"].as_str(), "#c2410c");
    assert_eq!(varied.schemes().dark.tones["orange"].as_str(), "#fdba74");
    assert_eq!(varied.schemes().light.tones["plum"].as_str(), "#7e22ce");
    assert_eq!(varied.schemes().dark.tones["plum"].as_str(), "#d8b4fe");
    assert_eq!(Pinned::read(&varied.json()).unwrap(), varied);

    let screen = serde_json::json!({
        "type": "screen",
        "id": "quotes",
        "title": "Quotes",
        "blocks": [
            { "type": "row", "id": "r1", "title": "Q-1", "badge": { "text": "Budgetary", "tone": "orange" } },
            { "type": "stat", "id": "s1", "items": [{ "label": "Budgetary", "value": 4, "tone": "orange" }] },
            { "type": "chart", "id": "c1", "chart": "bar", "title": "Pipeline", "x": ["Jan"], "series": [{ "name": "Budgetary", "values": [12], "tone": "orange" }] },
            { "type": "media", "id": "m1", "src": "/photo.png", "alt": "Site", "width": 200, "height": 100, "marks": [{ "id": "k1", "kind": "pin", "at": [0.5, 0.5], "tone": "orange" }] },
            { "type": "table", "id": "tb1", "columns": [{ "id": "v", "label": "Value", "kind": "text" }], "rows": [{ "id": "r1", "cells": { "v": { "value": "100", "badge": { "text": "AUTO", "tone": "orange" } } } }] }
        ]
    });
    let html = blocks::site::fragment(&blocks::Built::new(screen), "/act");
    assert!(html.contains("--tc:var(--tone-orange)"), "{html}");
    assert!(
        html.contains("<span class=\"tag orange tbdg\" style=\"--tc:var(--tone-orange)\">AUTO</span>"),
        "{html}"
    );
    assert!(html.contains("--st-c:var(--tone-orange)"), "{html}");
    assert!(html.contains("--k:var(--tone-orange,var(--l))"), "{html}");
    assert!(html.contains("--mk:var(--tone-orange,var(--r))"), "{html}");
}

#[test]
fn extra_tone_names_shapes_contrast_and_mode_parity_are_gated() {
    let base: serde_json::Value = serde_json::from_slice(&bytes("acme/theme.json")).unwrap();
    for bad_name in [
        "ok", "warn", "bad", "info", "accent", "mute", "ink", "merged", "Orange", "-a", "",
    ] {
        let mut t = base.clone();
        t["tones"] = serde_json::json!({ bad_name: { "light": "#c2410c", "dark": "#fb923c" } });
        assert!(Brand::read(&serde_json::to_vec(&t).unwrap()).is_err(), "{bad_name}");
    }
    let mut dim = base.clone();
    dim["tones"] = serde_json::json!({ "pale": { "light": "#fefefe", "dark": "#181818" } });
    let b = Brand::read(&serde_json::to_vec(&dim).unwrap()).unwrap();
    let e = resolve(b, &name("acme"), None).unwrap_err();
    assert!(
        matches!(e, ThemeError::Gate(_)) && e.to_string().contains("--tone-pale"),
        "{e}"
    );

    let half_variant = br##"{"format": 1, "brand": "acme", "tones": {"plum": {"light": "#7e22ce"}}}"##;
    let b = Brand::read(&bytes("acme/theme.json")).unwrap();
    let v = ThemeVariant::read(half_variant).unwrap();
    assert!(resolve(b, &name("acme"), Some(v)).is_err());

    let empty_tone = br#"{"format": 1, "brand": "acme", "tones": {"orange": {}}}"#;
    assert!(ThemeVariant::read(empty_tone).is_err());

    let mut base_ok = base;
    base_ok["tones"] = serde_json::json!({ "orange": { "light": "#c2410c", "dark": "#fb923c" } });
    let pinned = resolve(
        Brand::read(&serde_json::to_vec(&base_ok).unwrap()).unwrap(),
        &name("acme"),
        None,
    )
    .unwrap();
    let mut raw: serde_json::Value = serde_json::from_str(&pinned.json()).unwrap();
    raw["schemes"]["dark"]["tones"]
        .as_object_mut()
        .unwrap()
        .remove("orange");
    assert!(Pinned::read(&raw.to_string()).is_err());
}
