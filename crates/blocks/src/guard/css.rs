use std::iter::Peekable;
use std::path::Path;
use std::str::Chars;

use crate::guard::Seen;

const RULE_ID: &str = "css/no-restyle";

const INTERNAL_CLASSES: &[&str] = &[
    "row", "rw", "list", "card", "md", "mdh", "mdb", "mdf", "tabh", "sec", "sh", "sf", "st", "sdtb", "sd",
];

const COLOR_FUNCS: &[&str] = &["rgb", "rgba", "hsl", "hsla", "hwb", "oklch", "oklab", "lch", "lab"];

const RADIUS_PROPS: &[&str] = &[
    "border-radius",
    "border-top-left-radius",
    "border-top-right-radius",
    "border-bottom-left-radius",
    "border-bottom-right-radius",
    "border-start-start-radius",
    "border-start-end-radius",
    "border-end-start-radius",
    "border-end-end-radius",
];

const AT_CONTAINERS: &[&str] = &[
    "@media",
    "@supports",
    "@layer",
    "@container",
    "@scope",
    "@starting-style",
    "@keyframes",
    "@-webkit-keyframes",
];

#[derive(Clone, Copy, PartialEq, Eq)]
enum BlockKind {
    Rule,
    AtContainer,
    AtSkip,
}

struct StyleBlock {
    line: u32,
    body: String,
}

struct StyleStep<'a> {
    block: Option<StyleBlock>,
    rest_orig: &'a str,
    rest_low: &'a str,
}

/// Scans an adopter CSS file or HTML `<style>` blocks for `css/no-restyle` violations.
#[must_use]
pub fn check_asset(path: &str, text: &str) -> Vec<Seen> {
    let mut out = vec![];
    if is_html(path) {
        for block in extract_html_styles(text) {
            scan_css(path, &block.body, block.line, &mut out);
        }
    } else {
        scan_css(path, text, 1, &mut out);
    }
    out
}

fn is_html(path: &str) -> bool {
    Path::new(path)
        .extension()
        .and_then(|e| e.to_str())
        .is_some_and(|e| e.eq_ignore_ascii_case("html") || e.eq_ignore_ascii_case("htm"))
}

fn next_style_block<'a>(rest_orig: &'a str, rest_low: &'a str, line: &mut u32) -> Option<StyleStep<'a>> {
    let (before, after_tag) = rest_low.split_once("<style")?;
    let (orig_before, orig_after_tag) = rest_orig.split_at_checked(before.len())?;
    *line = line.saturating_add(count_newlines(orig_before));
    let (_, orig_after_open) = orig_after_tag.split_at_checked(6)?;
    let next_ok = after_tag
        .chars()
        .next()
        .is_some_and(|c| c == '>' || c.is_ascii_whitespace() || c == '/');
    if !next_ok {
        return Some(StyleStep {
            block: None,
            rest_orig: orig_after_open,
            rest_low: after_tag,
        });
    }
    let (attrs_low, after_gt_low) = after_tag.split_once('>')?;
    let (attrs_orig, after_gt_orig) = orig_after_open.split_at_checked(attrs_low.len())?;
    let (_, body_and_rest_orig) = after_gt_orig.split_at_checked(1)?;
    *line = line.saturating_add(count_newlines(attrs_orig));
    let Some((body_low, tail_low)) = after_gt_low.split_once("</style>") else {
        return Some(StyleStep {
            block: Some(StyleBlock {
                line: *line,
                body: body_and_rest_orig.to_owned(),
            }),
            rest_orig: "",
            rest_low: "",
        });
    };
    let (body_orig, after_body_orig) = body_and_rest_orig.split_at_checked(body_low.len())?;
    let block = StyleBlock {
        line: *line,
        body: body_orig.to_owned(),
    };
    *line = line.saturating_add(count_newlines(body_orig));
    let (_, next_orig) = after_body_orig.split_at_checked(8)?;
    Some(StyleStep {
        block: Some(block),
        rest_orig: next_orig,
        rest_low: tail_low,
    })
}

