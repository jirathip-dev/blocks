use std::path::{Path, PathBuf};

use crate::support::{self, mutate, Rng};
use blocks::guard;
use blocks::{apply, diff, Block, Built};
use serde_json::{json, Value};

const SEEDS: std::ops::Range<u64> = 0..16;
const A11Y: &[&str] = &["lint/label-empty", "lint/dead-control", "lint/tap-empty"];
const WORDS: &[&str] = &[
    "Ada",
    "Total due",
    "ส่งของ",
    "مرحبا",
    "a much longer line of text that has to wrap at 390",
    "👍🏽",
];

fn root() -> PathBuf {
    Path::new(env!("CARGO_MANIFEST_DIR")).join("../..")
}

fn env(key: &str) -> Option<u64> {
    std::env::var(key).ok()?.parse().ok()
}

fn pool() -> Vec<Value> {
    let dir = root().join("fixtures/blocks");
    let mut files: Vec<PathBuf> = std::fs::read_dir(dir).unwrap().map(|e| e.unwrap().path()).collect();
    files.sort();
    files
        .iter()
        .map(|p| serde_json::from_str::<Value>(&std::fs::read_to_string(p).unwrap()).unwrap())
        .filter(|b| b["type"] != "screen" && alone(b))
        .collect()
}

fn renamed(v: &Value, at: &str) -> Value {
    match v {
        Value::Object(o) => Value::Object(
            o.iter()
                .map(|(k, x)| match (k.as_str(), x) {
                    ("id", Value::String(s)) => (k.clone(), Value::String(format!("{at}{s}"))),
                    _ => (k.clone(), renamed(x, at)),
                })
                .collect(),
        ),
        Value::Array(xs) => Value::Array(xs.iter().map(|x| renamed(x, at)).collect()),
        _ => v.clone(),
    }
}

fn pick(rng: &mut Rng, pool: &[Value], at: &str) -> Value {
    let mut b = renamed(&pool[rng.below(pool.len())], at);
    if b.get("id").is_none() {
        b["id"] = format!("{at}b").into();
    }
    b
}

fn screen(rng: &mut Rng, pool: &[Value]) -> Value {
    let rows = rng.below(3);
    let mut s = serde_json::to_value(support::screen(rng, rows, 6)).unwrap();
    let picks = (0..=rng.below(4)).map(|i| pick(rng, pool, &format!("b{i}-")));
    s["blocks"].as_array_mut().unwrap().extend(picks);
    s
}

fn alone(b: &Value) -> bool {
    let s = json!({"type": "screen", "id": "s", "title": "prop", "blocks": [renamed(b, "b0-")]});
    serde_json::from_value::<Block>(s.clone()).is_ok() && sound(&s).is_ok()
}

fn edit(rng: &mut Rng, pool: &[Value], s: &Value, fresh: &mut usize, edits: usize) -> Value {
    let mut next = s.clone();
    for _ in 0..edits {
        let rows = next["blocks"].as_array_mut().unwrap();
        let n = rows.len();
        *fresh += 1;
        let at = format!("n{fresh}-");
        match rng.below(6) {
            0 if n > 1 => {
                rows.remove(rng.below(n));
            }
            1 if n < 6 => rows.insert(rng.below(n + 1), pick(rng, pool, &at)),
            2 if n > 1 => rows.swap(rng.below(n), rng.below(n)),
            3 => next["title"] = WORDS[rng.below(WORDS.len())].into(),
            4 if n > 0 => {
                let row = rows[rng.below(n)].as_object_mut().unwrap();
                let fields = ["title", "label", "markdown", "text", "subtitle"];
                if let Some(f) = fields.iter().find(|f| row.get(**f).is_some_and(Value::is_string)) {
                    row.insert((*f).into(), WORDS[rng.below(WORDS.len())].into());
                }
            }
            _ if n > 0 => {
                let i = rng.below(n);
                rows[i] = pick(rng, pool, &at);
            }
            _ => {}
        }
    }
    next
}

fn sound(v: &Value) -> Result<(), String> {
    let built = Built::new(v.clone());
    let faults = built.check(&[]);
    if !faults.is_empty() {
        return Err(format!("check() refuses it: {faults:?}"));
    }
    let errors: Vec<String> = guard::lint(&built, &[])
        .into_iter()
        .filter(|s| A11Y.contains(&s.rule.as_str()))
        .map(|s| format!("{} at {}: {}", s.rule, s.at, s.detail))
        .collect();
    errors
        .is_empty()
        .then_some(())
        .ok_or(format!("the guard's accessibility rules fail: {errors:?}"))
}

