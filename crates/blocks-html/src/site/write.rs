use serde::Deserialize;
use serde_json::{Map, Value};

use blocks_core::behave::{at_start, View};
use blocks_core::tree::{a11y, VARIANTS};
use blocks_core::{Block, Locale};

pub(crate) fn esc(s: &str) -> String {
    let mut out = String::with_capacity(s.len());
    esc_into(&mut out, s);
    out
}

fn esc_into(out: &mut String, s: &str) {
    let mut rest = s;
    while let Some(at) = rest
        .bytes()
        .position(|b| matches!(b, b'&' | b'<' | b'>' | b'"' | b'\''))
    {
        let (plain, from) = rest.split_at(at);
        out.push_str(plain);
        let mut c = from.chars();
        out.push_str(match c.next() {
            Some('&') => "&#38;",
            Some('<') => "&#60;",
            Some('>') => "&#62;",
            Some('"') => "&#34;",
            _ => "&#39;",
        });
        rest = c.as_str();
    }
    out.push_str(rest);
}

pub(crate) fn get<'v>(v: &'v Value, k: &str) -> Option<&'v str> {
    v.get(k).and_then(Value::as_str)
}

pub(crate) fn link<'v>(v: &'v Value, k: &str) -> Option<&'v str> {
    get(v, k).filter(|u| blocks_core::linkable(u))
}

pub(crate) fn list<'v>(v: &'v Value, k: &str) -> &'v [Value] {
    v.get(k).and_then(Value::as_array).map_or(&[], Vec::as_slice)
}

pub(crate) fn shown(v: Option<&Value>) -> String {
    match v {
        Some(Value::String(s)) => s.clone(),
        Some(Value::Number(n)) => n.to_string(),
        Some(Value::Bool(b)) => b.to_string(),
        _ => String::new(),
    }
}

pub(crate) fn on(v: &Value, k: &str) -> bool {
    v.get(k).and_then(Value::as_bool).unwrap_or(false)
}

pub(crate) fn sends(t: Option<&Value>) -> Option<&str> {
    t.filter(|t| ["url", "open", "sheet"].iter().all(|k| get(t, k).is_none()))
        .and_then(|t| get(t, "action"))
}

pub(crate) enum Pic {
    Empty,
    Src(String),
    Icon(String, bool),
}

pub(crate) enum Go {
    Url(String),
    Open(String),
    Post(String, String),
    Sheet(String),
    Copy(String),
    Stay,
}

pub(crate) struct W<'a> {
    pub(crate) view: View,
    pub(crate) thai: bool,
    pub(crate) locale: Locale,
    pub(super) out: String,
    pub(super) forms: String,
    pub(crate) multipart: bool,
    pub(crate) listed: bool,
    pub(crate) tile: Option<String>,
    pub(crate) label: &'static str,
    pub(crate) off: Vec<String>,
    pub(crate) pic: Option<Pic>,
    pub(crate) kbd: Vec<String>,
    pub(crate) viewed: Vec<Value>,
    pub(crate) at: Option<String>,
    pub(crate) source_idx: usize,
    n: u32,
    screen: String,
    action: &'a str,
}

impl<'a> W<'a> {
    pub(super) fn new(root: &Value, action: &'a str) -> Self {
        let screen = shown(root.get("id"));
        Self {
            view: at_start(root),
            thai: false,
            locale: root
                .get("locale")
                .and_then(|l| Locale::deserialize(l).ok())
                .unwrap_or_default(),
            out: String::new(),
            forms: String::new(),
            multipart: false,
            listed: false,
            tile: None,
            label: "",
            off: Vec::new(),
            pic: None,
            kbd: Vec::new(),
            viewed: Vec::new(),
            at: get(root, "at").map(str::to_owned),
            source_idx: 0,
            n: 0,
            screen,
            action,
        }
    }

    pub(crate) fn seq(&mut self) -> u32 {
        self.n += 1;
        self.n
    }

    pub(crate) fn raw(&mut self, s: &str) {
        self.out.push_str(s);
    }

