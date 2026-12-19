use std::collections::{BTreeMap, BTreeSet};

use serde_json::{Map, Value};

use super::{fallback, kids};
use blocks_core::{civil, day, TimeBar, TimeRow, Timeline};
use crate::site::write::{badge_inline, badge_span, get, list, toned, W};

const MONTHS: [&str; 12] = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
];
const WD: [&str; 7] = ["T", "F", "S", "S", "M", "T", "W"];

fn weekday(n: i64) -> &'static str {
    usize::try_from(n.rem_euclid(7))
        .ok()
        .and_then(|i| WD.get(i))
        .copied()
        .unwrap_or_default()
}

fn lanes(bars: &[TimeBar]) -> (BTreeMap<&str, i64>, i64) {
    let mut sorted: Vec<&TimeBar> = bars.iter().collect();
    sorted.sort_by_key(|b| day(&b.start).unwrap_or_default());
    let mut ends: Vec<i64> = vec![];
    let mut of = BTreeMap::new();
    for b in sorted {
        let s = day(&b.start).unwrap_or_default();
        let i = ends.iter().position(|e| *e < s).unwrap_or(ends.len());
        if i == ends.len() {
            ends.push(0);
        }
        if let Some(e) = ends.get_mut(i) {
            *e = day(&b.end).unwrap_or(s);
        }
        of.insert(b.id.as_str(), i64::try_from(i).unwrap_or_default());
    }
    let n = i64::try_from(ends.len()).unwrap_or_default().max(1);
    (of, n)
}

fn axis(w: &mut W<'_>, f: i64, t: i64, off: &BTreeSet<i64>, today: Option<i64>, aside: Option<&str>) {
    w.open("div", "tmhd", &[]);
    if let Some(col) = aside {
        w.open("div", "tmlead", &[]);
        w.el("div", "tmc", "");
        w.el("div", "tmca", col);
        w.close("div");
    } else {
        w.el("div", "tmc", "");
    }
    w.open("div", "tmx", &[]);
    w.open("div", "tmm", &[]);
    let mut d = f;
    while d <= t {
        let (y, m, _) = civil(d);
        let k = (d..=t).take_while(|x| civil(*x).1 == m).count();
        w.open("span", "", &[("style", &format!("--k:{k}"))]);
        let month = usize::try_from(m - 1).ok().and_then(|i| MONTHS.get(i)).unwrap_or(&"");
        let short = month.get(..3).unwrap_or(month);
        w.open("b", "", &[]);
        let hidden: &[(&str, &str)] = &[("aria-hidden", "true")];
        for (form, attrs) in [(short.to_owned(), hidden), (format!("{short} {y}"), hidden), (format!("{month} {y}"), &[])] {
            w.open("s", "", attrs);
            w.el("i", "", &form);
            w.close("s");
        }
        w.close("b");
        w.close("span");
        d += i64::try_from(k).unwrap_or(1).max(1);
    }
    w.close("div");
    w.open("div", "tmd", &[]);
    for d in f..=t {
        let is_today = today == Some(d);
        let cls = match (off.contains(&d), is_today) {
            (true, true) => "off today",
            (true, false) => "off",
            (false, true) => "today",
            (false, false) => "",
        };
        let attrs: &[(&str, &str)] = if is_today { &[("aria-current", "date")] } else { &[] };
        w.open("span", cls, attrs);
        w.el("b", "", &civil(d).2.to_string());
        w.el("i", "", weekday(d));
        w.close("span");
    }
    w.close("div");
    w.close("div");
    w.close("div");
}

