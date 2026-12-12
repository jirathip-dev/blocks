use std::cmp::Ordering;
use std::collections::hash_map::Entry;
use std::collections::HashMap;

use serde_json::Value;

use crate::site::write::{get, list, shown, W};

struct Link {
    from: String,
    to: String,
    cycle: bool,
}

struct Metrics {
    cls: &'static str,
    width: f64,
    height: f64,
    gap: f64,
    row_gap: f64,
    gutter: f64,
}

const WIDE: Metrics = Metrics {
    cls: "dgm wide layers",
    width: 168.0,
    height: 54.0,
    gap: 28.0,
    row_gap: 40.0,
    gutter: 18.0,
};
const PHONE: Metrics = Metrics {
    cls: "dgm phone layers",
    width: 100.0,
    height: 50.0,
    gap: 12.0,
    row_gap: 32.0,
    gutter: 12.0,
};
const TOP: f64 = 28.0;
const LIFT: f64 = 28.0;
const LOOP: f64 = 14.0;

struct Graph<'a> {
    ids: Vec<String>,
    nodes: HashMap<String, &'a Value>,
    links: Vec<Link>,
    rows: Vec<Vec<String>>,
    depth: HashMap<String, usize>,
}

#[derive(Clone, Copy)]
struct Box {
    x: f64,
    y: f64,
    mx: f64,
    my: f64,
}

type Pt = (f64, f64);

fn num(n: usize) -> f64 {
    f64::from(u32::try_from(n).unwrap_or(u32::MAX))
}

fn reaches(links: &[Link], a: &str, z: &str) -> bool {
    let mut seen: Vec<&str> = vec![];
    let mut todo = vec![a];
    while let Some(n) = todo.pop() {
        for l in links {
            if l.from != n || seen.contains(&l.to.as_str()) {
                continue;
            }
            if l.to == z {
                return true;
            }
            seen.push(&l.to);
            todo.push(&l.to);
        }
    }
    false
}

fn read(b: &Value) -> (Vec<String>, HashMap<String, &Value>, Vec<Link>) {
    let mut listed: Vec<(String, &Value)> = match b.get("nodes") {
        Some(Value::Array(l)) => l
            .iter()
            .filter_map(|n| Some((n.get("id")?.as_str()?.to_string(), n)))
            .collect(),
        Some(Value::Object(m)) => m.iter().map(|(k, v)| (k.clone(), v)).collect(),
        _ => vec![],
    };
    if let Some(Value::Object(_)) = b.get("nodes") {
        listed.sort_by(|a, z| a.0.cmp(&z.0));
    }
    let (mut ids, mut nodes) = (vec![], HashMap::new());
    for (id, n) in listed {
        if let Entry::Vacant(v) = nodes.entry(id.clone()) {
            v.insert(n);
            ids.push(id);
        }
    }
    let mut links: Vec<Link> = vec![];
    for e in list(b, "edges") {
        let (Some(from), Some(to)) = (get(e, "from"), get(e, "to")) else {
            continue;
        };
        let known = nodes.contains_key(from) && nodes.contains_key(to);
        if known && !links.iter().any(|l| l.from == from && l.to == to) {
            links.push(Link {
                from: from.into(),
                to: to.into(),
                cycle: false,
            });
        }
    }
    let cycles: Vec<bool> = links
        .iter()
        .map(|l| l.from == l.to || reaches(&links, &l.to, &l.from))
        .collect();
    for (l, c) in links.iter_mut().zip(cycles) {
        l.cycle = c;
    }
    (ids, nodes, links)
}

fn pos(rows: &[Vec<String>], depth: &HashMap<String, usize>, id: &str) -> f64 {
    let row = depth.get(id).and_then(|d| rows.get(*d)).map_or(&[][..], Vec::as_slice);
    let at = row.iter().position(|r| r == id).map_or(-1.0, num);
    at - (num(row.len()) - 1.0) / 2.0
}