    pub(crate) fn text(&mut self, s: &str) {
        esc_into(&mut self.out, s);
    }

    pub(crate) fn open(&mut self, tag: &str, cls: &str, attrs: &[(&str, &str)]) {
        self.out.push('<');
        self.out.push_str(tag);
        let cls = [("class", cls)];
        for (k, v) in cls.iter().filter(|(_, c)| !c.is_empty()).chain(attrs) {
            self.out.push(' ');
            self.out.push_str(k);
            self.out.push_str("=\"");
            esc_into(&mut self.out, v);
            self.out.push('"');
        }
        self.out.push('>');
    }

    pub(crate) fn close(&mut self, tag: &str) {
        self.out.push_str("</");
        self.out.push_str(tag);
        self.out.push('>');
    }

    pub(crate) fn el(&mut self, tag: &str, cls: &str, text: &str) {
        self.open(tag, cls, &[]);
        self.text(text);
        self.close(tag);
    }

    pub(crate) fn open_block(&mut self, tag: &str, cls: &str, b: &Value, attrs: &[(&str, &str)]) {
        let t = get(b, "type").unwrap_or_default();
        let core = Block::KINDS.contains(&t);
        let classes = format!("{cls} b{} b-{t}", if core { "" } else { " b-app" });
        let id = b.get("id").filter(|v| !v.is_null()).map(|v| shown(Some(v)));
        let variant = VARIANTS
            .iter()
            .find(|(k, _)| core && *k == t)
            .and_then(|(_, f)| b.get(*f).filter(|v| !v.is_null()))
            .map(|v| shown(Some(v)));
        let mut all: Vec<(&str, &str)> = vec![("data-block", t)];
        all.extend(id.as_deref().map(|i| ("data-id", i)));
        all.extend(variant.as_deref().map(|v| ("data-variant", v)));
        all.extend(get(b, "tone").map(|v| ("data-tone", v)));
        if id.as_ref().is_some_and(|i| self.view.hidden.contains(i)) {
            all.push(("hidden", ""));
        }
        if id.as_ref().is_some_and(|i| self.off.contains(i)) {
            all.push(("data-pane", "off"));
        }
        let (role, name) = a11y(b);
        all.extend(attrs.iter().filter(|(k, _)| !["role", "aria-label"].contains(k)));
        all.extend([("role", role), ("aria-label", name.as_ref())]);
        self.open(tag, classes.trim_start(), &all);
    }

    pub(crate) fn id(&mut self, prefix: &str) -> String {
        self.n += 1;
        format!("b-{prefix}{}", self.n)
    }

    pub(crate) fn post(&mut self, block: Option<&Value>, action: &str, values: &Map<String, Value>) -> String {
        let id = self.id("f");
        let block = shown(block);
        let mut f = format!(
            "<form id=\"{id}\" method=\"post\"{} action=\"{}\" hidden>",
            if self.multipart {
                " enctype=\"multipart/form-data\""
            } else {
                ""
            },
            esc(self.action)
        );
        let fixed = [
            ("_screen", self.screen.as_str()),
            ("_block", &block),
            ("_action", action),
        ];
        let rest: Vec<(&str, String)> = values
            .iter()
            .map(|(k, v)| {
                (
                    k.as_str(),
                    if v.is_object() || v.is_array() {
                        v.to_string()
                    } else {
                        shown(Some(v))
                    },
                )
            })
            .collect();
        for (k, v) in fixed.into_iter().chain(rest.iter().map(|(k, v)| (*k, v.as_str()))) {
            f.push_str(&format!(
                "<input type=\"hidden\" name=\"{}\" value=\"{}\">",
                esc(k),
                esc(v)
            ));
        }
        self.forms.push_str(&f);
        self.forms.push_str("</form>");
        id
    }

