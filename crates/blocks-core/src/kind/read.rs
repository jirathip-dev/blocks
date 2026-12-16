use crate::kind::{CellAlign, Part, Span};

enum Open {
    Para(Vec<String>),
    Quote(String),
    List {
        ordered: bool,
        depth: u8,
        start: Option<u32>,
        items: Vec<String>,
    },
    Table {
        align: Vec<CellAlign>,
        head: Vec<String>,
        rows: Vec<Vec<String>>,
    },
}

struct Level {
    marker: usize,
    content: usize,
    ordered: bool,
    next: u32,
}

struct Item<'a> {
    ordered: bool,
    number: u32,
    width: usize,
    text: &'a str,
}

#[derive(Default)]
struct Reader {
    parts: Vec<Part>,
    open: Option<Open>,
    levels: Vec<Level>,
    gap: bool,
}

pub(crate) fn read(markdown: &str) -> Vec<Part> {
    let mut r = Reader::default();
    let mut lines = markdown.lines();
    while let Some(line) = lines.next() {
        let t = line.trim();
        let s = line.trim_start();
        let indent: usize = line
            .chars()
            .take_while(|c| c.is_whitespace())
            .map(|c| if c == '\t' { 4 } else { 1 })
            .sum();
        if let Some(lang) = t.strip_prefix("```") {
            r.close();
            let body: Vec<&str> = lines
                .by_ref()
                .take_while(|l| !l.trim_start().starts_with("```"))
                .collect();
            let lang = Some(lang.trim()).filter(|l| !l.is_empty()).map(Into::into);
            r.parts.push(Part::Code {
                lang,
                text: body.join("\n"),
                fold: None,
                highlight: None,
                first: None,
                line: None,
                mark: None,
            });
            continue;
        }
        if t.is_empty() {
            if matches!(r.open, Some(Open::List { .. })) {
                r.gap = true;
            } else {
                r.close();
            }
            continue;
        }
        let it = item(s);
        if std::mem::take(&mut r.gap) && it.is_none() && r.levels.last().is_none_or(|l| indent < l.content) {
            r.close();
        }
        if matches!(r.open, Some(Open::Table { .. }))
            && (it.is_some() || heading(t).is_some() || rule(t) || t.starts_with('>'))
        {
            r.close();
        }
        r.line(t, s, indent, it);
    }
    r.close();
    r.parts
}

impl Reader {
    fn line(&mut self, t: &str, s: &str, indent: usize, it: Option<Item<'_>>) {
        if let Some(Open::Table { head, rows, .. }) = &mut self.open {
            rows.push(fit(cells(t), head.len()));
        } else if let Some(table) = self.table(t) {
            self.open = Some(table);
        } else if let Some(level) = setext(t).filter(|_| matches!(self.open, Some(Open::Para(_)))) {
            if let Some(Open::Para(lines)) = self.open.take() {
                let spans = spans(&joined(&lines));
                self.parts.push(Part::Heading { level, spans });
            }
        } else if let Some((level, text)) = heading(t) {
            self.close();
            let spans = spans(text);
            self.parts.push(Part::Heading { level, spans });
        } else if rule(t) {
            self.close();
            self.parts.push(Part::Rule);
        } else if let Some(text) = s.strip_prefix('>') {
            if let Some(Open::Quote(q)) = &mut self.open {
                join(q, text.trim_start());
            } else {
                self.close();
                self.open = Some(Open::Quote(text.trim_start().into()));
            }
        } else if let Some(it) = it {
            self.item(indent, &it);
        } else {
            match &mut self.open {
                Some(Open::Para(p)) => p.push(s.into()),
                Some(Open::Quote(p)) => join(p, s),
                Some(Open::List { items, .. }) => items.last_mut().into_iter().for_each(|i| join(i, s)),
                Some(Open::Table { .. }) | None => self.open = Some(Open::Para(vec![s.into()])),
            }
        }
    }

    fn close(&mut self) {
        let Some(open) = self.open.take() else {
            return;
        };
        self.parts.push(match open {
            Open::Para(lines) => Part::Para {
                spans: spans(&joined(&lines)),
            },
            Open::Quote(t) => Part::Quote {
                spans: spans(t.trim_end()),
            },
            Open::List {
                ordered,
                depth,
                start,
                items,
            } => Part::List {
                ordered,
                items: items.iter().map(|i| task(i.trim_end())).collect(),
                depth: Some(depth).filter(|d| *d > 0),
                start,
            },
            Open::Table { align, head, rows } => Part::Table {
                align,
                head: head.iter().map(|c| spans(c)).collect(),
                rows: rows.iter().map(|r| r.iter().map(|c| spans(c)).collect()).collect(),
            },
        });
    }

