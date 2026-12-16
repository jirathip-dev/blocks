use std::collections::{BTreeMap, BTreeSet};

use blocks_core::{Act, Field, Fields, Keyboard, LineItem, LineKind, Lines, RowError, TextField, Tone};
use egui::style::StyleModifier;
use egui::{
    vec2, Align, Button, ComboBox, Id, Layout, Response, RichText, Sense, Stroke, StrokeKind, TextStyle, Ui, UiBuilder,
};
use serde_json::Value;

use crate::cx::{Cx, Draw};
use crate::{act, bidi, menu};

pub(super) const DRAW: Option<Draw<Lines>> = Some(draw);

#[derive(Clone, Default)]
struct Draft {
    base: Vec<LineItem>,
    rows: Vec<LineItem>,
    typed: BTreeMap<(String, String), String>,
    dirty: bool,
    open: BTreeSet<String>,
}

struct Row<'a> {
    i: usize,
    errors: &'a [RowError],
    widths: &'a [f32],
    narrow: bool,
    tail: bool,
    rm: bool,
    open: bool,
}

const NARROW: f32 = 560.0;
const INDENT: f32 = 16.0;

fn folds(b: &Lines, r: &LineItem) -> bool {
    !r.is_note() && (b.detail.as_ref().is_some_and(|d| !d.is_empty()) || r.blocks.as_ref().is_some_and(|x| !x.is_empty()))
}

fn extra(b: &Lines, rows: &[LineItem]) -> bool {
    rows.iter().any(|r| folds(b, r) || r.menu.as_ref().is_some_and(|m| !m.is_empty()))
}

fn tools(b: &Lines, rows: &[LineItem]) -> bool {
    b.adds.is_some() || extra(b, rows) || rows.iter().any(LineItem::is_note)
}

fn mark(errors: &[RowError], name: Option<&str>) -> Option<Tone> {
    let on: Vec<&RowError> = errors.iter().filter(|e| name.is_none() || e.name.as_deref() == name).collect();
    if on.iter().any(|e| e.holds()) {
        Some(Tone::Bad)
    } else {
        on.first().map(|_| Tone::Warn)
    }
}

fn drop(rows: &mut Vec<LineItem>, id: &str) {
    let mut gone = BTreeSet::from([id.to_owned()]);
    for r in rows.iter() {
        if r.parent.as_ref().is_some_and(|p| gone.contains(p)) {
            gone.insert(r.id.clone());
        }
    }
    rows.retain(|r| !gone.contains(&r.id));
}

fn note_field() -> Field {
    TextField::new("note").label("Note").into()
}

fn text(v: Option<&Value>) -> String {
    match v {
        Some(Value::String(s)) => s.clone(),
        Some(Value::Number(n)) => n.to_string(),
        Some(Value::Bool(b)) => b.to_string(),
        _ => String::new(),
    }
}

fn scale(b: &Lines) -> usize {
    usize::from(b.scale.unwrap_or(2))
}

fn summed(b: &Lines, x: &Field) -> bool {
    b.sum.iter().flatten().any(|s| s == x.name())
}

fn num(b: &Lines, x: &Field) -> bool {
    summed(b, x) || matches!(x, Field::Text(t) if t.keyboard == Some(Keyboard::Number))
}

fn locked(b: &Lines, x: &Field) -> bool {
    x.locked() || b.calc.as_ref().is_some_and(|c| c.contains_key(x.name()))
}

fn shown(b: &Lines, r: &LineItem, x: &Field) -> String {
    let v = text(Some(&b.cell(r, x.name())));
    match Lines::minor(&v, scale(b)) {
        Some(m) if summed(b, x) => Lines::money(m, scale(b)),
        _ if v.is_empty() => "—".into(),
        _ => v,
    }
}

fn total(b: &Lines, rows: &[LineItem], name: &str) -> i128 {
    let each = rows.iter().filter(|r| !r.is_note()).map(|r| text(Some(&b.cell(r, name))));
    each.filter_map(|v| Lines::minor(&v, scale(b))).sum()
}