    pub(crate) fn part(&mut self) -> &'static str {
        match std::mem::take(&mut self.label) {
            "" => "as-button-label",
            p => p,
        }
    }

    pub(crate) fn btn(&mut self, label: &str, cls: &str, go: &Go, attrs: &[(&str, &str)], hook: Option<&Value>) {
        let mut all: Vec<(&str, &str)> = attrs.to_vec();
        let a = go_attrs(go, &mut all);
        let hint = hook.and_then(|b| get(b, "hint"));
        if let Some(t) = hint {
            all.push(("aria-description", t));
        }
        let mut keys = std::mem::take(&mut self.kbd);
        if keys.is_empty() {
            if let Some(b) = hook {
                keys = kbd_list(b);
            }
        }
        let shortcuts = if keys.is_empty() {
            None
        } else {
            Some(blocks_core::kbd_aria_shortcuts(&keys, true))
        };
        if let Some(s) = shortcuts.as_deref() {
            if !all.iter().any(|(k, _)| *k == "aria-keyshortcuts") {
                all.push(("aria-keyshortcuts", s));
            }
        }
        if !all.iter().any(|(k, _)| *k == "aria-pressed") {
            if let Some(on) = hook.and_then(|b| b.get("pressed")).and_then(Value::as_bool) {
                all.push(("aria-pressed", if on { "true" } else { "false" }));
            }
        }
        self.hook_icon(hook);
        let (tag, cls) = if a {
            ("a", format!("btn {cls}").trim_end().to_string())
        } else {
            ("button", cls.to_string())
        };
        match hook {
            Some(b) => self.open_block(tag, &cls, b, &all),
            None => self.open(tag, &cls, &all),
        }
        let icon = self.btn_pic();
        let part = self.part();
        if !icon {
            self.el("span", part, label);
            if !keys.is_empty() {
                kbds_html(self, &keys, true, None);
            }
        }
        if let Some(t) = hint {
            self.open("small", "b-hint", &[("aria-hidden", "true")]);
            self.text(t);
            self.close("small");
        }
        self.close(tag);
    }

    fn hook_icon(&mut self, hook: Option<&Value>) {
        if self.pic.is_none() {
            if let Some(svg) = hook
                .and_then(|b| get(b, "icon"))
                .and_then(blocks_core::theme::icon)
                .map(|i| i.svg("b-ic-btn"))
            {
                self.pic = Some(Pic::Icon(svg, false));
            }
        }
    }

    fn btn_pic(&mut self) -> bool {
        match self.pic.take() {
            Some(Pic::Src(src)) => {
                self.open(
                    "img",
                    "pic",
                    &[("src", &src), ("alt", ""), ("aria-hidden", "true"), ("loading", "lazy")],
                );
                false
            }
            Some(Pic::Empty) => {
                self.open("span", "pic", &[("aria-hidden", "true")]);
                self.close("span");
                false
            }
            Some(Pic::Icon(svg, alone)) => {
                self.raw(&svg);
                alone
            }
            None => false,
        }
    }

    pub(crate) fn submit(
        &mut self,
        label: &str,
        cls: &str,
        b: Option<&Value>,
        action: &str,
        v: &Map<String, Value>,
        at: &[(&str, &str)],
    ) {
        let go = if action.is_empty() {
            Go::Stay
        } else {
            Go::Post(self.post(b, action, v), action.into())
        };
        self.btn(label, cls, &go, at, None);
    }

    pub(crate) fn option(&mut self, value: &str, text: &str, on: bool) {
        let at = [("value", value), ("selected", "")];
        self.open("option", "", if on { &at } else { &at[..1] });
        self.text(text);
        self.close("option");
    }

    pub(crate) fn tap(&mut self, tap: Option<&Value>, block: Option<&Value>) -> Go {
        let Some(t) = tap else { return Go::Stay };
        if let Some(u) = link(t, "url") {
            return Go::Url(u.into());
        }
        if let Some(o) = link(t, "open") {
            return Go::Open(o.into());
        }
        if let Some(s) = get(t, "sheet") {
            return Go::Sheet(s.into());
        }
        if let Some(c) = get(t, "copy") {
            return Go::Copy(c.into());
        }
        match get(t, "action") {
            Some(a) => Go::Post(self.post(block, a, &fields(&[t.get("values")])), a.into()),
            None => Go::Stay,
        }
    }

    pub(crate) fn act(&mut self, a: &Value, cls: &str, block: Option<&Value>, at: &[(&str, &str)]) {
        let go = match (a.get("tap"), get(a, "action")) {
            (Some(t), _) => self.tap(Some(t), block),
            (None, Some(x)) => Go::Post(self.post(block, x, &fields(&[a.get("values")])), x.into()),
            (None, None) => Go::Stay,
        };
        let mut all = at.to_vec();
        if blocks_core::behave::sends(a).is_some_and(|k| self.view.acts.contains(k)) {
            all.push(("disabled", ""));
        }
        if let Some(on) = a.get("pressed").and_then(Value::as_bool) {
            all.push(("aria-pressed", if on { "true" } else { "false" }));
        }
        self.kbd = kbd_list(a);
        self.btn(&shown(a.get("label")), cls, &go, &all, None);
    }

    pub(crate) fn screen(&self) -> &str {
        &self.screen
    }

    pub(crate) fn next_id(&mut self) -> u32 {
        self.n += 1;
        self.n
    }
}

