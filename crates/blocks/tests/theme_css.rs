use std::path::{Path, PathBuf};

use blocks::theme::{
    css, default, Backdrop, Corners, Current, Easing, Figures, Finish, Frames, LabelCase, LabelRole, Mode, PerMode,
    Scheme, Sizes, Style, TypeDesign, AXES, DEFAULT_STYLE,
};

fn root() -> PathBuf {
    Path::new(env!("CARGO_MANIFEST_DIR")).join("../..")
}

fn style(path: &str) -> Result<Style, String> {
    serde_json::from_str(&std::fs::read_to_string(root().join(path)).unwrap()).map_err(|e| e.to_string())
}

fn style_of(head: &str) -> Style {
    let rest = r#""surface": "glass", "fills": "tint", "marks": "symbols", "sections": "title", "labels": {}"#;
    serde_json::from_str(&format!("{{{head}, {rest}}}")).unwrap()
}

#[test]
fn css_sets_every_token_for_both_modes() {
    let mut style = style("fixtures/styles/still.json").unwrap();
    let pair: &PerMode<Scheme> = default();
    let out = css(pair, &style);
    let (light, dark) = out.split_once("@media (prefers-color-scheme: dark)").unwrap();
    assert!(light.contains("--space:1.25;--motion:0;"), "{light}");
    style = style_of(r#""format": 1, "type": "mono", "radius": 0"#);
    assert!(css(pair, &style).contains("--space:1;--motion:1;"));
    for (k, v) in pair.light.tokens.all() {
        assert!(light.contains(&format!("{k}:{};", v.as_str())), "{k}");
    }
    for (k, v) in pair.dark.tokens.all() {
        assert!(dark.contains(&format!("{k}:{};", v.as_str())), "{k}");
    }
    assert!(light.contains("--radius:6px;"), "{light}");
    let base = css(pair, &style);
    for (k, v) in DEFAULT_STYLE {
        assert!(base.contains(&format!("{k}:{v};")), "{k}");
    }
}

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
fn tabular_figures_set_number_and_money_cells_tiles_and_chart_labels_and_the_default_sets_none() {
    let ledger = css(default(), &style("fixtures/styles/ledger.json").unwrap());
    assert!(ledger.contains(".b-stat,.b-table,.b-lines,.b-chart{font-variant-numeric:tabular-nums}"));
    let plain = css(default(), &style("fixtures/styles/still.json").unwrap());
    assert!(!plain.contains("tabular-nums"), "{plain}");
    assert_eq!(Figures::default(), Figures::Default);
}

#[test]
fn the_clean_settings_are_off_by_default_and_a_style_without_them_writes_none_of_their_rules() {
    let plain = style_of(r#""format": 2, "type": "default", "radius": 1"#);
    assert_eq!(
        (plain.page, plain.current, plain.frames, plain.corners, plain.sizes),
        (Backdrop::Dots, Current::Bar, Frames::Line, Corners::One, Sizes::Fit)
    );
    let out = css(default(), &plain);
    let added = AXES
        .iter()
        .filter(|a| ["page", "current", "frames", "corners", "sizes", "type"].contains(&a.name))
        .flat_map(|a| a.values.iter().filter(|(v, _)| a.name != "type" || *v == "inter"))
        .filter(|(v, _)| !["dots", "bar", "line", "one", "fit"].contains(v));
    for (value, rows) in added {
        assert!(!rows.is_empty(), "{value}");
        for rule in rows.iter().map(|r| r.css()) {
            assert!(!out.contains(&rule), "{value}: {rule}");
        }
    }
    let inter = css(default(), &style_of(r#""format": 2, "type": "inter", "radius": 1"#));
    assert!(inter.contains(":root{font-family:Inter,-apple-system,"), "{inter}");
}

#[test]
fn a_plain_page_makes_the_dot_grid_transparent_after_the_tiles_and_the_default_page_keeps_it() {
    let plain = css(default(), &style("fixtures/styles/plain-page.json").unwrap());
    let tiles = plain.find("--dot:var(--edge);").unwrap();
    assert!(plain.rfind(":root{--dot:transparent}").unwrap() > tiles, "{plain}");
    let dots = css(default(), &style("fixtures/styles/ledger.json").unwrap());
    assert!(!dots.contains("--dot:transparent"), "{dots}");
    assert_eq!(Backdrop::default(), Backdrop::Dots);
}

#[test]
fn css_writes_each_fixtures_css_file_for_the_default_pair_and_each_scheme_in_its_mode() {
    let mut want = vec![(
        "default".to_owned(),
        css(default(), &style_of(r#""format": 1, "type": "mono", "radius": 0"#)),
    )];
    for name in ["filled", "ledger", "modern", "plain-page", "still", "terminal"] {
        let s = style(&format!("fixtures/styles/{name}.json")).unwrap();
        want.push((format!("default-{name}"), css(default(), &s)));
    }
    want.push((
        "default-serif".to_owned(),
        css(default(), &style_of(r#""format": 1, "type": "serif", "radius": 0"#)),
    ));
    let mut schemes: Vec<PathBuf> = std::fs::read_dir(root().join("fixtures/schemes"))
        .unwrap()
        .map(|e| e.unwrap().path())
        .filter(|p| p.extension().is_some_and(|x| x == "json"))
        .collect();
    schemes.sort();
    for p in schemes {
        let Ok(s) = serde_json::from_str::<Scheme>(&std::fs::read_to_string(&p).unwrap()) else {
            continue;
        };
        let mut pair = default().clone();
        match s.mode {
            Mode::Dark => pair.dark = s,
            Mode::Light => pair.light = s,
        }
        let name = p.file_stem().unwrap().to_string_lossy().into_owned();
        want.push((
            name,
            css(&pair, &style_of(r#""format": 1, "type": "mono", "radius": 0"#)),
        ));
    }
    let dir = root().join("fixtures/css");
    if std::env::var_os("BLOCKS_GEN").is_some() {
        std::fs::create_dir_all(&dir).unwrap();
        for (name, text) in &want {
            std::fs::write(dir.join(format!("{name}.css")), format!("{text}\n")).unwrap();
        }
    }
    let mut files: Vec<String> = std::fs::read_dir(&dir)
        .unwrap()
        .map(|e| e.unwrap().file_name().to_string_lossy().into_owned())
        .collect();
    files.sort();
    let mut names: Vec<String> = want.iter().map(|(n, _)| format!("{n}.css")).collect();
    names.sort();
    assert_eq!(files, names);
    for (name, text) in want {
        assert_eq!(
            std::fs::read_to_string(dir.join(format!("{name}.css"))).unwrap(),
            format!("{text}\n"),
            "{name}"
        );
    }
}

fn with(axis: &str, value: serde_json::Value) -> Style {
    let mut v = serde_json::to_value(style_of(r#""format": 1, "type": "mono", "radius": 0"#)).unwrap();
    v[axis] = value;
    serde_json::from_value(v).unwrap()
}

fn walk<T: Copy>(all: &[T], style: impl Fn(T) -> Style, rule: impl Fn(T) -> String) {
    let base = css(default(), &style(all[0]));
    for v in all {
        let got = css(default(), &style(*v));
        let want = rule(*v);
        assert!(got.contains(&want), "{want}: {got}");
        assert_eq!(
            got.replacen(&want, "", 1),
            base.replacen(&rule(all[0]), "", 1),
            "{want}"
        );
    }
}

fn value<T: serde::Serialize>(axis: &'static str) -> impl Fn(T) -> Style {
    move |v| with(axis, serde_json::to_value(v).unwrap())
}

#[test]
fn every_value_of_every_style_enum_writes_its_own_rule_and_nothing_else() {
    for axis in AXES {
        walk(
            axis.values,
            |(v, _)| with(axis.name, v.into()),
            |(_, rows)| rows.iter().map(|r| r.css()).collect(),
        );
    }
    walk(Easing::ALL, value("easing"), |v| format!("--ease:{};", v.curve()));
    for role in LabelRole::ALL {
        let labelled = |case: LabelCase| {
            let label = serde_json::json!({ "prefix": "\"", "suffix": "]", "case": case });
            with(
                "labels",
                serde_json::json!({ (serde_json::to_value(role).unwrap().as_str().unwrap()): label }),
            )
        };
        walk(LabelCase::ALL, labelled, |case| {
            Finish::Label(*role).selector().map_or_else(String::new, |at| {
                format!(
                    "{at}{{text-transform:{}}}{at}::before{{content:\"\\\"\"}}{at}::after{{content:\"]\"}}",
                    case.css()
                )
            })
        });
        let plain = css(default(), &with("labels", serde_json::json!({})));
        assert_eq!(
            css(default(), &labelled(LabelCase::AsIs)) == plain,
            Finish::Label(*role).selector().is_none(),
            "{role:?}"
        );
    }
}