fn sent(b: &Lines, rows: &[LineItem]) -> Fields {
    let blank = |v: Value| if v.is_null() { Value::from("") } else { v };
    let all = b.columns.iter().chain(b.detail.iter().flatten());
    let row = |r: &LineItem| LineItem {
        id: r.id.clone(),
        parent: r.parent.clone(),
        kind: r.is_note().then_some(LineKind::Note),
        values: if r.is_note() {
            Fields::from_iter([("note".to_owned(), blank(r.values.get("note").cloned().unwrap_or_default()))])
        } else {
            all.clone().map(|x| (x.name().to_owned(), blank(b.cell(r, x.name())))).collect()
        },
        ..LineItem::default()
    };
    let all: Vec<LineItem> = rows.iter().map(row).collect();
    Fields::from_iter([(b.name.clone(), serde_json::to_value(all).unwrap_or_default())])
}

fn widths(b: &Lines, rows: &[LineItem], ui: &Ui) -> Vec<f32> {
    let font = TextStyle::Body.resolve(ui.style());
    let ch = ui.fonts_mut(|f| f.glyph_width(&font, '0'));
    let gap = ui.spacing().item_spacing.x;
    let x = ui.spacing().interact_size.y;
    let fixed = |x: &Field| match (summed(b, x), num(b, x)) {
        (true, _) => Some(14.0 * ch),
        (_, true) => Some(10.0 * ch),
        _ => None,
    };
    let fr = |x: &Field| if matches!(x, Field::Picker(_)) { 1.4 } else { 2.0 };
    let button = x + 2.0 * ui.spacing().button_padding.x;
    let end = if extra(b, rows) { 3.0 * button + 2.0 * gap } else { x };
    let tail = if tools(b, rows) { end + gap } else { 0.0 };
    let n = f32::from(u16::try_from(b.columns.len()).unwrap_or(u16::MAX));
    let taken: f32 = 3.0 * ch + tail + gap * n + b.columns.iter().filter_map(fixed).sum::<f32>();
    let parts: f32 = b.columns.iter().filter(|x| fixed(x).is_none()).map(fr).sum();
    let all = ui.available_width();
    if all < NARROW {
        return [0.0].into_iter().chain(b.columns.iter().map(|_| all)).chain([end]).collect();
    }
    let left = (all - taken).max(0.0);
    let mut out = vec![3.0 * ch];
    out.extend(b.columns.iter().map(|x| fixed(x).unwrap_or_else(|| (left * fr(x) / parts.max(1.0)).max(6.0 * ch))));
    out.push(end);
    out
}

fn at<R>(ui: &mut Ui, w: f32, end: bool, add: impl FnOnce(&mut Ui) -> R) -> R {
    let layout = if end { Layout::right_to_left(Align::Center) } else { Layout::left_to_right(Align::Center) };
    let (rect, _) = ui.allocate_exact_size(vec2(w, ui.spacing().interact_size.y), Sense::hover());
    let mut cell = ui.new_child(UiBuilder::new().max_rect(rect).layout(layout));
    cell.set_clip_rect(rect.intersect(ui.clip_rect()));
    add(&mut cell)
}

fn named(ui: &Ui, r: &Response, name: String) {
    ui.ctx().accesskit_node_builder(r.id, |n| n.set_label(name));
}