fn bar(w: &mut W<'_>, x: &TimeBar, y: i64, gap: i64, f: i64, t: i64, grips: Grips) {
    let (Some(s), Some(e)) = (day(&x.start), day(&x.end)) else {
        return;
    };
    let (o, d) = (s.max(f) - f, e.min(t) - s.max(f) + 1);
    let cats = x.series.as_ref().map_or_else(Vec::new, blocks_core::BarSeries::indices);
    let tone = cats
        .is_empty()
        .then(|| x.tone.as_ref().and_then(|v| serde_json::to_value(v).ok()))
        .flatten();
    let out = d <= 1 && gap >= 2 && x.label.is_some();
    let kind = match cats.as_slice() {
        [] => tone.as_ref().and_then(Value::as_str),
        [_] => Some("cat"),
        _ => Some("cats"),
    };
    let cls: Vec<&str> = [
        Some("tmb"),
        kind,
        (x.fixed == Some(true)).then_some("fix"),
        (s < f).then_some("cs"),
        (e > t).then_some("ce"),
        out.then_some("out"),
    ]
    .into_iter()
    .flatten()
    .collect();
    let extra = match cats.as_slice() {
        [k] => format!(";--k:var(--cat-{k})"),
        [] => tone
            .as_ref()
            .and_then(Value::as_str)
            .and_then(|t| crate::site::write::tone_style("--tt", t, None))
            .map_or_else(String::new, |s| format!(";{s}")),
        _ => String::new(),
    };
    let style = format!("--o:{o};--d:{d};--y:{y};--gap:{gap}{extra}");
    w.open("div", &cls.join(" "), &[("style", &style)]);
    if cats.len() > 1 {
        w.open("div", "tmbg", &[("aria-hidden", "true")]);
        for k in &cats {
            w.open("i", "", &[("style", &format!("--k:var(--cat-{k})"))]);
            w.close("i");
        }
        w.close("div");
    }
    if let Some(p) = x.progress {
        w.open("i", "tmp", &[("style", &format!("--p:{}", f64::from(p) / 100.0))]);
        w.close("i");
    }
    w.el("span", "tmbx", x.label.as_deref().unwrap_or_default());
    let progress = x.progress.map(|p| format!(", {p} % done")).unwrap_or_default();
    let fixed = if x.fixed == Some(true) { ", fixed" } else { "" };
    let name = format!(
        "{}, {}{progress}{fixed}",
        x.label.as_deref().unwrap_or("Bar"),
        blocks_core::timeline_words(&x.start, &x.end)
    );
    let label = x.label.as_deref().unwrap_or("bar");
    bar_body(w, &name, label, grips.fixed(x.fixed == Some(true)), [s >= f, e <= t]);
    w.close("div");
}

fn bar_body(w: &mut W<'_>, name: &str, label: &str, grips: Grips, ends: [bool; 2]) {
    if grips.movable {
        w.open("div", "tmbb", &[("aria-label", name), ("role", "button"), ("aria-roledescription", "bar")]);
    } else {
        w.open("div", "tmbb", &[("role", "listitem"), ("aria-label", name)]);
    }
    w.close("div");
    for ((cls, part), shown) in [("tmgs", "Start"), ("tmge", "End")].into_iter().zip(ends) {
        if grips.movable && grips.stretch && shown {
            w.open("span", cls, &[("role", "button"), ("aria-label", &format!("{part} of {label}"))]);
            w.close("span");
        }
    }
}

#[derive(Clone, Copy)]
struct Grips {
    movable: bool,
    stretch: bool,
}

impl Grips {
    const fn fixed(self, fixed: bool) -> Self {
        Self {
            movable: self.movable && !fixed,
            stretch: self.stretch,
        }
    }
}

fn aside_cell(w: &mut W<'_>, b: &Value, r: &TimeRow, raw: Option<&Value>, col: &str, detail: &[Value]) {
    w.open("div", "tma", &[]);
    if let Some(badge) = raw.and_then(|v| v.get("aside")).filter(|v| !v.is_null()) {
        if detail.is_empty() {
            badge_inline(w, "", badge, &[]);
        } else {
            let open = r.fold.as_ref().is_some_and(|f| f.open);
            let v = Map::from_iter([
                ("row".into(), Value::String(r.id.clone())),
                ("open".into(), Value::Bool(!open)),
            ]);
            let form = w.post(b.get("id"), "fold", &v);
            let text = toned(Some(badge)).0;
            let name = if text.is_empty() {
                format!("{}, {col}", r.title)
            } else {
                format!("{}, {col}, {text}", r.title)
            };
            w.open(
                "button",
                "tmaf",
                &[
                    ("type", "submit"),
                    ("form", &form),
                    ("data-action", "fold"),
                    ("aria-expanded", if open { "true" } else { "false" }),
                    ("aria-label", &name),
                ],
            );
            badge_span(w, "", badge);
            w.close("button");
        }
    }
    w.close("div");
}

fn rows_gesture(rs: &[TimeRow]) -> bool {
    rs.iter().any(|r| r.moves.is_some() || r.stretch.is_some() || r.draw.is_some() || r.children.as_deref().is_some_and(rows_gesture))
}

fn gestures(tl: &Timeline) -> bool {
    tl.moves.is_some() || tl.stretch.is_some() || tl.draw.is_some() || rows_gesture(&tl.tracks)
}

fn any_actions(tracks: &[TimeRow]) -> bool {
    tracks.iter().any(|r| {
        r.actions.as_ref().is_some_and(|a| !a.is_empty())
            || r.children.as_deref().is_some_and(any_actions)
    })
}

fn open_parent(tracks: &[TimeRow]) -> Option<&str> {
    for r in tracks {
        if r.children.as_deref().is_some_and(|c| !c.is_empty()) && r.fold.as_ref().is_some_and(|f| f.open) {
            return Some(r.id.as_str());
        }
    }
    None
}