    fn table(&mut self, t: &str) -> Option<Open> {
        let Some(Open::Para(lines)) = &mut self.open else {
            return None;
        };
        let align = delimiter(t)?;
        let head = cells(lines.last()?);
        if head.len() != align.len() {
            return None;
        }
        lines.pop();
        if lines.is_empty() {
            self.open = None;
        } else {
            self.close();
        }
        let align = if align.iter().all(|a| *a == CellAlign::Auto) {
            vec![]
        } else {
            align
        };
        Some(Open::Table {
            align,
            head,
            rows: vec![],
        })
    }

    fn item(&mut self, indent: usize, it: &Item<'_>) {
        if !matches!(self.open, Some(Open::List { .. })) {
            self.levels.clear();
        }
        while self.levels.last().is_some_and(|l| l.marker > indent) {
            self.levels.pop();
        }
        let level = Level {
            marker: indent,
            content: indent + it.width,
            ordered: it.ordered,
            next: it.number,
        };
        let number = match self.levels.last_mut() {
            Some(top) if indent < top.content && top.ordered == it.ordered => {
                top.marker = indent;
                top.next
            }
            Some(top) if indent < top.content => {
                *top = level;
                it.number
            }
            _ => {
                self.levels.push(level);
                it.number
            }
        };
        let depth = u8::try_from(self.levels.len().saturating_sub(1)).unwrap_or(u8::MAX);
        if let Some(top) = self.levels.last_mut() {
            top.next = number.saturating_add(1);
        }
        match &mut self.open {
            Some(Open::List {
                ordered,
                depth: d,
                items,
                ..
            }) if *ordered == it.ordered && *d == depth => items.push(it.text.into()),
            _ => {
                self.close();
                self.open = Some(Open::List {
                    ordered: it.ordered,
                    depth,
                    start: Some(number).filter(|n| it.ordered && *n != 1),
                    items: vec![it.text.into()],
                });
            }
        }
    }
}

fn join(to: &mut String, more: &str) {
    let hard = to.ends_with("  ") || to.ends_with('\\');
    if to.ends_with('\\') {
        to.pop();
    }
    to.truncate(to.trim_end().len());
    if !to.is_empty() && !more.is_empty() {
        to.push(if hard { '\n' } else { ' ' });
    }
    to.push_str(more);
}

fn joined(lines: &[String]) -> String {
    let mut out = String::new();
    for l in lines {
        join(&mut out, l);
    }
    out.truncate(out.trim_end().len());
    out
}

fn task(t: &str) -> Vec<Span> {
    let done = [("[ ]", false), ("[x]", true), ("[X]", true)]
        .into_iter()
        .find_map(|(m, on)| Some((on, t.strip_prefix(m).filter(|r| r.is_empty() || r.starts_with(' '))?)));
    let Some((on, rest)) = done else {
        return spans(t);
    };
    let check = Span {
        check: Some(on),
        ..Span::default()
    };
    std::iter::once(check).chain(spans(rest.trim_start())).collect()
}

fn heading(t: &str) -> Option<(u8, &str)> {
    let text = t.trim_start_matches('#');
    let level = u8::try_from(t.len() - text.len())
        .ok()
        .filter(|l| (1..=6).contains(l))?;
    if !(text.is_empty() || text.starts_with(' ')) {
        return None;
    }
    let text = text.trim();
    let shut = text.trim_end_matches('#');
    Some((
        level,
        if shut.is_empty() || shut.ends_with(' ') {
            shut.trim_end()
        } else {
            text
        },
    ))
}

fn setext(t: &str) -> Option<u8> {
    [('=', 1), ('-', 2)]
        .into_iter()
        .find(|(m, _)| t.chars().all(|c| c == *m))
        .map(|(_, l)| l)
}

fn rule(t: &str) -> bool {
    let marks: String = t.chars().filter(|c| *c != ' ').collect();
    ['-', '*', '_']
        .iter()
        .any(|m| marks.len() >= 3 && marks.chars().all(|c| c == *m))
}

fn item(t: &str) -> Option<Item<'_>> {
    let bullet = ["- ", "* ", "+ "].iter().find_map(|m| t.strip_prefix(m));
    if let Some(text) = bullet.or_else(|| ["-", "*", "+"].contains(&t.trim_end()).then_some("")) {
        return Some(Item {
            ordered: false,
            number: 1,
            width: 2,
            text: text.trim_start(),
        });
    }
    let digits = t.trim_start_matches(|c: char| c.is_ascii_digit());
    let number = t
        .get(..t.len() - digits.len())
        .filter(|n| (1..10).contains(&n.len()))?
        .parse()
        .ok()?;
    let text = digits.strip_prefix(". ").or_else(|| digits.strip_prefix(") "))?;
    Some(Item {
        ordered: true,
        number,
        width: t.len() - digits.len() + 2,
        text: text.trim_start(),
    })
}