fn draw(b: &Lines, ui: &mut Ui, cx: &mut Cx<'_>) {
    let id = ui.scope_id().with("lines");
    let mut d: Draft = ui.data_mut(|m| m.get_temp(id)).unwrap_or_default();
    if d.base != b.items {
        let open = b.items.iter().filter(|r| r.open == Some(true)).map(|r| r.id.clone()).collect();
        d = Draft { base: b.items.clone(), rows: b.items.clone(), open, ..Draft::default() };
    }
    if let Some(a) = &b.action {
        cx.rec.action(a);
    }
    let widths = widths(b, &d.rows, ui);
    let narrow = ui.available_width() < NARROW;
    if !narrow {
        head(b, &widths, ui, cx);
    }
    let tail = tools(b, &d.rows);
    if d.rows.is_empty() {
        bidi::para(ui, RichText::new(b.empty.as_deref().unwrap_or("no lines yet")).color(cx.look.mute(ui)));
    }
    let mut check = rows(b, &mut d, (&widths, narrow, tail), id, ui, cx);
    let errors = errors(b, &d.rows);
    for e in errors.iter().filter(|e| e.row.is_none()) {
        said(e, ui, cx);
    }
    if let Some(add) = &b.adds {
        let room = b.max.is_none_or(|m| u32::try_from(d.rows.len()).is_ok_and(|n| n < m));
        if ui.add_enabled(cx.on && room, Button::new(bidi::text(ui, add.as_str()))).clicked() {
            let mut n = d.rows.len() + 1;
            while d.rows.iter().any(|r| r.id == format!("new-{n}")) {
                n += 1;
            }
            d.rows.push(LineItem { id: format!("new-{n}"), ..LineItem::default() });
            check = true;
        }
    }
    let out = foot(b, &d.rows, (&widths, narrow, tail), ui, cx);
    if let Some(a) = b.action.as_deref().filter(|a| check && cx.act_on(Some(a))) {
        act::send(cx, a, sent(b, &d.rows));
    }
    if let Some(a) = &b.autosave {
        super::save::save(a, sent(b, &d.rows), ui, cx);
    }
    submit(b, &d.rows, &errors, out, ui, cx);
    ui.data_mut(|m| m.insert_temp(id, d));
}

fn said(e: &RowError, ui: &mut Ui, cx: &Cx<'_>) {
    if e.message.is_empty() {
        return;
    }
    let tone = if e.holds() { Tone::Bad } else { Tone::Warn };
    bidi::para(ui, RichText::new(&e.message).color(cx.look.tone(ui, Some(&tone))));
}

fn errors(b: &Lines, rows: &[LineItem]) -> Vec<RowError> {
    let live = |e: &&RowError| e.row.as_ref().is_none_or(|r| rows.iter().any(|x| &x.id == r));
    b.errors.iter().flatten().filter(live).cloned().collect()
}

fn head(b: &Lines, widths: &[f32], ui: &mut Ui, cx: &Cx<'_>) {
    let look = cx.look;
    ui.horizontal(|ui| {
        let mut w = widths.iter().copied();
        at(ui, w.next().unwrap_or_default(), false, |_| ());
        for x in &b.columns {
            let label = RichText::new(x.label()).strong().color(look.mute(ui));
            at(ui, w.next().unwrap_or_default(), num(b, x), |ui| bidi::label(ui, label));
        }
    });
}

#[derive(Default)]
struct Tail {
    gone: bool,
    flip: bool,
    check: bool,
}

fn rows(
    b: &Lines,
    d: &mut Draft,
    (widths, narrow, tail): (&[f32], bool, bool),
    id: Id,
    ui: &mut Ui,
    cx: &mut Cx<'_>,
) -> bool {
    let errs = errors(b, &d.rows);
    let (n, mut check, mut gone, mut flip) = (d.rows.len(), false, None, None);
    let few = n <= usize::try_from(b.min.unwrap_or(0)).unwrap_or(usize::MAX);
    let rm = b.adds.is_some() && cx.on && !few;
    let Draft { rows, typed, dirty, open, .. } = d;
    for (i, r) in rows.iter_mut().enumerate() {
        let mine: Vec<RowError> = errs.iter().filter(|e| e.row.as_ref() == Some(&r.id)).cloned().collect();
        let row = Row { i, errors: &mine, widths, narrow, tail, rm, open: open.contains(&r.id) };
        let t = ui.push_id(id.with(&r.id), |ui| one(b, r, &row, (typed, dirty), ui, cx)).inner;
        check |= t.check;
        if t.gone {
            gone = Some(r.id.clone());
        }
        if t.flip {
            flip = Some(r.id.clone());
        }
    }
    if let Some(f) = flip {
        if !open.remove(&f) {
            open.insert(f);
        }
    }
    if let Some(g) = gone {
        drop(rows, &g);
        check = true;
    }
    check
}