fn extract_html_styles(html: &str) -> Vec<StyleBlock> {
    let lower = html.to_ascii_lowercase();
    let mut out = vec![];
    let mut rest_orig = html;
    let mut rest_low = lower.as_str();
    let mut line: u32 = 1;
    while let Some(step) = next_style_block(rest_orig, rest_low, &mut line) {
        if let Some(found) = step.block {
            out.push(found);
        }
        rest_orig = step.rest_orig;
        rest_low = step.rest_low;
    }
    out
}

fn count_newlines(s: &str) -> u32 {
    u32::try_from(s.bytes().filter(|b| *b == b'\n').count()).unwrap_or(u32::MAX)
}

fn step_quote(c: char, quote: &mut Option<char>, escaped: &mut bool) -> bool {
    let Some(q) = *quote else {
        return false;
    };
    if *escaped {
        *escaped = false;
    } else if c == '\\' {
        *escaped = true;
    } else if c == q {
        *quote = None;
    }
    true
}

fn skip_block_comment(chars: &mut Peekable<Chars<'_>>, out: &mut String) {
    chars.next();
    out.push_str("  ");
    while let Some(cc) = chars.next() {
        if cc == '*' && chars.peek() == Some(&'/') {
            chars.next();
            out.push_str("  ");
            break;
        }
        out.push(if cc == '\n' { '\n' } else { ' ' });
    }
}

fn strip_comments(css: &str) -> String {
    let mut out = String::with_capacity(css.len());
    let mut chars = css.chars().peekable();
    let mut quote: Option<char> = None;
    let mut escaped = false;
    while let Some(c) = chars.next() {
        if step_quote(c, &mut quote, &mut escaped) {
            out.push(c);
        } else if c == '\'' || c == '"' {
            quote = Some(c);
            out.push(c);
        } else if c == '/' && chars.peek() == Some(&'*') {
            skip_block_comment(&mut chars, &mut out);
        } else {
            out.push(c);
        }
    }
    out
}

fn is_at_container(header: &str) -> bool {
    let lower = header.to_ascii_lowercase();
    AT_CONTAINERS.iter().any(|prefix| {
        lower.strip_prefix(prefix).is_some_and(|rest| {
            rest.is_empty() || rest.starts_with(|c: char| c.is_ascii_whitespace() || c == '(' || c == '{')
        })
    })
}

fn scan_css(path: &str, text: &str, start_line: u32, out: &mut Vec<Seen>) {
    let cleaned = strip_comments(text);
    let mut stack: Vec<BlockKind> = vec![];
    let mut buf = String::new();
    let mut buf_line = start_line;
    let mut line = start_line;
    let mut quote: Option<char> = None;
    let mut escaped = false;
    let mut paren_depth: u32 = 0;

    for c in cleaned.chars() {
        if c == '\n' {
            line = line.saturating_add(1);
        }
        if step_quote(c, &mut quote, &mut escaped) {
            buf.push(c);
            continue;
        }
        if c == '\'' || c == '"' {
            if buf.trim().is_empty() {
                buf_line = line;
            }
            quote = Some(c);
            buf.push(c);
            continue;
        }
        if c == '(' || c == ')' {
            paren_depth = if c == '(' {
                paren_depth.saturating_add(1)
            } else {
                paren_depth.saturating_sub(1)
            };
            buf.push(c);
            continue;
        }
        if paren_depth == 0 && handle_delimiter(path, c, &mut stack, &mut buf, buf_line, out) {
            continue;
        }
        if buf.trim().is_empty() && !c.is_whitespace() {
            buf_line = line;
        }
        buf.push(c);
    }
}

