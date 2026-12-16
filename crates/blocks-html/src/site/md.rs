use super::write::esc;

fn split_fence(part: &str) -> (&str, &str) {
    let (lang, rest) = match part.split_once('\n') {
        Some((head, tail))
            if !head.is_empty()
                && head
                    .bytes()
                    .all(|b| b.is_ascii_alphanumeric() || matches!(b, b'_' | b'+' | b'-')) =>
        {
            (head, tail)
        }
        _ => ("", part.strip_prefix('\n').unwrap_or(part)),
    };
    (lang, rest.strip_suffix('\n').unwrap_or(rest))
}

pub(super) fn md(s: &str, copy: &str) -> String {
    s.split("```")
        .enumerate()
        .map(|(i, part)| {
            if i % 2 == 1 {
                let (lang, body) = split_fence(part);
                let tag = if lang.is_empty() {
                    String::new()
                } else {
                    format!("<span class=\"pcode-l\">{}</span>", esc(lang))
                };
                let lit = blocks_core::syntax::code_lang(lang).map(|_| blocks_core::syntax::code_lines(Some(lang), body));
                let cls = match (lang.is_empty(), lit.is_some()) {
                    (true, _) => String::new(),
                    (false, false) => format!(" class=\"lang-{}\"", esc(lang)),
                    (false, true) => format!(" class=\"lang-{} sx\"", esc(lang)),
                };
                let drawn = lit.map_or_else(|| esc(body), |l| l.iter().map(|r| runs(r)).collect::<Vec<_>>().join("\n"));
                return format!(
                    "<div class=\"pcode\"><div class=\"pcode-h\">{tag}<button class=\"cpy\" type=\"button\"><span class=\"ctl-pill as-button-label\">{}</span></button></div><pre><code{cls}>{drawn}</code></pre></div>",
                    esc(copy),
                );
            }
            let plain = if i > 0 { part.strip_prefix('\n').unwrap_or(part) } else { part };
            let t = links(pairs(
                pairs(pairs(esc(plain), "`", '`', "code"), "**", '*', "b"),
                "~~",
                '~',
                "s",
            ));
            if t.contains('\n') {
                t.replace('\n', "<br>")
            } else {
                t
            }
        })
        .collect()
}

pub(super) fn runs(line: &[blocks_core::syntax::Run]) -> String {
    line.iter()
        .map(|(role, t)| match role {
            Some(r) => format!("<span class=\"{}\">{}</span>", r.class(), esc(t)),
            None => esc(t),
        })
        .collect()
}

fn pairs(s: String, mark: &str, stop: char, tag: &str) -> String {
    if !s.contains(mark) {
        return s;
    }
    let mut out = String::with_capacity(s.len());
    let mut rest = s.as_str();
    while let Some(at) = rest.find(mark) {
        let (before, from) = rest.split_at(at);
        out.push_str(before);
        let inner = from.get(mark.len()..).unwrap_or_default();
        let end = inner.find(stop).unwrap_or(inner.len());
        let (body, after) = inner.split_at(end);
        if let Some(next) = after.strip_prefix(mark).filter(|_| !body.is_empty()) {
            out.push_str(&format!("<{tag}>{body}</{tag}>"));
            rest = next;
        } else {
            let mut c = from.chars();
            out.extend(c.next());
            rest = c.as_str();
        }
    }
    out + rest
}

fn links(s: String) -> String {
    if !s.contains('[') && !s.contains("http") {
        return s;
    }
    let mut out = String::with_capacity(s.len());
    let mut rest = s.as_str();
    while !rest.is_empty() {
        if let Some((text, url, next)) = named_link(rest) {
            out.push_str(&format!("<a href=\"{url}\" target=_blank rel=noopener>{text}</a>"));
            rest = next;
        } else if rest.starts_with("http://") || rest.starts_with("https://") {
            let run = rest.find(|c: char| c.is_whitespace() || c == '<').unwrap_or(rest.len());
            let url = rest
                .get(..run)
                .unwrap_or_default()
                .trim_end_matches(['.', ',', ';', ':', '!', '?', ')']);
            out.push_str(&format!("<a href=\"{url}\" target=_blank rel=noopener>{url}</a>"));
            rest = rest.get(url.len()..).unwrap_or_default();
        } else {
            let mut c = rest.chars();
            out.extend(c.next());
            rest = c.as_str();
        }
    }
    out
}

fn named_link(s: &str) -> Option<(&str, &str, &str)> {
    let (text, after) = s.strip_prefix('[')?.split_once("](")?;
    let end = after.find(|c: char| c == ')' || c.is_whitespace())?;
    let (url, close) = after.split_at(end);
    let ok = !text.is_empty()
        && !text.contains(']')
        && url.starts_with("http")
        && url.get(4..)?.trim_start_matches('s').starts_with(':');
    ok.then_some((text, url, close.strip_prefix(')')?))
}