fn one(
    b: &Lines,
    r: &mut LineItem,
    row: &Row<'_>,
    (typed, dirty): (&mut BTreeMap<(String, String), String>, &mut bool),
    ui: &mut Ui,
    cx: &mut Cx<'_>,
) -> Tail {
    let mut t = Tail::default();
    let sub = r.parent.is_some();
    let mut body = |ui: &mut Ui, cx: &mut Cx<'_>, t: &mut Tail| {
        if row.narrow {
            ui.horizontal(|ui| {
                bidi::label(ui, RichText::new(format!("line {}", row.i + 1)).color(cx.look.mute(ui)));
                if row.tail {
                    *t = tools_at(b, r, (row.i, row.open, row.rm), ui, cx);
                }
            });
            t.check |= cells(b, r, row, (typed, dirty), ui, cx);
            return;
        }
        ui.horizontal(|ui| {
            if sub {
                ui.add_space(INDENT);
            }
            let check = cells(b, r, row, (typed, dirty), ui, cx);
            if row.tail {
                *t = tools_at(b, r, (row.i, row.open, row.rm), ui, cx);
            }
            t.check |= check;
        });
    };
    if sub && row.narrow {
        ui.indent("sub", |ui| body(ui, cx, &mut t));
    } else {
        body(ui, cx, &mut t);
    }
    for e in row.errors {
        said(e, ui, cx);
    }
    if folds(b, r) && row.open {
        t.check |= detail(b, r, row, (typed, dirty), ui, cx);
    }
    t
}

fn cells(
    b: &Lines,
    r: &mut LineItem,
    row: &Row<'_>,
    typed: (&mut BTreeMap<(String, String), String>, &mut bool),
    ui: &mut Ui,
    cx: &mut Cx<'_>,
) -> bool {
    if !r.is_note() {
        return line(b, r, row, typed, ui, cx);
    }
    let look = cx.look;
    let mut w = row.widths.iter().copied();
    let first = w.next().unwrap_or_default();
    if !row.narrow {
        at(ui, first, false, |ui| bidi::label(ui, RichText::new((row.i + 1).to_string()).color(look.mute(ui))));
    }
    let gap = ui.spacing().item_spacing.x;
    let span = w.take(b.columns.len()).map(|x| x + gap).sum::<f32>() - gap;
    let x = note_field();
    let width = if row.narrow { ui.available_width() } else { span.max(0.0) };
    let (typed, dirty) = typed;
    at(ui, width, false, |ui| {
        bidi::label(ui, RichText::new("Note").strong().color(look.mute(ui)));
        let resp = typing(b, r, &x, typed, cx.on, ui);
        named(ui, &resp, format!("Note, line {}", row.i + 1));
        cx.rec.field(&format!("{}.{}.note", b.name, row.i), resp.rect, cx.on);
        *dirty |= resp.changed();
        resp.lost_focus() && std::mem::take(dirty)
    })
}

fn tools_at(b: &Lines, r: &LineItem, (i, open, rm): (usize, bool, bool), ui: &mut Ui, cx: &mut Cx<'_>) -> Tail {
    let mut t = Tail::default();
    if folds(b, r) {
        let c = ui.add_enabled(cx.on, Button::new(bidi::text(ui, if open { "▾" } else { "▸" })));
        let name = format!("details, line {}", i + 1);
        ui.ctx().accesskit_node_builder(c.id, |n| {
            n.set_label(name);
            n.set_expanded(open);
        });
        t.flip = c.clicked();
    }
    let acts: Vec<Act> = r
        .menu
        .iter()
        .flatten()
        .map(|a| {
            let mut a = a.clone();
            a.values.get_or_insert_with(Fields::new).insert("row".into(), r.id.clone().into());
            a
        })
        .collect();
    let more = format!("More, line {}", i + 1);
    let dots = Button::new(bidi::text(ui, "⋯"));
    menu::acts(ui, cx, &format!("row-{}", r.id), dots, Some(&more), &acts);
    if b.adds.is_some() {
        t.gone = remove(i, rm, ui);
    }
    t
}

fn detail(
    b: &Lines,
    r: &mut LineItem,
    row: &Row<'_>,
    (typed, dirty): (&mut BTreeMap<(String, String), String>, &mut bool),
    ui: &mut Ui,
    cx: &mut Cx<'_>,
) -> bool {
    let mut check = false;
    let look = cx.look;
    ui.indent("detail", |ui| {
        for x in b.detail.iter().flatten() {
            bidi::label(ui, RichText::new(x.label()).color(look.mute(ui)));
            let width = ui.available_width();
            check |= cell(b, r, x, row, width, (typed, dirty), ui, cx);
        }
        cx.blocks(ui, r.blocks.as_deref().unwrap_or_default());
    });
    check
}