pub(crate) fn kbd_list(v: &Value) -> Vec<String> {
    v.get("kbd")
        .and_then(Value::as_array)
        .map(|arr| {
            arr.iter()
                .filter_map(Value::as_str)
                .filter(|s| !s.trim().is_empty())
                .map(str::to_owned)
                .collect()
        })
        .unwrap_or_default()
}

pub(crate) fn kbds_html(w: &mut W<'_>, keys: &[String], hidden: bool, prose_label: Option<&str>) {
    if keys.is_empty() {
        return;
    }
    if hidden {
        w.open("span", "b-kbds", &[("aria-hidden", "true")]);
    } else {
        let label = prose_label
            .filter(|s| !s.is_empty())
            .map_or_else(|| blocks_core::kbd_aria_label(keys, true), str::to_owned);
        w.open("span", "b-kbds", &[("aria-label", label.as_str())]);
    }
    for k in keys {
        w.el("kbd", "b-kbd", blocks_core::kbd_resolve(k, true));
    }
    w.close("span");
}

pub(crate) fn one(k: &str, v: Option<&Value>) -> Value {
    Value::Object(Map::from_iter([(k.into(), v.cloned().unwrap_or(Value::Null))]))
}

pub(crate) fn fields(all: &[Option<&Value>]) -> Map<String, Value> {
    let mut m = Map::new();
    for o in all.iter().flatten().filter_map(|v| v.as_object()) {
        m.extend(o.clone());
    }
    m
}

pub(crate) fn toned(v: Option<&Value>) -> (String, String) {
    match v {
        Some(o @ Value::Object(_)) => (shown(o.get("text")), shown(o.get("tone"))),
        v => (shown(v), String::new()),
    }
}

pub(crate) fn ticked(w: &mut W<'_>, tag: &str, cls: &str, v: Option<&Value>) {
    ticked_at(w, tag, cls, &[], v);
}

pub(crate) fn ticked_at(w: &mut W<'_>, tag: &str, cls: &str, at: &[(&str, &str)], v: Option<&Value>) {
    w.open(tag, cls, at);
    tick_text(w, v);
    w.close(tag);
}

pub(crate) fn custom_tone(tone: &str) -> Option<&str> {
    blocks_core::theme::ToneName::try_from(tone.to_owned())
        .ok()
        .map(|_| tone)
}

pub(crate) fn tone_var(tone: &str, fallback: Option<&str>) -> Option<String> {
    let name = custom_tone(tone)?;
    Some(match fallback {
        Some(fb) => format!("var(--tone-{name},{fb})"),
        None => format!("var(--tone-{name})"),
    })
}

pub(crate) fn tone_style(var: &str, tone: &str, fallback: Option<&str>) -> Option<String> {
    tone_var(tone, fallback).map(|v| format!("{var}:{v}"))
}