fn cells(row: &str) -> Vec<String> {
    let row = row.trim();
    let row = row.strip_prefix('|').unwrap_or(row);
    let row = row.strip_suffix('|').filter(|r| !r.ends_with('\\')).unwrap_or(row);
    let mut out = vec![String::new()];
    let mut escaped = false;
    for c in row.chars() {
        match out.last_mut() {
            Some(_) if c == '|' && !escaped => out.push(String::new()),
            Some(cell) => cell.push(c),
            None => {}
        }
        escaped = c == '\\' && !escaped;
    }
    out.iter().map(|c| c.trim().to_string()).collect()
}

fn fit(mut row: Vec<String>, n: usize) -> Vec<String> {
    row.resize(n, String::new());
    row
}

fn delimiter(t: &str) -> Option<Vec<CellAlign>> {
    if !t.contains('|') {
        return None;
    }
    cells(t)
        .iter()
        .map(|c| {
            let body = c.strip_prefix(':').unwrap_or(c);
            let core = body.strip_suffix(':').unwrap_or(body);
            let (start, end) = (body.len() < c.len(), core.len() < body.len());
            (!core.is_empty() && core.chars().all(|x| x == '-')).then_some(match (start, end) {
                (true, true) => CellAlign::Center,
                (true, false) => CellAlign::Start,
                (false, true) => CellAlign::End,
                (false, false) => CellAlign::Auto,
            })
        })
        .collect()
}

#[derive(Clone, Copy, Default)]
struct Marks {
    bold: bool,
    italic: bool,
    code: bool,
    strike: bool,
}

fn spans(s: &str) -> Vec<Span> {
    let mut out = vec![];
    inline(s, Marks::default(), None, &mut out);
    out
}

fn push(out: &mut Vec<Span>, text: &str, m: Marks, link: Option<&str>) {
    add(
        out,
        Span {
            text: text.into(),
            bold: m.bold.then_some(true),
            italic: m.italic.then_some(true),
            code: m.code.then_some(true),
            strike: m.strike.then_some(true),
            link: link.map(Into::into),
            ..Span::default()
        },
    );
}

fn add(out: &mut Vec<Span>, span: Span) {
    let marks = |s: &Span| (s.bold, s.italic, s.code, s.strike, s.link.clone());
    let plain = |s: &Span| s.image.is_none() && s.check.is_none();
    match out.last_mut() {
        _ if span.text.is_empty() && plain(&span) => {}
        Some(last) if plain(last) && plain(&span) && marks(last) == marks(&span) => last.text.push_str(&span.text),
        _ => out.push(span),
    }
}

fn inline(s: &str, m: Marks, link: Option<&str>, out: &mut Vec<Span>) {
    let (mut rest, mut plain, mut word) = (s, String::new(), false);
    while let Some(c) = rest.chars().next() {
        let mark = |x: &str| between(rest, x).filter(|_| !(word && x.starts_with('_')));
        if let Some((alt, src, left)) = rest.strip_prefix('!').and_then(linked) {
            push(out, &std::mem::take(&mut plain), m, link);
            let alt: String = spans(alt).into_iter().map(|s| s.text).collect();
            let image = linkable(src).then(|| src.to_string());
            let span = Span {
                image,
                link: link.map(Into::into),
                ..Span::default()
            };
            add(out, Span { text: alt, ..span });
            (rest, word) = (left, false);
            continue;
        }
        if let Some((text, href, left)) = auto(rest, word).filter(|_| link.is_none()) {
            push(out, &std::mem::take(&mut plain), m, link);
            push(out, text, m, Some(&href));
            (rest, word) = (left, false);
            continue;
        }
        let found = if let Some((text, url, left)) = linked(rest) {
            let url = if link.is_none() && linkable(url) {
                Some(url)
            } else {
                link
            };
            Some((text, m, url, left))
        } else if let Some((x, left)) = between(rest, "`") {
            push(out, &std::mem::take(&mut plain), m, link);
            push(out, x, Marks { code: true, ..m }, link);
            (rest, word) = (left, false);
            continue;
        } else if let Some((x, left)) = mark("~~") {
            Some((x, Marks { strike: true, ..m }, link, left))
        } else if let Some((x, left)) = mark("**").or_else(|| mark("__")) {
            Some((x, Marks { bold: true, ..m }, link, left))
        } else if let Some((x, left)) = mark("*").or_else(|| mark("_")) {
            Some((x, Marks { italic: true, ..m }, link, left))
        } else {
            None
        };
        if let Some((inner, marks, to, left)) = found {
            push(out, &std::mem::take(&mut plain), m, link);
            inline(inner, marks, to, out);
            (rest, word) = (left, false);
            continue;
        }
        let escaped = rest
            .strip_prefix('\\')
            .and_then(|e| e.chars().next().filter(char::is_ascii_punctuation));
        let c = escaped.unwrap_or(c);
        plain.push(c);
        word = c.is_alphanumeric();
        rest = rest
            .get(c.len_utf8() + usize::from(escaped.is_some())..)
            .unwrap_or_default();
    }
    push(out, &plain, m, link);
}