fn remove(i: usize, on: bool, ui: &mut Ui) -> bool {
    let r = ui.add_enabled(on, Button::new(bidi::text(ui, "×")));
    named(ui, &r, format!("remove line {}", i + 1));
    r.clicked()
}

fn line(
    b: &Lines,
    r: &mut LineItem,
    row: &Row<'_>,
    (typed, dirty): (&mut BTreeMap<(String, String), String>, &mut bool),
    ui: &mut Ui,
    cx: &mut Cx<'_>,
) -> bool {
    let look = cx.look;
    let mut w = row.widths.iter().copied();
    let no = RichText::new((row.i + 1).to_string()).color(look.mute(ui));
    let first = w.next().unwrap_or_default();
    if !row.narrow {
        at(ui, first, false, |ui| bidi::label(ui, no));
    }
    let mut check = false;
    for (j, x) in b.columns.iter().enumerate() {
        let mut width = w.next().unwrap_or_default();
        if row.narrow {
            bidi::label(ui, RichText::new(x.label()).color(look.mute(ui)));
            width = ui.available_width();
        } else if j == 0 && r.parent.is_some() {
            width = (width - INDENT).max(0.0);
        }
        check |= cell(b, r, x, row, width, (typed, dirty), ui, cx);
    }
    check
}

#[allow(clippy::too_many_arguments, reason = "a cell needs its row, column, width and the draft's typed buffers")]
fn cell(
    b: &Lines,
    r: &mut LineItem,
    x: &Field,
    row: &Row<'_>,
    width: f32,
    (typed, dirty): (&mut BTreeMap<(String, String), String>, &mut bool),
    ui: &mut Ui,
    cx: &mut Cx<'_>,
) -> bool {
    let look = cx.look;
    let end = num(b, x);
    let tone = mark(row.errors, Some(x.name()));
    if locked(b, x) {
        let v = RichText::new(shown(b, r, x)).color(look.fg(ui));
        at(ui, width, end, |ui| {
            if let Some(t) = &tone {
                let s = Stroke::new(1.0, look.tone(ui, Some(t)));
                ui.painter().rect_stroke(ui.max_rect(), 0.0, s, StrokeKind::Inside);
            }
            bidi::label(ui, v);
        });
        return false;
    }
    let name = format!("{}, line {}", x.label(), row.i + 1);
    let key = format!("{}.{}.{}", b.name, row.i, x.name());
    at(ui, width, end, |ui| {
        if let Some(t) = &tone {
            let s = Stroke::new(1.0, look.tone(ui, Some(t)));
            let v = &mut ui.visuals_mut().widgets;
            (v.inactive.bg_stroke, v.hovered.bg_stroke) = (s, s);
        }
        if let Field::Picker(p) = x {
            pick(r, x, p.options.as_deref().unwrap_or_default(), name, ui, cx)
        } else {
            let resp = typing(b, r, x, typed, cx.on, ui);
            named(ui, &resp, name);
            cx.rec.field(&key, resp.rect, cx.on);
            *dirty |= resp.changed();
            resp.lost_focus() && std::mem::take(dirty)
        }
    })
}

fn pick(r: &mut LineItem, x: &Field, options: &[String], name: String, ui: &mut Ui, cx: &Cx<'_>) -> bool {
    let was = text(r.values.get(x.name()));
    let mut v = was.clone();
    let say = |o: &str| if o.is_empty() { "choose…".to_owned() } else { o.to_owned() };
    let shown = ui.add_enabled_ui(cx.on, |ui| {
        let c = ComboBox::from_id_salt(("pick", &r.id, x.name()))
            .width(ui.available_width() - ui.spacing().icon_width - ui.spacing().button_padding.x * 2.0)
            .selected_text(bidi::text(ui, say(&was)))
            .popup_style(StyleModifier::from(ui.style().as_ref().clone()));
        c.show_ui(ui, |ui| {
            for o in std::iter::once("").chain(options.iter().map(String::as_str)) {
                let t = bidi::text(ui, say(o));
                ui.selectable_value(&mut v, o.to_owned(), t);
            }
        })
    });
    named(ui, &shown.inner.response, name);
    if v == was {
        return false;
    }
    r.values.insert(x.name().into(), Value::from(v));
    true
}