fn tick_text(w: &mut W<'_>, v: Option<&Value>) {
    match v {
        Some(t) if t.get("since").is_some() || t.get("until").is_some() => {
            let label = shown(t.get("label")).replace("{}", "").replace("{rel}", "");
            w.open("span", "", &[("data-tick", &t.to_string())]);
            w.text(label.trim());
            w.close("span");
        }
        Some(t) if t.get("get").is_some() => {
            let key = shown(t.get("get"));
            let text = w.view.values.get(&key).cloned().unwrap_or_default();
            w.open("span", "", &[("data-get", &key)]);
            w.text(&text);
            w.close("span");
        }
        v => w.text(&shown(v)),
    }
}

pub(crate) fn badge(w: &mut W<'_>, cls: &str, v: Option<&Value>) {
    if let Some(b) = v.filter(|v| !v.is_null()) {
        w.raw(" ");
        badge_inline(w, cls, b, &[]);
    }
}

pub(crate) fn chips(w: &mut W<'_>, tag: &str, wrap: &str, cls: &str, items: &[Value], block: Option<&Value>) {
    let items: Vec<&Value> = items.iter().filter(|v| v.is_object()).collect();
    if items.is_empty() {
        return;
    }
    w.open(tag, wrap, &[]);
    for c in items {
        chip(w, cls, c, block);
    }
    w.close(tag);
}

fn chip(w: &mut W<'_>, cls: &str, c: &Value, block: Option<&Value>) {
    let fill = blocks_core::Chip::deserialize(c).ok().and_then(|c| c.fill());
    let hue = fill.map(|([r, g, b], _)| format!("--hue:#{r:02x}{g:02x}{b:02x}"));
    let cls = match fill {
        Some((_, true)) => format!("{cls} hue dk"),
        Some(_) => format!("{cls} hue"),
        None => cls.to_owned(),
    };
    let tone = toned(Some(c)).1;
    let tc = tone_style("--tc", &tone, None);
    let style = match (hue.as_deref(), tc.as_deref()) {
        (Some(h), Some(t)) => Some(format!("{h};{t}")),
        (Some(h), None) => Some(h.to_owned()),
        (None, Some(t)) => Some(t.to_owned()),
        (None, None) => None,
    };
    let Some(t) = c.get("tap").filter(|t| t.is_object()) else {
        let at: Vec<(&str, &str)> = hue.iter().map(|h| ("style", h.as_str())).collect();
        badge_inline(w, &cls, c, &at);
        return;
    };
    let mut at: Vec<(&str, &str)> = style.iter().map(|s| ("style", s.as_str())).collect();
    let go = w.tap(Some(t), block);
    let tag = if go_attrs(&go, &mut at) { "a" } else { "button" };
    let mono = if c.get("mono") == Some(&Value::Bool(true)) {
        "mono"
    } else {
        ""
    };
    let all = ["tag", cls.as_str(), tone.as_str(), mono, "tgp"]
        .into_iter()
        .filter(|s| !s.is_empty())
        .collect::<Vec<_>>()
        .join(" ");
    w.open(tag, &all, &at);
    marked(w, c, &tone);
    w.close(tag);
}

pub(crate) fn badge_span(w: &mut W<'_>, cls: &str, b: &Value) {
    let tone = toned(Some(b)).1;
    let mono = if b.get("mono") == Some(&Value::Bool(true)) {
        "mono"
    } else {
        ""
    };
    let all = ["tag", cls, tone.as_str(), mono]
        .into_iter()
        .filter(|s| !s.is_empty())
        .collect::<Vec<_>>()
        .join(" ");
    let style = tone_style("--tc", &tone, None);
    let at: Vec<(&str, &str)> = style.iter().map(|s| ("style", s.as_str())).collect();
    w.open("span", &all, &at);
    marked(w, b, &tone);
    w.close("span");
}