fn handle_delimiter(
    path: &str,
    c: char,
    stack: &mut Vec<BlockKind>,
    buf: &mut String,
    buf_line: u32,
    out: &mut Vec<Seen>,
) -> bool {
    match c {
        '{' => {
            let header = buf.trim();
            let kind = if header.starts_with('@') {
                if is_at_container(header) {
                    BlockKind::AtContainer
                } else {
                    BlockKind::AtSkip
                }
            } else {
                if stack.last().copied() != Some(BlockKind::AtSkip) {
                    check_selector(path, header, buf_line, out);
                }
                BlockKind::Rule
            };
            stack.push(kind);
            buf.clear();
            true
        }
        ';' => {
            if stack.last().copied() == Some(BlockKind::Rule) {
                check_declaration(path, buf.trim(), buf_line, out);
            }
            buf.clear();
            true
        }
        '}' => {
            if stack.last().copied() == Some(BlockKind::Rule) {
                let decl = buf.trim();
                if !decl.is_empty() {
                    check_declaration(path, decl, buf_line, out);
                }
            }
            stack.pop();
            buf.clear();
            true
        }
        _ => false,
    }
}

fn is_ident_start(c: char) -> bool {
    c.is_ascii_alphabetic() || c == '_' || c == '-'
}

fn is_ident_char(c: char) -> bool {
    c.is_ascii_alphanumeric() || c == '_' || c == '-'
}

fn is_internal_class(class: &str) -> bool {
    class.starts_with("b-") || INTERNAL_CLASSES.contains(&class)
}

fn check_selector(path: &str, selector: &str, start_line: u32, out: &mut Vec<Seen>) {
    let mut line = start_line;
    let mut chars = selector.chars().peekable();
    let mut in_attr = false;
    while let Some(c) = chars.next() {
        if c == '\n' {
            line = line.saturating_add(1);
            continue;
        }
        if c == '[' || c == ']' {
            in_attr = c == '[';
            continue;
        }
        if in_attr || c != '.' {
            continue;
        }
        let mut class = String::new();
        while let Some(&nc) = chars.peek() {
            if is_ident_char(nc) {
                class.push(nc);
                chars.next();
            } else {
                break;
            }
        }
        if class.chars().next().is_some_and(is_ident_start) && is_internal_class(&class) {
            out.push(Seen {
                rule: RULE_ID.into(),
                at: format!(".{class}"),
                detail: format!("selector targets Blocks internal class `.{class}`"),
                file: Some(path.into()),
                line: Some(line),
                ..Seen::default()
            });
        }
    }
}

fn strip_strings_and_urls(val: &str) -> String {
    let mut out = String::with_capacity(val.len());
    let mut quote: Option<char> = None;
    let mut escaped = false;
    for c in val.chars() {
        if step_quote(c, &mut quote, &mut escaped) {
            out.push(' ');
        } else if c == '\'' || c == '"' {
            quote = Some(c);
            out.push(' ');
        } else {
            out.push(c);
        }
    }
    remove_fn_calls(&out, "url")
}

fn scan_balanced_parens(text: &str) -> usize {
    let mut depth: u32 = 1;
    let mut consumed = 0usize;
    for ch in text.chars() {
        consumed += ch.len_utf8();
        if ch == '(' {
            depth = depth.saturating_add(1);
        } else if ch == ')' {
            depth = depth.saturating_sub(1);
            if depth == 0 {
                break;
            }
        }
    }
    consumed
}

fn remove_fn_calls(text: &str, func: &str) -> String {
    let needle = format!("{func}(");
    let mut out = String::with_capacity(text.len());
    let mut rest = text;
    while !rest.is_empty() {
        let lower = rest.to_ascii_lowercase();
        let Some((before_low, _)) = lower.split_once(&needle) else {
            out.push_str(rest);
            break;
        };
        let Some((before_orig, tail_orig)) = rest.split_at_checked(before_low.len()) else {
            out.push_str(rest);
            break;
        };
        let prev_ident = before_orig.chars().last().is_some_and(is_ident_char);
        out.push_str(before_orig);
        let Some((matched, inside_and_rest)) = tail_orig.split_at_checked(needle.len()) else {
            break;
        };
        if prev_ident {
            out.push_str(matched);
            rest = inside_and_rest;
            continue;
        }
        let consumed = scan_balanced_parens(inside_and_rest);
        out.push(' ');
        rest = inside_and_rest.get(consumed..).unwrap_or_default();
    }
    out
}