fn order(rows: &mut [Vec<String>], depth: &HashMap<String, usize>, down: &[&Link]) {
    for pass in 0..4 {
        let up = pass % 2 == 1;
        let mut each: Vec<usize> = (0..rows.len())
            .filter(|i| if up { i + 1 < rows.len() } else { *i > 0 })
            .collect();
        if up {
            each.reverse();
        }
        for i in each {
            let row = rows.get(i).cloned().unwrap_or_default();
            let mut keyed: Vec<(f64, usize, String)> = row
                .into_iter()
                .enumerate()
                .map(|(n, id)| {
                    let near: Vec<f64> = down
                        .iter()
                        .filter(|l| if up { l.from == id } else { l.to == id })
                        .map(|l| pos(rows, depth, if up { &l.to } else { &l.from }))
                        .collect();
                    let k = if near.is_empty() {
                        pos(rows, depth, &id)
                    } else {
                        near.iter().fold(0.0, |s, x| s + x) / num(near.len())
                    };
                    (k, n, id)
                })
                .collect();
            keyed.sort_by(|a, z| a.0.partial_cmp(&z.0).unwrap_or(Ordering::Equal).then(a.1.cmp(&z.1)));
            if let Some(r) = rows.get_mut(i) {
                *r = keyed.into_iter().map(|x| x.2).collect();
            }
        }
    }
}

fn graph(b: &Value) -> Graph<'_> {
    let (ids, nodes, links) = read(b);
    let at = |id: &str| ids.iter().position(|i| i == id);
    let down: Vec<&Link> = links.iter().filter(|l| !l.cycle || at(&l.from) < at(&l.to)).collect();
    let mut depth: HashMap<String, usize> = ids.iter().map(|i| (i.clone(), 0)).collect();
    for _ in &ids {
        for l in &down {
            let next = depth.get(&l.from).copied().unwrap_or(0) + 1;
            if next > depth.get(&l.to).copied().unwrap_or(0) {
                depth.insert(l.to.clone(), next);
            }
        }
    }
    let deepest = depth.values().copied().max().unwrap_or(0);
    let mut rows: Vec<Vec<String>> = (0..=deepest)
        .map(|d| ids.iter().filter(|i| depth.get(*i) == Some(&d)).cloned().collect())
        .collect();
    order(&mut rows, &depth, &down);
    Graph {
        ids,
        nodes,
        links,
        rows,
        depth,
    }
}

fn head(svg: &mut String, tip: Pt, back: Pt, cls: &str) {
    let a = (tip.1 - back.1).atan2(tip.0 - back.0);
    let side = |t: f64| (tip.0 - 8.0 * (a + t).cos(), tip.1 - 8.0 * (a + t).sin());
    let pts = [side(-0.45), tip, side(0.45)].map(|(x, y)| format!("{x} {y}"));
    svg.push_str(&format!("<path d=\"M{}\" class=\"{cls}\"></path>", pts.join("L")));
}

fn curve(g: &Graph<'_>, l: &Link, f: Box, t: Box, m: &Metrics) -> [Pt; 4] {
    let (fd, td) = (g.depth.get(&l.from), g.depth.get(&l.to));
    if l.from == l.to {
        let r = f.x + m.width;
        return [(r, f.my - 8.0), (r + LOOP, f.my - 8.0), (r + LOOP, f.my + 8.0), (r, f.my + 8.0)];
    }
    if td > fd {
        let mid = (f.y + m.height + t.y) / 2.0;
        return [(f.mx, f.y + m.height), (f.mx, mid), (t.mx, mid), (t.mx, t.y)];
    }
    let (sx, ex) = (f.mx + m.width / 4.0, t.mx + m.width / 4.0);
    let (ey, c) = if td == fd {
        (t.y, t.y - LIFT)
    } else {
        (t.y + m.height, t.y + m.height + LIFT)
    };
    [(sx, f.y), (sx, f.y - LIFT), (ex, c), (ex, ey)]
}

