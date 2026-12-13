use std::path::{Path, PathBuf};

mod axis_easing;
mod axis_figures;
mod axis_labels;
mod axis_page;
mod axis_type;
pub(crate) mod theme;

use blocks::theme::{css, default, Mode, PerMode, Scheme, AXES, DEFAULT_STYLE};
use theme::{fixture, root, style_of, walk, with};

fn jsons(dir: &str) -> Vec<PathBuf> {
    let mut out: Vec<PathBuf> = std::fs::read_dir(root().join(dir))
        .unwrap()
        .map(|e| e.unwrap().path())
        .filter(|p| p.extension().is_some_and(|x| x == "json"))
        .collect();
    out.sort();
    out
}

fn stem(p: &Path) -> String {
    p.file_stem().unwrap().to_string_lossy().into_owned()
}

#[test]
fn css_sets_every_token_for_both_modes() {
    let mut style = fixture("still.json");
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
    assert!(css(pair, &style).contains("--radius:0px;"));
    let base = css(pair, &style_of(r#""format": 1, "type": "mono", "radius": 1"#));
    for (k, v) in DEFAULT_STYLE {
        assert!(base.contains(&format!("{k}:{v};")), "{k}");
    }
}

#[test]
fn a_style_at_each_options_default_writes_none_of_its_other_values_rules() {
    let plain = style_of(r#""format": 2, "type": "default", "radius": 1"#);
    let json = serde_json::to_value(&plain).unwrap();
    let out = css(default(), &plain);
    let mut walked = 0;
    for axis in AXES.iter().filter(|a| json[a.name] == a.values[0].0) {
        for (value, rows) in &axis.values[1..] {
            for rule in rows.iter().map(|r| r.css()) {
                assert!(!out.contains(&rule), "{}: {value}: {rule}", axis.name);
                walked += 1;
            }
        }
    }
    assert!(walked > 0);
}

#[test]
fn css_writes_each_fixtures_css_file_for_the_default_pair_and_each_scheme_in_its_mode() {
    let mut want = vec![(
        "default".to_owned(),
        css(default(), &style_of(r#""format": 1, "type": "mono", "radius": 0"#)),
    )];
    for p in jsons("fixtures/styles") {
        let s = serde_json::from_str(&std::fs::read_to_string(&p).unwrap()).unwrap();
        want.push((format!("default-{}", stem(&p)), css(default(), &s)));
    }
    want.push((
        "default-serif".to_owned(),
        css(default(), &style_of(r#""format": 1, "type": "serif", "radius": 0"#)),
    ));
    for p in jsons("fixtures/schemes") {
        let Ok(s) = serde_json::from_str::<Scheme>(&std::fs::read_to_string(&p).unwrap()) else {
            continue;
        };
        let mut pair = default().clone();
        match s.mode {
            Mode::Dark => pair.dark = s,
            Mode::Light => pair.light = s,
        }
        want.push((
            stem(&p),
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

#[test]
fn every_value_of_every_style_enum_writes_its_own_rule_and_nothing_else() {
    for axis in AXES {
        walk(
            axis.values,
            |(v, _)| with(axis.name, v.into()),
            |(_, rows)| rows.iter().map(|r| r.css()).collect(),
        );
    }
}