fn has_important(val: &str) -> bool {
    let mut rest = val;
    while let Some((_, after_bang)) = rest.split_once('!') {
        let trimmed = after_bang.trim_start();
        let word: String = trimmed.chars().take_while(|c| is_ident_char(*c)).collect();
        if word.eq_ignore_ascii_case("important") {
            return true;
        }
        rest = after_bang;
    }
    false
}

fn check_declaration(path: &str, decl: &str, line: u32, out: &mut Vec<Seen>) {
    let Some((raw_prop, raw_val)) = decl.split_once(':') else {
        return;
    };
    let prop = raw_prop.trim().to_ascii_lowercase();
    if prop.is_empty() || prop.starts_with("--") {
        return;
    }
    let val = raw_val.trim();
    let cleaned = strip_strings_and_urls(val);
    if has_important(&cleaned) {
        out.push(Seen {
            rule: RULE_ID.into(),
            at: prop.clone(),
            detail: format!("`{prop}` uses `!important` override"),
            file: Some(path.into()),
            line: Some(line),
            ..Seen::default()
        });
    }
    check_hex_colors(path, &prop, &cleaned, line, out);
    check_color_funcs(path, &prop, &cleaned, line, out);
    if RADIUS_PROPS.contains(&prop.as_str()) {
        let no_vars = remove_fn_calls(&cleaned, "var");
        check_raw_radius(path, &prop, &no_vars, line, out);
    }
}

fn check_hex_colors(path: &str, prop: &str, val: &str, line: u32, out: &mut Vec<Seen>) {
    let mut chars = val.chars().peekable();
    while let Some(c) = chars.next() {
        if c != '#' {
            continue;
        }
        let mut digits = String::new();
        while let Some(&nc) = chars.peek() {
            if is_ident_char(nc) {
                digits.push(nc);
                chars.next();
            } else {
                break;
            }
        }
        let valid_len = matches!(digits.len(), 3 | 4 | 6 | 8);
        if valid_len && digits.chars().all(|d| d.is_ascii_hexdigit()) {
            out.push(Seen {
                rule: RULE_ID.into(),
                at: prop.into(),
                detail: format!("`{prop}` hardcodes hex color `#{digits}`; use a theme token (`var(--...)`)"),
                file: Some(path.into()),
                line: Some(line),
                ..Seen::default()
            });
        }
    }
}

fn check_color_funcs(path: &str, prop: &str, val: &str, line: u32, out: &mut Vec<Seen>) {
    let mut ident = String::new();
    for c in val.chars() {
        if is_ident_char(c) {
            ident.push(c.to_ascii_lowercase());
            continue;
        }
        if c == '(' && COLOR_FUNCS.contains(&ident.as_str()) {
            out.push(Seen {
                rule: RULE_ID.into(),
                at: prop.into(),
                detail: format!("`{prop}` hardcodes color literal `{ident}(...)`; use a theme token (`var(--...)`)"),
                file: Some(path.into()),
                line: Some(line),
                ..Seen::default()
            });
        }
        ident.clear();
    }
}

fn check_raw_radius(path: &str, prop: &str, val: &str, line: u32, out: &mut Vec<Seen>) {
    for raw in val.split(|c: char| c.is_whitespace() || c == '/' || c == ',' || c == '!') {
        let tok = raw.trim();
        if tok.is_empty() {
            continue;
        }
        let lower = tok.to_ascii_lowercase();
        let Some(n) = lower
            .strip_suffix("rem")
            .or_else(|| lower.strip_suffix("px"))
            .or_else(|| lower.strip_suffix("em"))
        else {
            continue;
        };
        let Ok(parsed) = n.parse::<f64>() else {
            continue;
        };
        if parsed > 0.0 {
            out.push(Seen {
                rule: RULE_ID.into(),
                at: prop.into(),
                detail: format!("`{prop}` hardcodes radius `{tok}`; use `var(--radius)`"),
                file: Some(path.into()),
                line: Some(line),
                ..Seen::default()
            });
        }
    }
}
