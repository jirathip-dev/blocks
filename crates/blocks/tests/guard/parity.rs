use std::collections::{BTreeMap, BTreeSet};
use std::path::{Path, PathBuf};

use serde_json::Value;

struct Renderer {
    name: &'static str,
    draws: &'static str,
    reads: &'static [&'static str],
    shell: &'static [&'static str],
    aliases: &'static [(&'static str, &'static str)],
    renamed: &'static [(&'static str, &'static str)],
    ext: &'static str,
}

const RENDERERS: &[Renderer] = &[
    Renderer {
        name: "html",
        draws: "web/src/render/kind",
        reads: &["web/src"],
        shell: &["web/src/shell"],
        aliases: &[],
        renamed: &[],
        ext: "ts",
    },
    Renderer {
        name: "react",
        draws: "web/react/src/kinds",
        reads: &["web/react/src", "web/src/core", "web/src/modal.ts"],
        shell: &[],
        aliases: &[],
        renamed: &[],
        ext: "ts",
    },
    Renderer {
        name: "swift",
        draws: "swift/Sources/BlocksUI/Kind",
        reads: &["swift/Sources/BlocksUI", "swift/Sources/Blocks"],
        shell: &["swift/Sources/BlocksUI/BlocksView.swift"],
        aliases: &[("form", "fields"), ("media", "marks")],
        renamed: &[],
        ext: "swift",
    },
    Renderer {
        name: "egui",
        draws: "crates/blocks-desktop/src/draw",
        reads: &["crates/blocks-desktop/src"],
        shell: &["crates/blocks-desktop/src/stage.rs"],
        aliases: &[],
        renamed: &[("more", "next"), ("add", "adds"), ("move", "moves")],
        ext: "rs",
    },
];

const EVERY_BLOCK: &[&str] = &["id", "show"];
const NOT_A_KIND: &[&str] = &["gen", "Gen", "field", "fields", "Field"];

type Gap = (String, String, String);

fn root() -> PathBuf {
    Path::new(env!("CARGO_MANIFEST_DIR")).join("../..")
}

fn schema() -> Value {
    serde_json::from_str(&std::fs::read_to_string(root().join("schema/blocks.schema.json")).unwrap()).unwrap()
}

fn kinds(schema: &Value) -> Vec<(String, Vec<String>, Vec<String>)> {
    let defs = &schema["$defs"];
    let mut out = Vec::new();
    for v in defs["Block"]["anyOf"].as_array().unwrap() {
        let Some(kind) = v["properties"]["type"]["const"].as_str() else {
            continue;
        };
        let ty = v["$ref"].as_str().unwrap().trim_start_matches("#/$defs/");
        let cases = defs[ty]["anyOf"].as_array().into_iter().flatten();
        let mut tys = vec![ty.to_owned()];
        tys.extend(cases.map(|c| c["$ref"].as_str().unwrap().trim_start_matches("#/$defs/").to_owned()));
        let mut fields: Vec<String> = tys
            .iter()
            .filter_map(|t| defs[t]["properties"].as_object())
            .flat_map(|ps| ps.keys().filter(|f| !EVERY_BLOCK.contains(&f.as_str())).cloned())
            .collect();
        fields.sort();
        fields.dedup();
        out.push((kind.to_owned(), tys.iter().map(|t| t.to_lowercase()).collect(), fields));
    }
    out
}

fn walk(path: &Path, ext: &str, out: &mut Vec<PathBuf>) {
    if path.is_file() {
        if path.extension().is_some_and(|e| e == ext) {
            out.push(path.to_owned());
        }
        return;
    }
    let Ok(dir) = std::fs::read_dir(path) else {
        return;
    };
    for e in dir {
        let p = e.unwrap().path();
        let name = p.file_name().unwrap().to_string_lossy().into_owned();
        if !NOT_A_KIND.contains(&name.as_str()) {
            walk(&p, ext, out);
        }
    }
}

fn names(path: &Path, top: &Path) -> BTreeSet<String> {
    let rel = path.strip_prefix(top).unwrap();
    let mut out: BTreeSet<String> = rel
        .parent()
        .into_iter()
        .flat_map(Path::components)
        .map(|c| c.as_os_str().to_string_lossy().to_lowercase())
        .collect();
    let stem = path.file_stem().unwrap().to_string_lossy();
    out.insert(stem.split('+').next().unwrap().trim_end_matches('_').to_lowercase());
    out
}

fn reads(src: &str, field: &str) -> bool {
    src.match_indices(&format!(".{field}")).any(|(i, m)| {
        !src[i + m.len()..]
            .chars()
            .next()
            .is_some_and(|c| c.is_alphanumeric() || c == '_')
    })
}