fn track_meta(w: &mut W<'_>, b: &Value, r: &TimeRow, raw: Option<&Value>, menu_scope: Option<&str>) {
    let flags = raw.map_or(&[][..], |v| list(v, "flags"));
    let acts = raw.map_or(&[][..], |v| list(v, "actions"));
    if flags.is_empty() && acts.is_empty() {
        return;
    }
    w.open("div", "tmmt", &[]);
    if !flags.is_empty() {
        w.open("div", "tmfl", &[]);
        for f in flags.iter().filter(|f| !f.is_null()) {
            badge_inline(w, "", f, &[]);
        }
        w.close("div");
    }
    if !acts.is_empty() {
        w.open("div", "tmact", &[]);
        for a in acts.iter().filter(|a| a.is_object()) {
            let items = list(a, "menu");
            if items.is_empty() {
                super::row::pressable(w, a, b.get("id"));
            } else {
                let name = match menu_scope {
                    Some(scope) => format!("track-{scope}-{}", r.id),
                    None => format!("track-{}", r.id),
                };
                let said = get(a, "label").filter(|s| !s.is_empty()).unwrap_or("More");
                let on = crate::site::menu::On {
                    block: b.get("id"),
                    said: Some(said),
                    bare: false,
                };
                crate::site::menu::menu(w, &name, "⋯", items, "tmam", &on);
            }
        }
        w.close("div");
    }
    w.close("div");
}

struct TrackCtx<'a> {
    f: i64,
    t: i64,
    today: Option<i64>,
    off: &'a BTreeSet<i64>,
    aside: Option<&'a str>,
    one: bool,
    open: Option<&'a str>,
    fold_key: Option<&'a str>,
    menu_scope: Option<&'a str>,
    live: bool,
    block: Grips,
}

fn track_label(
    w: &mut W<'_>,
    b: &Value,
    r: &TimeRow,
    raw: Option<&Value>,
    is_open: bool,
    fold_key: Option<&str>,
    menu_scope: Option<&str>,
) {
    let has_kids = r.children.as_ref().is_some_and(|c| !c.is_empty());
    w.open("div", "tml", &[]);
    if has_kids {
        w.open("div", "tmtop", &[]);
        let mut attrs = vec![
            ("type", "button"),
            ("aria-expanded", if is_open { "true" } else { "false" }),
            ("aria-label", r.title.as_str()),
            ("data-fold", r.id.as_str()),
        ];
        if let Some(k) = fold_key {
            attrs.push(("data-fold-key", k));
        }
        w.open("button", "tmcbt", &attrs);
        w.open("span", "tmcar", &[("aria-hidden", "true")]);
        w.text("▸");
        w.close("span");
        w.close("button");
        w.open("div", "tmtxt", &[]);
        w.el("b", "", &r.title);
        if let Some(s) = &r.subtitle {
            w.el("span", "", s);
        }
        w.close("div");
        w.close("div");
    } else {
        w.el("b", "", &r.title);
        if let Some(s) = &r.subtitle {
            w.el("span", "", s);
        }
    }
    track_meta(w, b, r, raw, menu_scope);
    w.close("div");
}

fn track_lanes(w: &mut W<'_>, r: &TimeRow, cx: &TrackCtx<'_>) {
    let stretch = r.stretch.is_some() || cx.block.stretch;
    let grips = Grips {
        movable: cx.live && (r.moves.is_some() || cx.block.movable || stretch),
        stretch,
    };
    let (of, n) = lanes(&r.bars);
    w.open(
        "div",
        "tmn",
        &[
            ("style", &format!("--rows:{n}")),
            ("role", "list"),
            ("aria-label", &r.title),
        ],
    );
    for d in cx.off.iter().filter(|d| (cx.f..=cx.t).contains(*d)) {
        w.open("div", "tmo", &[("style", &format!("--o:{}", d - cx.f))]);
        w.close("div");
    }
    for x in &r.bars {
        let (Some(s), Some(e)) = (day(&x.start), day(&x.end)) else {
            continue;
        };
        if e < cx.f || s > cx.t {
            continue;
        }
        let y = of.get(x.id.as_str()).copied().unwrap_or_default();
        let next = r
            .bars
            .iter()
            .filter(|q| of.get(q.id.as_str()) == Some(&y))
            .filter_map(|q| day(&q.start))
            .filter(|q| *q > e)
            .fold(cx.t + 1, i64::min);
        bar(w, x, y, next - e.min(cx.t) - 1, cx.f, cx.t, grips);
    }
    if let Some(d) = cx.today {
        w.open("div", "tmnow", &[("style", &format!("--o:{}", d - cx.f)), ("aria-hidden", "true")]);
        w.close("div");
    }
    w.close("div");
}

