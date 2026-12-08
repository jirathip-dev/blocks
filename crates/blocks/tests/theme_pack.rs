use std::path::{Path, PathBuf};

use blocks::theme::{check_pack, default, gate, Fills, Scheme, Theme};

fn root() -> PathBuf {
    Path::new(env!("CARGO_MANIFEST_DIR")).join("../..")
}

fn pack() -> Vec<(&'static str, Vec<u8>)> {
    ["theme.json", "sprites.svg", "scene.svg", "icon.png"]
        .map(|f| (f, std::fs::read(root().join("fixtures/packs/plain").join(f)).unwrap()))
        .to_vec()
}

fn given() -> [(&'static str, Scheme); 2] {
    [
        ("default-dark", default().dark.clone()),
        ("default-light", default().light.clone()),
    ]
}

fn borrowed<'a>(files: &'a [(&'static str, Vec<u8>)]) -> Vec<(&'static str, &'a [u8])> {
    files.iter().map(|(n, b)| (*n, b.as_slice())).collect()
}

#[test]
fn the_fixture_pack_passes_check_pack_on_the_schemes_given_and_only_those() {
    let files = pack();
    let files = borrowed(&files);
    assert_eq!(check_pack(&files, &given()), Vec::<String>::new());
    let t: Theme = serde_json::from_slice(files[0].1).unwrap();
    assert_eq!(
        (t.scheme.dark.as_str(), t.scheme.light.as_str()),
        ("default-dark", "default-light")
    );
    assert_eq!(
        check_pack(&files, &[]),
        [
            "scheme.dark: \"default-dark\" is none of the schemes given",
            "scheme.light: \"default-light\" is none of the schemes given",
        ]
    );
}

#[test]
fn check_pack_refuses_a_broken_pack_with_each_reason() {
    let plain = pack();
    let mut v: serde_json::Value = serde_json::from_slice(&plain[0].1).unwrap();
    let light = v["scheme"]["light"].clone();
    v["scheme"]["dark"] = light.clone();
    v["scheme"]["light"] = "solarized".into();
    let words = v["words"].as_object_mut().unwrap();
    let idle = words.remove("idle").unwrap();
    words.insert("napping".into(), idle);
    words.insert("fail".into(), "".into());
    let theme = v.to_string();
    let not_dark = format!("scheme.dark: {light} is not a dark scheme");
    let big = vec![b'<'; 300 * 1024];
    let files: Vec<(&str, &[u8])> = vec![
        ("theme.json", theme.as_bytes()),
        ("sprites.svg", b"not svg"),
        ("scene.svg", &big),
    ];
    let misses = check_pack(&files, &given());
    for why in [
        "lacks icon.png",
        "sprites.svg: not an SVG",
        "scene.svg: 307200 bytes, over 262144",
        "words: lacks \"idle\"",
        "words: \"napping\" is no word a renderer shows",
        "words.fail: \"\" is empty or over 24 characters",
        &not_dark,
        "scheme.light: \"solarized\" is none of the schemes given",
    ] {
        assert!(misses.iter().any(|m| m == why), "{why}: {misses:?}");
    }
    assert_eq!(misses.len(), 8, "{misses:?}");
    let icon: Vec<(&str, &[u8])> = borrowed(&plain)
        .into_iter()
        .map(|(n, b)| if n == "icon.png" { (n, &b[..20]) } else { (n, b) })
        .collect();
    assert_eq!(check_pack(&icon, &given()), ["icon.png: not a 192×192 PNG"]);
    let broken: Vec<(&str, &[u8])> = vec![("theme.json", b"{")];
    assert!(check_pack(&broken, &given())
        .iter()
        .any(|m| m.starts_with("theme.json: EOF")));
}

fn examples() -> PathBuf {
    root().join("examples")
}

fn entries(dir: &Path) -> Vec<(String, PathBuf)> {
    let mut all: Vec<(String, PathBuf)> = std::fs::read_dir(dir)
        .unwrap()
        .map(|e| {
            let e = e.unwrap();
            (e.file_name().into_string().unwrap(), e.path())
        })
        .collect();
    all.sort();
    all
}

fn schemes() -> Vec<(String, Scheme)> {
    entries(&examples().join("schemes"))
        .into_iter()
        .map(|(name, path)| {
            let stem = name
                .strip_suffix(".json")
                .unwrap_or_else(|| panic!("{name} is not a .json scheme"));
            let text = std::fs::read_to_string(&path).unwrap();
            let s = serde_json::from_str(&text).unwrap_or_else(|e| panic!("{name}: {e}"));
            (stem.to_owned(), s)
        })
        .collect()
}

#[test]
fn every_example_scheme_parses_and_passes_the_gate() {
    let all = schemes();
    assert_eq!(all.len(), 26);
    let misses: Vec<String> = all
        .iter()
        .flat_map(|(name, s)| {
            gate(s, Fills::Tint)
                .into_iter()
                .map(move |m| format!("{name}: {}: {:.2} < {}", m.what, m.got, m.min))
        })
        .collect();
    assert!(misses.is_empty(), "gate misses:\n{}", misses.join("\n"));
}

#[test]
fn every_example_pack_passes_check_pack_on_the_example_schemes() {
    let given = schemes();
    let given: Vec<(&str, Scheme)> = given.iter().map(|(n, s)| (n.as_str(), s.clone())).collect();
    let packs = entries(&examples().join("packs"));
    let names: Vec<&str> = packs.iter().map(|(n, _)| n.as_str()).collect();
    assert_eq!(names, ["bush", "farm", "garden", "kitchen"]);
    for (name, dir) in &packs {
        let files: Vec<(String, Vec<u8>)> = entries(dir)
            .into_iter()
            .map(|(n, p)| (n, std::fs::read(p).unwrap()))
            .collect();
        let files: Vec<(&str, &[u8])> = files.iter().map(|(n, b)| (n.as_str(), b.as_slice())).collect();
        assert_eq!(check_pack(&files, &given), Vec::<String>::new(), "{name}");
    }
}
