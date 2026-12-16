use serde_json::Value;

use super::fallback;
use crate::site::write::W;
use blocks_core::{Skeleton, SkeletonVariant, COLUMNS};

fn bone(w: &mut W<'_>, cls: &str) {
    w.open("i", cls, &[]);
    w.close("i");
}

fn lines(w: &mut W<'_>, n: u8) {
    for i in 0..n {
        let last = n > 1 && i + 1 == n;
        bone(w, if last { "skb skt last" } else { "skb skt" });
    }
}

fn row(w: &mut W<'_>, tag: &str, cls: &str, columns: u8) {
    w.open(tag, cls, &[]);
    for _ in 0..columns {
        bone(w, "skb");
    }
    w.close(tag);
}

pub(super) fn draw(w: &mut W<'_>, b: &Value) {
    let Ok(s) = serde_json::from_value::<Skeleton>(b.clone()) else {
        return fallback(w, b);
    };
    let word = b.get("variant").and_then(Value::as_str).unwrap_or("line");
    let mut cls = format!("sk {word}");
    for k in ["width", "height"] {
        if let Some(v) = b.get(k).and_then(Value::as_str) {
            cls.push_str(&format!(" {}-{v}", &k[..1]));
        }
    }
    let variant = s.variant.clone().unwrap_or_default();
    let (columns, rows) = (s.columns.unwrap_or(COLUMNS), s.rows.unwrap_or_else(|| variant.rows()));
    let count = s.lines.unwrap_or_else(|| variant.lines());
    let grid = format!("--sk-cols:{columns}");
    let mut at = vec![("aria-busy", "true")];
    if s.variant == Some(SkeletonVariant::Table) {
        at.push(("style", &grid));
    }
    w.open_block("div", &cls, b, &at);
    w.open("div", "skw", &[("aria-hidden", "true")]);
    match variant {
        SkeletonVariant::Text => lines(w, count),
        SkeletonVariant::Card => {
            w.open("div", "skh", &[]);
            bone(w, "skb skc");
            bone(w, "skb skn");
            bone(w, "skb skm");
            w.close("div");
            lines(w, count);
        }
        SkeletonVariant::List => {
            for _ in 0..rows {
                w.open("div", "skr", &[]);
                bone(w, "skb skc");
                w.open("div", "skl", &[]);
                bone(w, "skb skn");
                bone(w, "skb sks");
                w.close("div");
                bone(w, "skb skm");
                w.close("div");
            }
        }
        SkeletonVariant::Table => {
            row(w, "div", "skr skth", columns);
            for _ in 0..rows {
                row(w, "div", "skr", columns);
            }
        }
        _ => bone(w, "skb"),
    }
    w.close("div");
    w.close("div");
}