fn unread(schema: &Value, top: &Path) -> BTreeSet<Gap> {
    let mut gaps = BTreeSet::new();
    for r in RENDERERS {
        let mut files = Vec::new();
        for dir in r.reads {
            walk(&top.join(dir), r.ext, &mut files);
        }
        let all = kinds(schema);
        for (kind, tys, fields) in &all {
            let mut same: BTreeSet<&str> = all.iter().filter(|k| k.1[0] == tys[0]).map(|k| k.0.as_str()).collect();
            same.extend(tys.iter().map(String::as_str));
            same.extend(
                r.aliases
                    .iter()
                    .filter(|a| same.contains(a.0))
                    .map(|a| a.1)
                    .collect::<Vec<_>>(),
            );
            let own: Vec<&PathBuf> = files
                .iter()
                .filter(|f| names(f, top).iter().any(|n| same.contains(n.as_str())))
                .collect();
            if !own.iter().any(|f| f.starts_with(top.join(r.draws))) {
                continue;
            }
            let mut src: String = own.iter().map(|f| std::fs::read_to_string(f).unwrap()).collect();
            if src.contains("DRAW: Option<") && src.contains("> = None;") {
                continue;
            }
            if kind.as_str() == "screen" {
                let mut shell = Vec::new();
                for s in r.shell {
                    walk(&top.join(s), r.ext, &mut shell);
                }
                src.extend(shell.iter().map(|f| std::fs::read_to_string(f).unwrap()));
            }
            let named = |f: &str| {
                r.renamed
                    .iter()
                    .find(|n| n.0 == f)
                    .map_or(f.to_owned(), |n| n.1.to_owned())
            };
            for f in fields.iter().filter(|f| !reads(&src, &named(f))) {
                gaps.insert((r.name.to_owned(), kind.clone(), f.clone()));
            }
        }
    }
    gaps
}

fn file(r: &str, k: &str) -> String {
    format!("ci/parity/known/{r}/{k}.txt")
}

fn known(dir: &Path) -> BTreeMap<Gap, u32> {
    let mut out = BTreeMap::new();
    for r in std::fs::read_dir(dir).unwrap() {
        let r = r.unwrap().file_name().to_string_lossy().into_owned();
        assert!(
            RENDERERS.iter().any(|x| x.name == r),
            "ci/parity/known/{r}: no such renderer"
        );
        for k in std::fs::read_dir(dir.join(&r)).unwrap() {
            let path = k.unwrap().path();
            let k = path.file_stem().unwrap().to_string_lossy().into_owned();
            let name = file(&r, &k);
            let text = std::fs::read_to_string(&path).unwrap();
            assert!(!text.trim().is_empty(), "{name}: empty; delete the file");
            for (n, line) in text.lines().enumerate() {
                let [f, issue] = line.split_whitespace().collect::<Vec<_>>()[..] else {
                    panic!("{name}:{}: want `<field> #<issue>`: {line}", n + 1);
                };
                let issue: u32 = issue
                    .strip_prefix('#')
                    .and_then(|i| i.parse().ok())
                    .unwrap_or_else(|| panic!("{name}:{}: no #<issue>: {line}", n + 1));
                let gap = (r.clone(), k.clone(), f.to_owned());
                assert!(out.insert(gap, issue).is_none(), "{name}:{}: twice: {line}", n + 1);
            }
        }
    }
    out
}

fn judge(gaps: &BTreeSet<Gap>, known: &BTreeMap<Gap, u32>) -> Result<(), String> {
    let mut why = String::new();
    for (r, k, f) in gaps.iter().filter(|g| !known.contains_key(*g)) {
        why += &format!(
            "{r} never reads {k}.{f}: draw it, or add `{f} #<issue>` to {}\n",
            file(r, k)
        );
    }
    for ((r, k, f), issue) in known.iter().filter(|(g, _)| !gaps.contains(*g)) {
        why += &format!("stale: `{f} #{issue}` is read now; drop its line from {}\n", file(r, k));
    }
    if why.is_empty() {
        Ok(())
    } else {
        Err(why)
    }
}

fn known_list() -> BTreeMap<Gap, u32> {
    known(&root().join("ci/parity/known"))
}

#[test]
fn every_renderer_reads_every_field_of_a_kind_it_draws_but_the_known_gaps() {
    if let Err(why) = judge(&unread(&schema(), &root()), &known_list()) {
        panic!("{why}");
    }
}

#[test]
fn a_new_field_no_renderer_reads_fails() {
    let mut s = schema();
    s["$defs"]["Stat"]["properties"]["sparkle"] = serde_json::json!({ "type": "string" });
    let why = judge(&unread(&s, &root()), &known_list()).unwrap_err();
    for r in ["html", "react", "swift", "egui"] {
        assert!(
            why.contains(&format!(
                "{r} never reads stat.sparkle: draw it, or add `sparkle #<issue>` to ci/parity/known/{r}/stat.txt\n"
            )),
            "{why}"
        );
    }
}

#[test]
fn a_known_line_whose_field_is_read_now_fails_as_stale() {
    let mut list = known_list();
    list.insert(("egui".into(), "stat".into(), "label".into()), 1);
    let why = judge(&unread(&schema(), &root()), &list).unwrap_err();
    assert_eq!(
        why,
        "stale: `label #1` is read now; drop its line from ci/parity/known/egui/stat.txt\n"
    );
}
