use serde_json::Value;

use super::fallback;
use crate::site::write::{get, list, W};
use crate::Hunk;

pub(super) fn draw(w: &mut W<'_>, b: &Value) {
    let (Some(file), Some(hunks)) = (get(b, "file"), b.get("hunks").and_then(Value::as_array)) else {
        return fallback(w, b);
    };
    w.open_block("div", "df", b, &[("role", "group"), ("aria-label", file)]);
    let drawn = get(b, "trimmed").is_none() && !hunks.is_empty();
    let folded = b.get("folded").and_then(Value::as_bool).filter(|_| drawn);
    match folded {
        Some(shut) => {
            w.open("details", "dfd", if shut { &[] } else { &[("open", "")] });
            head(w, b, file, "summary");
        }
        None => head(w, b, file, "div"),
    }
    if drawn {
        w.open("div", "dfb", &[]);
        for k in hunks {
            hunk(w, k);
        }
        w.close("div");
    }
    if folded.is_some() {
        w.close("details");
    }
    w.close("div");
}

fn head(w: &mut W<'_>, b: &Value, file: &str, tag: &str) {
    w.open(tag, "dfh", &[]);
    match get(b, "from") {
        Some(from) => w.el("span", "dff", &format!("{from} → {file}")),
        None => w.el("span", "dff", file),
    }
    let status = get(b, "status").filter(|s| ["added", "deleted", "renamed", "binary"].contains(s));
    let trim = get(b, "trimmed").and_then(|t| match t {
        "lockfile" | "generated" => Some(t),
        "too-big" => Some("too big"),
        _ => None,
    });
    for t in status.into_iter().chain(trim) {
        w.el("span", "dft", t);
    }
    let count = |k| b.get(k).and_then(Value::as_u64);
    let (added, removed) = (count("added"), count("removed"));
    if added.is_some() || removed.is_some() {
        w.open("span", "dfc", &[]);
        if let Some(n) = added {
            w.el("i", "add", &format!("+{n}"));
        }
        if let Some(n) = removed {
            w.el("i", "del", &format!("−{n}"));
        }
        w.close("span");
    }
    if let Some(s) = get(b, "summary") {
        w.el("span", "dfs", s);
    }
    w.close(tag);
}

fn hunk(w: &mut W<'_>, k: &Value) {
    w.el("div", "dfk", get(k, "at").unwrap_or_default());
    let lines: Vec<&str> = list(k, "lines").iter().filter_map(Value::as_str).collect();
    let start = |key| k.get(key).and_then(Value::as_u64).and_then(|n| u32::try_from(n).ok());
    let (old, new) = (start("old"), start("new"));
    let at = (old.is_some() || new.is_some()).then(|| Hunk::numbers(old, new, &lines));
    let folds = Hunk::folds(&lines);
    for (i, l) in lines.iter().enumerate() {
        if let Some(f) = folds.iter().find(|f| f.start == i) {
            w.open("details", "dfu", &[]);
            w.el("summary", "dfz", &format!("{} unchanged lines", f.len()));
        }
        line(w, l, at.as_ref().and_then(|a| a.get(i)));
        if folds.iter().any(|f| f.end == i + 1) {
            w.close("details");
        }
    }
}

fn line(w: &mut W<'_>, l: &str, at: Option<&(Option<u32>, Option<u32>)>) {
    let mut rest = l.chars();
    let sign = rest.next();
    let mark = match sign {
        Some('+') => "add",
        Some('-') => "del",
        _ => "ctx",
    };
    w.open("div", &format!("dfl {mark}"), &[]);
    if let Some((o, n)) = at {
        for x in [o, n] {
            w.el("i", "dfn", &x.map(|x| x.to_string()).unwrap_or_default());
        }
    }
    w.el("i", "dfm", &sign.unwrap_or(' ').to_string());
    w.text(rest.as_str());
    w.close("div");
}