fn auto(s: &str, word: bool) -> Option<(&str, String, &str)> {
    if let Some(body) = s.strip_prefix('<') {
        let (url, left) = body.split_once('>')?;
        let ok =
            ["http://", "https://", "mailto:"].iter().any(|p| url.starts_with(p)) && !url.contains(char::is_whitespace);
        return ok.then(|| (url, url.to_string(), left));
    }
    if word || !["http://", "https://", "www."].iter().any(|p| s.starts_with(p)) {
        return None;
    }
    let run = s.find(|c: char| c.is_whitespace() || c == '<').unwrap_or(s.len());
    let mut url = s.get(..run)?;
    loop {
        let open = url.matches('(').count() < url.matches(')').count();
        match url.strip_suffix(['?', '!', '.', ',', ':', ';', '*', '_', '~', '\'', '"']) {
            Some(u) => url = u,
            None if open => url = url.strip_suffix(')')?,
            None => break,
        }
    }
    let (href, ok) = match url.strip_prefix("www.") {
        Some(host) => (format!("http://{url}"), host.contains('.')),
        None => (
            url.to_string(),
            url.split_once("//").is_some_and(|(_, h)| !h.is_empty()),
        ),
    };
    ok.then_some((url, href, s.get(url.len()..)?))
}

fn between<'a>(s: &'a str, mark: &str) -> Option<(&'a str, &'a str)> {
    let body = s.strip_prefix(mark)?;
    let end = body.find(mark).filter(|e| *e > 0)?;
    let inner = body.get(..end)?;
    let flanked = mark == "`" || !(inner.starts_with(' ') || inner.ends_with(' '));
    flanked.then_some((inner, body.get(end + mark.len()..)?))
}

fn linked(s: &str) -> Option<(&str, &str, &str)> {
    let body = s.strip_prefix('[')?;
    let mut depth = 0usize;
    let (end, _) = body.char_indices().find(|(_, c)| match c {
        '[' => {
            depth += 1;
            false
        }
        ']' if depth == 0 => true,
        ']' => {
            depth -= 1;
            false
        }
        _ => false,
    })?;
    let text = body.get(..end)?;
    let after = body.get(end + 1..)?.strip_prefix('(')?;
    let mut open = 0usize;
    let (close, _) = after.char_indices().find(|(_, c)| match c {
        '(' => {
            open += 1;
            false
        }
        ')' if open == 0 => true,
        ')' => {
            open -= 1;
            false
        }
        _ => false,
    })?;
    let (url, left) = (after.get(..close)?, after.get(close + 1..)?);
    (!text.is_empty() && !url.contains(' ')).then_some((text, url, left))
}

#[doc(hidden)]
pub fn linkable(url: &str) -> bool {
    let head = url.split(['/', '?', '#']).next().unwrap_or_default();
    head.split_once(':').is_none_or(|(scheme, _)| {
        let bare = scheme.chars().filter(|c| *c > ' ' && !c.is_control());
        ["http", "https", "mailto", "tel", "sms"]
            .iter()
            .any(|s| bare.clone().map(|c| c.to_ascii_lowercase()).eq(s.chars()))
    })
}

#[doc(hidden)]
pub fn image_url(url: &str) -> bool {
    let url = url.trim();
    let head = url.split(['/', '?', '#']).next().unwrap_or_default();
    let Some((scheme, rest)) = head.split_once(':') else {
        return url.contains(['/', '.']);
    };
    let eq = |want: &str| {
        scheme
            .chars()
            .filter(|c| *c > ' ' && !c.is_control())
            .map(|c| c.to_ascii_lowercase())
            .eq(want.chars())
    };
    eq("http")
        || eq("https")
        || (eq("data") && rest.eq_ignore_ascii_case("image") && url.as_bytes().get(head.len()) == Some(&b'/'))
}