fn track(w: &mut W<'_>, b: &Value, r: &TimeRow, raw: Option<&Value>, cx: &TrackCtx<'_>, depth: usize) {
    let detail = raw.map_or(&[][..], |v| list(v, "detail"));
    let has_kids = r.children.as_ref().is_some_and(|c| !c.is_empty());
    let is_open = if cx.one && depth == 0 {
        cx.open == Some(r.id.as_str())
    } else {
        r.fold.as_ref().is_some_and(|f| f.open)
    };
    let cls = if depth > 0 { "tmr tmch" } else { "tmr" };
    let depth_style = format!("--depth:{depth}");
    let mut row_attrs = vec![("data-track", r.id.as_str())];
    if depth > 0 {
        row_attrs.push(("style", depth_style.as_str()));
    }
    w.open("div", cls, &row_attrs);
    if cx.aside.is_some() {
        w.open("div", "tmlead", &[]);
    }
    track_label(
        w,
        b,
        r,
        raw,
        is_open,
        if depth == 0 { cx.fold_key } else { None },
        cx.menu_scope,
    );
    if let Some(col) = cx.aside {
        aside_cell(w, b, r, raw, col, detail);
        w.close("div");
    }
    track_lanes(w, r, cx);
    w.close("div");
    if cx.aside.is_some() && r.fold.as_ref().is_some_and(|f| f.open) && !detail.is_empty() {
        w.open("div", "tmdet", &[]);
        kids(w, detail);
        w.close("div");
    }
    if has_kids && is_open {
        let raw_kids = raw.map_or(&[][..], |v| list(v, "children"));
        for (i, c) in r.children.iter().flatten().enumerate() {
            track(w, b, c, raw_kids.get(i), cx, depth + 1);
        }
    }
}

fn head(w: &mut W<'_>, tl: &Timeline) -> bool {
    w.open("div", "tmh", &[]);
    w.el("span", "tmt", tl.title.as_deref().unwrap_or_default());
    let drawn = matches!((day(&tl.from), day(&tl.to)), (Some(f), Some(t)) if t >= f);
    let adopted = drawn && tl.tracks.iter().any(|r| r.children.as_ref().is_some_and(|c| !c.is_empty()));
    if adopted {
        zoom_bar(w);
    }
    w.close("div");
    adopted
}

fn zoom_bar(w: &mut W<'_>) {
    w.open("div", "tmz", &[]);
    for (name, text, end) in [("zoom out", "−", false), ("fit to width", "fit", true), ("zoom in", "+", false)] {
        let mut at = vec![("type", "button")];
        if end {
            at.push(("disabled", ""));
        }
        at.push(("aria-label", name));
        w.open("button", "", &at);
        w.text(text);
        w.close("button");
    }
    w.close("div");
}

pub(super) fn draw(w: &mut W<'_>, b: &Value) {
    let Ok(tl) = serde_json::from_value::<Timeline>(b.clone()) else {
        return fallback(w, b);
    };
    w.open_block("div", "tm z1", b, &[]);
    let adopted = head(w, &tl);
    let aside = tl.aside.as_ref().map(|a| a.label.as_str());
    let one = tl.fold == Some(blocks_core::TimelineFold::One);
    let block_id = tl.id.as_deref().filter(|s| !s.is_empty());
    let fold_key = one.then_some(block_id).flatten();
    match (day(&tl.from), day(&tl.to)) {
        (Some(f), Some(t)) if t >= f && !tl.tracks.is_empty() => {
            let has_acts = any_actions(&tl.tracks);
            let menu_scope = (block_id.is_none() && has_acts).then(|| w.id("tm"));
            let mut cls = vec!["tmw"];
            if aside.is_some() {
                cls.push("tmas");
            }
            if has_acts {
                cls.push("tmacts");
            }
            let style = format!("--n:{}", t - f + 1);
            let mut attrs = vec![("style", style.as_str())];
            if let Some(k) = fold_key {
                attrs.push(("data-fold-one", k));
            }
            w.open("div", &cls.join(" "), &attrs);
            w.open("div", "tmg", &[]);
            let off: BTreeSet<i64> = tl.off.iter().flatten().filter_map(|d| day(d)).collect();
            let today = tl.today_day(&w.locale);
            axis(w, f, t, &off, today, aside);
            let cx = TrackCtx {
                f,
                t,
                today,
                off: &off,
                aside,
                one,
                open: one.then(|| open_parent(&tl.tracks)).flatten(),
                fold_key,
                menu_scope: menu_scope.as_deref(),
                live: adopted && gestures(&tl),
                block: Grips {
                    movable: tl.moves.is_some(),
                    stretch: tl.stretch.is_some(),
                },
            };
            let raw = list(b, "tracks");
            for (i, r) in tl.tracks.iter().enumerate() {
                track(w, b, r, raw.get(i), &cx, 0);
            }
            w.close("div");
            w.close("div");
        }
        _ => w.el("div", "tme", tl.empty.as_deref().unwrap_or("Nothing scheduled")),
    }
    w.close("div");
}