fn typing(
    b: &Lines,
    r: &mut LineItem,
    x: &Field,
    typed: &mut BTreeMap<(String, String), String>,
    on: bool,
    ui: &mut Ui,
) -> Response {
    let raw = text(r.values.get(x.name()));
    let first = match Lines::minor(&raw, scale(b)) {
        Some(m) if summed(b, x) => Lines::money(m, scale(b)),
        _ => raw,
    };
    let buf = typed.entry((r.id.clone(), x.name().to_owned())).or_insert(first);
    let hint = match x {
        Field::Text(t) => t.placeholder.as_deref(),
        Field::Search(t) => t.placeholder.as_deref(),
        _ => None,
    };
    let hint = bidi::text(ui, hint.unwrap_or_default());
    let wide = ui.available_width() - ui.spacing().item_spacing.x;
    let resp = bidi::edit(ui, buf, on, |e| e.hint_text(hint).desired_width(wide));
    if resp.changed() {
        r.values.insert(x.name().into(), Value::from(buf.as_str()));
    }
    resp
}

fn foot(b: &Lines, rows: &[LineItem], (widths, narrow, _): (&[f32], bool, bool), ui: &mut Ui, cx: &Cx<'_>) -> bool {
    let look = cx.look;
    if narrow {
        for x in b.columns.iter().filter(|x| summed(b, x)) {
            let words = format!("{}  {}", x.label(), Lines::money(total(b, rows, x.name()), scale(b)));
            bidi::para(ui, RichText::new(words).strong().color(look.fg(ui)));
        }
    } else if b.sum.as_ref().is_some_and(|s| !s.is_empty()) {
        ui.horizontal(|ui| {
            let mut w = widths.iter().copied();
            at(ui, w.next().unwrap_or_default(), false, |_| ());
            let mut said = false;
            for x in &b.columns {
                let width = w.next().unwrap_or_default();
                let words = if summed(b, x) {
                    format!("{}  {}", x.label(), Lines::money(total(b, rows, x.name()), scale(b)))
                } else if said {
                    String::new()
                } else {
                    said = true;
                    "total".into()
                };
                let t = RichText::new(words).strong().color(look.fg(ui));
                at(ui, width, summed(b, x), |ui| bidi::label(ui, t));
            }
        });
    }
    let Some([dr, cr]) = &b.balance else { return false };
    let lower = |n: &str| b.columns.iter().find(|x| x.name() == n).map_or(n, Field::label).to_lowercase();
    let gap = total(b, rows, dr) - total(b, rows, cr);
    let (say, tone) = if gap == 0 {
        (format!("balanced · {} = {}", lower(dr), lower(cr)), Tone::Ok)
    } else {
        let short = if gap > 0 { lower(cr) } else { lower(dr) };
        let by = Lines::money(gap.abs(), scale(b));
        (format!("out of balance · {short} short by {by}"), Tone::Bad)
    };
    bidi::para(ui, RichText::new(say).color(look.tone(ui, Some(&tone))));
    gap != 0
}

fn submit(b: &Lines, rows: &[LineItem], errors: &[RowError], out: bool, ui: &mut Ui, cx: &mut Cx<'_>) {
    let Some(s) = &b.submit else { return };
    let holding: Vec<&RowError> = errors.iter().filter(|e| e.holds()).collect();
    let mut bad: Vec<&String> = holding.iter().filter_map(|e| e.row.as_ref()).collect();
    bad.sort();
    bad.dedup();
    let note = Lines::hold(bad.len(), !holding.is_empty(), out);
    ui.horizontal_wrapped(|ui| {
        if !note.is_empty() {
            let say = format!("{note} to {}", s.label);
            bidi::label(ui, RichText::new(say).color(cx.look.mute(ui)));
        }
        let on = cx.on && note.is_empty() && s.off != Some(true);
        let me = cx.me;
        if act::press_as(ui, cx, me, on, Some(&s.action), Button::new(bidi::text(ui, s.label.as_str()))) {
            let mut all = s.values.clone().unwrap_or_default();
            all.extend(sent(b, rows));
            act::send(cx, &s.action, all);
        }
    });
}