fn map(w: &mut W<'_>, g: &Graph<'_>, b: &Value, m: &Metrics) {
    let span = |n: usize| num(n) * m.width + num(n.saturating_sub(1)) * m.gap;
    let width = g.rows.iter().map(|r| span(r.len())).fold(0.0, f64::max) + 2.0 * m.gutter;
    let mut boxes = HashMap::new();
    for (i, row) in g.rows.iter().enumerate() {
        for (n, id) in row.iter().enumerate() {
            let x = (width - span(row.len())) / 2.0 + num(n) * (m.width + m.gap);
            let y = TOP + num(i) * (m.height + m.row_gap);
            let mx = x + m.width / 2.0;
            let my = y + m.height / 2.0;
            boxes.insert(id.as_str(), Box { x, y, mx, my });
        }
    }
    let height = TOP + num(g.rows.len()) * (m.height + m.row_gap) - m.row_gap + 12.0;
    w.open("div", m.cls, &[("style", &format!("width:{width}px;height:{height}px"))]);
    let mut svg = format!("<svg width=\"{width}\" height=\"{height}\" aria-hidden=\"true\">");
    for l in &g.links {
        let (Some(f), Some(t)) = (boxes.get(l.from.as_str()), boxes.get(l.to.as_str())) else {
            continue;
        };
        let [s, c1, c2, e] = curve(g, l, *f, *t, m);
        let (cls, tip) = if l.cycle { ("dge bad", "dgh bad") } else { ("dge", "dgh") };
        let d = format!("M{} {}C{} {} {} {} {} {}", s.0, s.1, c1.0, c1.1, c2.0, c2.1, e.0, e.1);
        svg.push_str(&format!("<path d=\"{d}\" class=\"{cls}\"></path>"));
        head(&mut svg, e, c2, tip);
    }
    w.raw(&(svg + "</svg>"));
    for id in &g.ids {
        let p = boxes.get(id.as_str()).copied().unwrap_or(Box {
            x: 0.0,
            y: 0.0,
            mx: 0.0,
            my: 0.0,
        });
        node(w, g, b, id, p, m);
    }
    w.close("div");
}

fn node(w: &mut W<'_>, g: &Graph<'_>, b: &Value, id: &str, p: Box, m: &Metrics) {
    let n = g.nodes.get(id).copied();
    let field = |k: &str| n.and_then(|n| n.get(k)).filter(|v| !v.is_null());
    let name = field("label").map_or_else(|| id.to_string(), |l| shown(Some(l)));
    let chips: Vec<String> = field("chips")
        .and_then(Value::as_array)
        .map(|c| c.iter().map(|v| shown(Some(v))).collect())
        .unwrap_or_default();
    let look = field("look").and_then(Value::as_str);
    let (ghost, dim) = (look == Some("ghost"), look == Some("dim"));
    let cyc = g.links.iter().any(|l| l.cycle && (l.from == id || l.to == id));
    let picked = get(b, "selected") == Some(id);
    let tap = field("tap").is_some();
    let state = field("state").map_or_else(|| "idle".to_string(), |s| shown(Some(s)));
    let cls = format!(
        "dgn {state}{}{}{}{}",
        if ghost {
            " ghost"
        } else if dim {
            " dim"
        } else {
            ""
        },
        if cyc { " cyc" } else { "" },
        if picked { " picked" } else { "" },
        if tap { " tap" } else { "" }
    );
    let mut aria = vec![name.clone()];
    aria.extend(chips.iter().cloned());
    aria.extend(ghost.then(|| "outside the filter".to_string()));
    aria.extend((dim && !ghost).then(|| "done".to_string()));
    aria.extend(cyc.then(|| "in a cycle".to_string()));
    let aria = aria.join(", ");
    let style = format!("left:{}px;top:{}px;width:{}px;height:{}px", p.x, p.y, m.width, m.height);
    let mut at: Vec<(&str, &str)> = vec![("style", &style), ("title", &name)];
    if tap {
        at.extend([("tabindex", "0"), ("role", "button")]);
    }
    at.push(("aria-label", &aria));
    w.open("div", &cls, &at);
    w.el("span", if picked { "dgl as-picked-label" } else { "dgl" }, &name);
    if !chips.is_empty() {
        w.open("span", "dgk", &[]);
        for c in &chips {
            w.el("small", "", c);
        }
        w.close("span");
    }
    w.close("div");
}

pub(super) fn draw(w: &mut W<'_>, b: &Value) -> bool {
    let g = graph(b);
    if g.ids.is_empty() {
        return false;
    }
    w.open_block("div", "dg", b, &[]);
    if g.links.iter().any(|l| l.cycle) {
        w.el("div", "dgf", "Cycle");
    }
    map(w, &g, b, &WIDE);
    map(w, &g, b, &PHONE);
    w.close("div");
    true
}
