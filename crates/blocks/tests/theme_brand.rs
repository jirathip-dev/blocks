use std::path::{Path, PathBuf};

use blocks::theme::{resolve, Brand, Mode, Name, Pinned, ThemeError, ThemeVariant};

fn repo() -> PathBuf {
    Path::new(env!("CARGO_MANIFEST_DIR")).join("../../fixtures/theme-repo")
}

fn bytes(path: &str) -> Vec<u8> {
    std::fs::read(repo().join("themes").join(path)).unwrap()
}

fn name(n: &str) -> Name {
    Name::try_from(n.to_owned()).unwrap()
}

fn acme(variant: Option<&str>) -> Result<Pinned, ThemeError> {
    let brand = Brand::read(&bytes("acme/theme.json"))?;
    let v = variant
        .map(|v| ThemeVariant::read(&bytes(&format!("acme/variants/{v}.json"))))
        .transpose()?;
    resolve(brand, &name("acme"), v)
}

#[test]
fn the_goldens_are_what_css_and_json_write() {
    let dir = repo().join("gen");
    for (file, variant) in [("acme", None), ("acme.night", Some("night"))] {
        let pinned = acme(variant).unwrap();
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