pub(crate) fn badge_inline(w: &mut W<'_>, cls: &str, b: &Value, at: &[(&str, &str)]) {
    let tone = toned(Some(b)).1;
    let mono = if b.get("mono") == Some(&Value::Bool(true)) {
        "mono"
    } else {
        ""
    };
    let pop = b.get("popover").filter(|p| p.is_object());
    let all = ["tag", cls, tone.as_str(), mono, if pop.is_some() { "pvo" } else { "" }]
        .into_iter()
        .filter(|s| !s.is_empty())
        .collect::<Vec<_>>()
        .join(" ");
    let tc = tone_style("--tc", &tone, None);
    let merged = tc.as_deref().map(|t| {
        at.iter()
            .find(|(k, _)| *k == "style")
            .map_or_else(|| t.to_owned(), |(_, old)| format!("{old};{t}"))
    });
    let mut own: Vec<(&str, &str)> = at
        .iter()
        .copied()
        .filter(|(k, _)| merged.is_none() || *k != "style")
        .collect();
    if let Some(s) = merged.as_deref() {
        own.push(("style", s));
    }
    let Some(pop) = pop else {
        w.open("span", &all, &own);
        marked(w, b, &tone);
        w.close("span");
        return;
    };
    w.n += 1;
    let id = format!("b-pv{}", w.n);
    let mut attrs = vec![
        ("type", "button"),
        ("popovertarget", id.as_str()),
        ("aria-haspopup", "dialog"),
        ("aria-expanded", "false"),
    ];
    attrs.extend_from_slice(&own);
    w.open("button", &all, &attrs);
    marked(w, b, &tone);
    w.close("button");
    badge_popover(w, b, pop, &id);
}

fn badge_popover(w: &mut W<'_>, b: &Value, pop: &Value, id: &str) {
    let title = get(pop, "title").filter(|t| !t.is_empty());
    let name = title.map_or_else(|| shown(b.get("text")), str::to_owned);
    w.open(
        "span",
        "pov as-surface",
        &[("id", id), ("popover", ""), ("role", "dialog"), ("aria-label", &name)],
    );
    if let Some(t) = title {
        w.el("b", "pvt", t);
    }
    for i in pop.get("items").and_then(Value::as_array).into_iter().flatten() {
        let tone = toned(Some(i)).1;
        let style = tone_style("--tc", &tone, None);
        let iat: Vec<(&str, &str)> = style.iter().map(|s| ("style", s.as_str())).collect();
        w.open("span", format!("pvi {tone}").trim(), &iat);
        marked(w, i, &tone);
        w.close("span");
    }
    w.close("span");
}

fn marked(w: &mut W<'_>, b: &Value, tone: &str) {
    let text = if b.is_object() { b.get("text") } else { Some(b) };
    if let Some(g) = get(b, "glyph").filter(|s| !s.is_empty()).or_else(|| tone_glyph(tone)) {
        w.open("i", "tgg", &[("aria-hidden", "true")]);
        w.text(g);
        w.close("i");
    }
    tick_text(w, text);
}

pub(crate) fn tone_glyph(tone: &str) -> Option<&'static str> {
    match tone {
        "ok" => Some("✓"),
        "warn" => Some("!"),
        "bad" => Some("×"),
        _ => None,
    }
}

pub(crate) fn go_tag<'g>(go: &'g Go, all: &mut Vec<(&str, &'g str)>) -> &'static str {
    if go_attrs(go, all) {
        "a"
    } else {
        "button"
    }
}

fn go_attrs<'g>(go: &'g Go, all: &mut Vec<(&str, &'g str)>) -> bool {
    match go {
        Go::Url(u) => {
            all.extend([("href", u.as_str()), ("target", "_blank"), ("rel", "noopener")]);
            true
        }
        Go::Open(u) => {
            all.push(("href", u.as_str()));
            true
        }
        Go::Post(f, x) => {
            all.extend([("type", "submit"), ("form", f.as_str())]);
            if !x.is_empty() {
                all.push(("data-action", x.as_str()));
            }
            false
        }
        Go::Sheet(s) => {
            all.extend([("type", "button"), ("data-sheet", s.as_str())]);
            false
        }
        Go::Copy(s) => {
            all.extend([("type", "button"), ("data-copy", s.as_str())]);
            false
        }
        Go::Stay => {
            all.push(("type", "button"));
            false
        }
    }
}
