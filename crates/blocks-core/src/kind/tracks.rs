use std::collections::BTreeSet;

use serde_json::{Map, Value};

use crate::gesture::Word;
use crate::kind::Fields;

fn push_details<'a>(tracks: &'a [Value], prefix: &str, out: &mut Vec<(String, &'a Value)>) {
    for (i, r) in tracks.iter().enumerate() {
        let base = format!("{prefix}/{i}");
        if let Some(ds) = r.get("detail").and_then(Value::as_array) {
            for (j, d) in ds.iter().enumerate() {
                out.push((format!("{base}/detail/{j}"), d));
            }
        }
        if let Some(cs) = r.get("children").and_then(Value::as_array) {
            push_details(cs, &format!("{base}/children"), out);
        }
    }
}

fn each<'a>(v: &'a Value, k: &str) -> impl Iterator<Item = (usize, &'a Value)> {
    v.get(k).and_then(Value::as_array).into_iter().flatten().enumerate()
}

fn row_details(o: &Fields) -> impl Iterator<Item = (String, &Value)> {
    let table = o.get("type").and_then(Value::as_str) == Some("table");
    let rows = o.get("rows").and_then(Value::as_array).filter(|_| table);
    rows.into_iter().flatten().enumerate().flat_map(|(i, r)| {
        each(r, "detail")
            .flat_map(move |(j, d)| each(d, "blocks").map(move |(k, b)| (format!("rows/{i}/detail/{j}/blocks/{k}"), b)))
    })
}

pub(crate) fn folded(v: &Value) -> impl Iterator<Item = &Value> {
    let rows = v
        .get("rows")
        .filter(|_| v.get("type").and_then(Value::as_str) == Some("table"));
    let details = rows
        .and_then(Value::as_array)
        .into_iter()
        .flatten()
        .flat_map(|r| each(r, "detail"));
    let shut = details.filter(|(_, d)| d.get("open") != Some(&Value::Bool(true)));
    shut.flat_map(|(_, d)| each(d, "blocks").map(|(_, b)| b))
}

#[doc(hidden)]
pub fn details(o: &Fields) -> Vec<(String, &Value)> {
    let mut out = vec![];
    if let Some(ts) = o.get("tracks").and_then(Value::as_array) {
        push_details(ts, "tracks", &mut out);
    }
    out.extend(row_details(o));
    out
}

fn visit_tracks_mut(tracks: &mut [Value], f: &impl Fn(&mut Value)) {
    for r in tracks {
        if let Some(ds) = r.get_mut("detail").and_then(Value::as_array_mut) {
            ds.iter_mut().for_each(f);
        }
        if let Some(cs) = r.get_mut("children").and_then(Value::as_array_mut) {
            visit_tracks_mut(cs, f);
        }
    }
}

pub(crate) fn write_fallbacks(o: &mut Fields, f: &impl Fn(&mut Value)) {
    if let Some(ts) = o.get_mut("tracks").and_then(Value::as_array_mut) {
        visit_tracks_mut(ts, f);
    }
}

pub(crate) fn strip(xs: &[Value]) -> Vec<Value> {
    xs.iter()
        .map(|r| {
            r.as_object().map_or_else(
                || r.clone(),
                |o| {
                    let map = o.iter().map(|(k, v)| {
                        let v = match (k.as_str(), v) {
                            ("detail", _) => Value::Array(vec![]),
                            ("children", Value::Array(cs)) => Value::Array(strip(cs)),
                            _ => v.clone(),
                        };
                        (k.clone(), v)
                    });
                    Value::Object(map.collect())
                },
            )
        })
        .collect()
}

fn dedup_words(o: &mut Map<String, Value>) {
    let mut seen = BTreeSet::new();
    let twice: Vec<&str> = Word::ALL
        .into_iter()
        .filter(|w| {
            o.get(*w)
                .and_then(|g| g.get("action"))
                .and_then(Value::as_str)
                .is_some_and(|a| !seen.insert(a.to_string()))
        })
        .collect();
    if !twice.is_empty() {
        o.retain(|k, _| !twice.contains(&k.as_str()));
    }
}

fn dedup_tracks(tracks: &mut [Value]) {
    for r in tracks {
        if let Some(o) = r.as_object_mut() {
            dedup_words(o);
            if let Some(cs) = o.get_mut("children").and_then(Value::as_array_mut) {
                dedup_tracks(cs);
            }
        }
    }
}

pub(crate) fn sent_once(top: &Value) -> Value {
    let mut v = top.clone();
    if let Some(o) = v.as_object_mut() {
        dedup_words(o);
        if let Some(ts) = o.get_mut("tracks").and_then(Value::as_array_mut) {
            dedup_tracks(ts);
        }
    }
    v
}

fn has_gesture(tracks: &[Value]) -> bool {
    tracks.iter().any(|r| {
        Word::ALL.iter().any(|w| r.get(*w).is_some_and(Value::is_object))
            || r.get("children")
                .and_then(Value::as_array)
                .is_some_and(|cs| has_gesture(cs))
    })
}

pub(crate) fn needs_id(o: &Fields) -> bool {
    o.get("fold").and_then(Value::as_str) == Some("one")
        || o.get("tracks")
            .and_then(Value::as_array)
            .is_some_and(|ts| has_gesture(ts))
}

pub(crate) fn fold_key(o: &Fields) -> Option<String> {
    (o.get("fold").and_then(Value::as_str) == Some("one"))
        .then(|| o.get("id").and_then(Value::as_str).filter(|n| !n.is_empty()))
        .flatten()
        .map(Into::into)
}

pub(crate) fn open_parent(tracks: &[Value]) -> Option<&str> {
    tracks.iter().find_map(|r| {
        if r.get("children")
            .and_then(Value::as_array)
            .is_some_and(|c| !c.is_empty())
            && r.get("fold").and_then(|f| f.get("open")) == Some(&Value::Bool(true))
        {
            r.get("id").and_then(Value::as_str)
        } else {
            None
        }
    })
}

pub(crate) fn scoped(kind: &str, v: Value, at: &str, scope: &str) -> Vec<(Value, String, String)> {
    let (held, under, named): (&[&str], &str, bool) = match kind {
        "tree" | "node" => (&["nodes", "children"], "node", true),
        "command" => (&["groups"], "group", false),
        "group" => (&["items"], "item", true),
        _ => (&[], "", false),
    };
    let Some(o) = v.as_object().filter(|_| !held.is_empty()) else {
        return vec![(v, at.into(), scope.into())];
    };
    let own: Fields = o
        .iter()
        .filter(|(k, _)| !held.contains(&k.as_str()))
        .map(|(k, x)| (k.clone(), x.clone()))
        .collect();
    let mut out = vec![(Value::Object(own), at.to_string(), scope.to_string())];
    for key in held {
        for (i, n) in o.get(*key).and_then(Value::as_array).into_iter().flatten().enumerate() {
            let id = n.get("id").and_then(Value::as_str).unwrap_or_default();
            let inner = if named {
                format!("{scope}/{id}")
            } else {
                scope.to_string()
            };
            out.extend(scoped(under, n.clone(), &format!("{at}/{key}/{i}"), &inner));
        }
    }
    out
}