fn typed(v: &Value) -> Result<Block, String> {
    serde_json::from_value(v.clone()).map_err(|e| format!("not a block: {e}"))
}

fn case(pool: &[Value], seed: u64) -> Result<Value, String> {
    let mut rng = Rng::new(seed);
    let start = serde_json::to_value(typed(&screen(&mut rng, pool))?).unwrap();
    sound(&start).map_err(|e| format!("the generated screen: {e}"))?;
    let mut now = typed(&start)?;
    let mut steps = vec![];
    let mut fresh = 0;
    for step in 0..=rng.below(4) {
        let at = |e: String| format!("step {step}: {e}");
        let edits = 1 + rng.below(3);
        let later = if rng.below(3) == 0 {
            mutate(&mut rng, &now, &mut fresh, edits)
        } else {
            typed(&edit(
                &mut rng,
                pool,
                &serde_json::to_value(&now).unwrap(),
                &mut fresh,
                edits,
            ))
            .map_err(at)?
        };
        let ops = diff(&now, &later);
        apply(&mut now, &ops).map_err(|e| at(format!("apply(diff(a, b), a): {e}")))?;
        if now != later {
            return Err(at("apply(diff(a, b), a) is not b".into()));
        }
        sound(&serde_json::to_value(&now).unwrap()).map_err(|e| at(format!("the screen after apply: {e}")))?;
        steps.push(serde_json::to_value(&ops).unwrap());
    }
    Ok(json!({"seed": seed, "screen": start, "steps": steps, "after": now}))
}

fn cases(seeds: impl Iterator<Item = u64>) -> Result<Vec<Value>, String> {
    let pool = pool();
    let seeds: Vec<u64> = env("BLOCKS_PROP_SEED").map_or_else(|| seeds.collect(), |s| vec![s]);
    let n = seeds.len();
    let (good, bad): (Vec<_>, Vec<_>) = seeds
        .iter()
        .enumerate()
        .map(|(i, &s)| {
            case(&pool, s).map_err(|e| {
                format!("seed {s} (case {i} of {n}): {e}\n  replay only it: BLOCKS_PROP_SEED={s} cargo test -p blocks --test sim prop::")
            })
        })
        .partition(Result::is_ok);
    let bad: Vec<String> = bad.into_iter().filter_map(Result::err).collect();
    bad.is_empty()
        .then(|| good.into_iter().filter_map(Result::ok).collect())
        .ok_or(format!("{} of {n} cases failed:\n{}", bad.len(), bad.join("\n")))
}

fn lines(cases: &[Value]) -> String {
    let rows: Vec<String> = cases.iter().map(|c| format!("    {c}")).collect();
    format!("{{\n  \"cases\": [\n{}\n  ]\n}}\n", rows.join(",\n"))
}

#[test]
fn the_fixed_seeds_round_trip_and_pass_check_and_the_guard() {
    if let Err(e) = cases(SEEDS) {
        panic!("{e}");
    }
}

#[test]
fn the_generated_corpus_is_the_fixed_seeds() {
    if std::env::var_os("BLOCKS_PROP_SEED").is_some() {
        return;
    }
    let path = root().join("fixtures/prop/cases.json");
    let want = lines(&cases(SEEDS).unwrap());
    if std::env::var_os("BLOCKS_GEN").is_some() {
        std::fs::create_dir_all(path.parent().unwrap()).unwrap();
        std::fs::write(&path, &want).unwrap();
    }
    let got = std::fs::read_to_string(&path).unwrap_or_default();
    assert!(
        got == want,
        "{} is not what the fixed seeds give: run `just gen`",
        path.display()
    );
}

#[test]
#[ignore = "the nightly batch: .gatekeeper/gates/prop-nightly.toml"]
fn corpus() {
    let from = env("BLOCKS_PROP_FROM").unwrap_or(1000);
    let n = env("BLOCKS_PROP_N").unwrap_or(200);
    let cases = cases(from..from + n).unwrap_or_else(|e| panic!("{e}"));
    let path = root().join(std::env::var("BLOCKS_PROP_CORPUS").unwrap_or_else(|_| "target/prop-corpus.json".into()));
    std::fs::create_dir_all(path.parent().unwrap()).unwrap();
    std::fs::write(&path, lines(&cases)).unwrap();
}

#[test]
fn the_pool_draws_from_most_block_fixtures() {
    let n = pool().len();
    assert!(n > 120, "only {n} fixtures/blocks files make a sound screen alone");
}
