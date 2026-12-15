use serde_json::Value;

use super::write::{get, W};

mod backdrop;
mod fallback;
mod marks;
mod settle;
use fallback::fallback_as;

macro_rules! kinds {
    ($($name:literal => $m:ident,)*) => {
        $(mod $m;)*
        pub(super) fn block(w: &mut W<'_>, b: &Value) {
            match get(b, "type").unwrap_or_default() {
                $($name => $m::draw(w, b),)*
                _ => fallback(w, b),
            }
        }
    };
}

include!("drawn.rs");

pub(crate) fn kids(w: &mut W<'_>, bs: &[Value]) {
    kids_of(w, bs, false, true);
}

pub(crate) fn kids_plain(w: &mut W<'_>, bs: &[Value]) {
    kids_of(w, bs, false, false);
}

fn kids_of(w: &mut W<'_>, bs: &[Value], listed: bool, join: bool) {
    let said = |a: Option<&Value>, b: &Value| {
        let same = |k: &str| a.and_then(|a| get(a, k)) == get(b, k);
        get(b, "type") == Some("message") && same("type") && same("role") && same("name")
    };
    let all: Vec<&Value> = bs.iter().filter(|b| b.is_object()).collect();
    let mut i = 0;
    let mut was: Option<&Value> = None;
    while let Some(&b) = all.get(i) {
        if join {
            if let Some((g, end)) = button::group_run(&all, i) {
                w.open("div", "b-btng", &[("role", "group"), ("aria-label", g)]);
                for &item in all.iter().take(end).skip(i) {
                    w.listed = listed;
                    block(w, item);
                    was = Some(item);
                }
                w.close("div");
                i = end;
                continue;
            }
        }
        w.listed = listed;
        if get(b, "type") == Some("message") {
            let next = all.get(i + 1).copied();
            message::said(w, b, said(was, b), !next.is_some_and(|n| said(Some(b), n)));
        } else {
            block(w, b);
        }
        was = Some(b);
        i += 1;
    }
}

pub(crate) fn fallback(w: &mut W<'_>, b: &Value) {
    fallback_as(w, b, "div", &[]);
}

pub(crate) fn viewers(w: &mut W<'_>) {
    media::viewers(w);
}
