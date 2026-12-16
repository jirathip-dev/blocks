use std::path::Path;

use crate::guard::FixPatch;
use blocks_core::theme::{PerMode, Scheme};

use super::diff::unified_diff;
use super::json_span::{apply_edits, line_of, TextEdit};
use super::{FileFix, FixRecord};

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

const NEAR_THRESHOLD_SQ: u32 = 324;
const ALPHA_TOLERANCE: u8 = 8;

#[derive(Clone, Copy, PartialEq, Eq)]
enum BlockKind {
    Rule,
    AtContainer,
    AtSkip,
}

#[derive(Clone, Debug)]
pub(crate) struct CssHit {
    pub(crate) prop: String,
    pub(crate) decl_line: u32,
    pub(crate) line: u32,
    pub(crate) start: usize,
    pub(crate) end: usize,
    pub(crate) raw_hex: String,
    pub(crate) token: String,
}

struct TokenColor {
    name: String,
    rgba: [u8; 4],
    order: usize,
}

fn is_html(path: &str) -> bool {
    Path::new(path)
        .extension()
        .and_then(|e| e.to_str())
        .is_some_and(|e| e.eq_ignore_ascii_case("html") || e.eq_ignore_ascii_case("htm"))
}

fn is_ident_char(b: u8) -> bool {
    b.is_ascii_alphanumeric() || b == b'_' || b == b'-'
}

fn hex_val(b: u8) -> Option<u8> {
    match b {
        b'0'..=b'9' => Some(b - b'0'),
        b'a'..=b'f' => Some(b - b'a' + 10),
        b'A'..=b'F' => Some(b - b'A' + 10),
        _ => None,
    }
}

fn hex_byte(hi: u8, lo: u8) -> Option<u8> {
    Some(hex_val(hi)? * 16 + hex_val(lo)?)
}

fn parse_hex_rgba(digits: &str) -> Option<[u8; 4]> {
    let b = digits.as_bytes();
    match b {
        [r, g, bl] => Some([hex_byte(*r, *r)?, hex_byte(*g, *g)?, hex_byte(*bl, *bl)?, 255]),
        [r, g, bl, a] => Some([
            hex_byte(*r, *r)?,
            hex_byte(*g, *g)?,
            hex_byte(*bl, *bl)?,
            hex_byte(*a, *a)?,
        ]),
        [r1, r2, g1, g2, b1, b2] => Some([hex_byte(*r1, *r2)?, hex_byte(*g1, *g2)?, hex_byte(*b1, *b2)?, 255]),
        [r1, r2, g1, g2, b1, b2, a1, a2] => Some([
            hex_byte(*r1, *r2)?,
            hex_byte(*g1, *g2)?,
            hex_byte(*b1, *b2)?,
            hex_byte(*a1, *a2)?,
        ]),
        _ => None,
    }
}

fn collect_tokens(schemes: &PerMode<Scheme>) -> Vec<TokenColor> {
    let mut out = vec![];
    let mut order = 0usize;
    for scheme in [&schemes.light, &schemes.dark] {
        for (name, hex) in scheme.tokens.all() {
            if let Some(rgba) = hex.as_str().strip_prefix('#').and_then(parse_hex_rgba) {
                out.push(TokenColor {
                    name: name.to_owned(),
                    rgba,
                    order,
                });
                order += 1;
            }
        }
        for (tone, hex) in &scheme.tones {
            if let Some(rgba) = hex.as_str().strip_prefix('#').and_then(parse_hex_rgba) {
                out.push(TokenColor {
                    name: format!("--tone-{tone}"),
                    rgba,
                    order,
                });
                order += 1;
            }
        }
    }
    out
}

fn role_priority(prop: &str, token: &str) -> u8 {
    if prop == "background" || prop == "background-color" {
        return match token {
            "--bg" => 0,
            "--card" => 1,
            "--scrim" => 2,
            _ => 5,
        };
    }
    if prop.starts_with("border") || prop.starts_with("outline") {
        return match token {
            "--edge" => 0,
            "--line" => 1,
            _ => 5,
        };
    }
    if matches!(prop, "color" | "fill" | "stroke" | "caret-color") {
        return match token {
            "--fg" => 0,
            "--mute" => 1,
            "--link" => 2,
            "--l" => 3,
            _ => 5,
        };
    }
    4
}

fn rgb_dist_sq(a: [u8; 4], b: [u8; 4]) -> u32 {
    let [ar, ag, ab, _] = a;
    let [br, bg, bb, _] = b;
    let dr = u32::from(ar.abs_diff(br));
    let dg = u32::from(ag.abs_diff(bg));
    let db = u32::from(ab.abs_diff(bb));
    dr * dr + dg * dg + db * db
}

fn match_token(prop: &str, digits: &str, palette: &[TokenColor]) -> Option<String> {
    let target = parse_hex_rgba(digits)?;
    let [_, _, _, target_a] = target;
    let exact = palette
        .iter()
        .filter(|t| t.rgba == target)
        .min_by_key(|t| (role_priority(prop, &t.name), t.order));
    if let Some(hit) = exact {
        return Some(hit.name.clone());
    }
    palette
        .iter()
        .filter(|t| {
            let [_, _, _, token_a] = t.rgba;
            token_a.abs_diff(target_a) <= ALPHA_TOLERANCE
        })
        .filter_map(|t| {
            let d = rgb_dist_sq(t.rgba, target);
            (d <= NEAR_THRESHOLD_SQ).then_some((d, role_priority(prop, &t.name), t.order, &t.name))
        })
        .min_by_key(|(d, prio, ord, _)| (*d, *prio, *ord))
        .map(|(_, _, _, name)| name.clone())
}

fn extract_style_ranges(html: &str) -> Vec<(usize, usize)> {
    let lower = html.to_ascii_lowercase();
    let mut out = vec![];
    let mut cursor = 0usize;
    while let Some(rest_low) = lower.get(cursor..) {
        let Some(rel_open) = rest_low.find("<style") else {
            break;
        };
        let open_pos = cursor + rel_open;
        let after_tag = open_pos + 6;
        let next_ok = lower
            .get(after_tag..)
            .and_then(|s| s.chars().next())
            .is_some_and(|c| c == '>' || c.is_ascii_whitespace() || c == '/');
        if !next_ok {
            cursor = after_tag;
            continue;
        }
        let Some(rel_gt) = lower.get(after_tag..).and_then(|s| s.find('>')) else {
            break;
        };
        let body_start = after_tag + rel_gt + 1;
        let Some(rel_close) = lower.get(body_start..).and_then(|s| s.find("</style>")) else {
            out.push((body_start, html.len()));
            break;
        };
        let body_end = body_start + rel_close;
        out.push((body_start, body_end));
        cursor = body_end + 8;
    }
    out
}

fn is_at_container(header: &str) -> bool {
    let lower = header.to_ascii_lowercase();
    AT_CONTAINERS.iter().any(|prefix| {
        lower.strip_prefix(prefix).is_some_and(|rest| {
            rest.is_empty()
                || rest.starts_with(|c: char| c.is_ascii_whitespace() || c == '(' || c == '{')
                || rest.starts_with("/*")
        })
    })
}

fn skip_comment(bytes: &[u8], pos: &mut usize, end: usize) -> bool {
    if *pos + 1 >= end || bytes.get(*pos) != Some(&b'/') || bytes.get(*pos + 1) != Some(&b'*') {
        return false;
    }
    *pos += 2;
    while *pos < end {
        if *pos + 1 < end && bytes.get(*pos) == Some(&b'*') && bytes.get(*pos + 1) == Some(&b'/') {
            *pos += 2;
            break;
        }
        *pos += 1;
    }
    true
}

fn skip_string(bytes: &[u8], pos: &mut usize, end: usize) -> bool {
    if *pos >= end {
        return false;
    }
    let Some(&q) = bytes.get(*pos) else {
        return false;
    };
    if q != b'\'' && q != b'"' {
        return false;
    }
    *pos += 1;
    while *pos < end {
        let Some(&b) = bytes.get(*pos) else {
            break;
        };
        *pos += 1;
        if b == b'\\' {
            if *pos < end {
                *pos += 1;
            }
        } else if b == q {
            break;
        }
    }
    true
}

fn skip_ws_and_comments(bytes: &[u8], pos: &mut usize, end: usize) {
    while *pos < end {
        if bytes.get(*pos).is_some_and(u8::is_ascii_whitespace) {
            *pos += 1;
            continue;
        }
        if skip_comment(bytes, pos, end) {
            continue;
        }
        break;
    }
}

fn parse_decl_prop(full: &str, decl_start: usize, decl_end: usize) -> Option<(String, usize, u32)> {
    let bytes = full.as_bytes();
    let mut pos = decl_start;
    skip_ws_and_comments(bytes, &mut pos, decl_end);
    if pos >= decl_end {
        return None;
    }
    let decl_line = line_of(full, pos);
    let mut prop_buf = String::new();
    while pos < decl_end {
        if skip_comment(bytes, &mut pos, decl_end) {
            continue;
        }
        if skip_string(bytes, &mut pos, decl_end) {
            return None;
        }
        let &b = bytes.get(pos)?;
        if b == b':' {
            let prop = prop_buf.trim().to_ascii_lowercase();
            if prop.is_empty() || prop.starts_with("--") {
                return None;
            }
            return Some((prop, pos + 1, decl_line));
        }
        if !b.is_ascii() {
            return None;
        }
        prop_buf.push(char::from(b));
        pos += 1;
    }
    None
}

fn scan_decl_hexes(full: &str, decl_start: usize, decl_end: usize, palette: &[TokenColor], hits: &mut Vec<CssHit>) {
    let Some((prop, val_start, decl_line)) = parse_decl_prop(full, decl_start, decl_end) else {
        return;
    };
    let bytes = full.as_bytes();
    let mut pos = val_start;
    let mut url_depth: u32 = 0;
    while pos < decl_end {
        if skip_comment(bytes, &mut pos, decl_end) || skip_string(bytes, &mut pos, decl_end) {
            continue;
        }
        let Some(&b) = bytes.get(pos) else {
            break;
        };
        if url_depth > 0 {
            if b == b'(' {
                url_depth = url_depth.saturating_add(1);
            } else if b == b')' {
                url_depth = url_depth.saturating_sub(1);
            }
            pos += 1;
            continue;
        }
        if is_url_call(bytes, pos, val_start) {
            pos += 4;
            url_depth = 1;
            continue;
        }
        if b == b'#' {
            let start = pos;
            pos += 1;
            let digits_start = pos;
            while pos < decl_end && bytes.get(pos).is_some_and(|c| is_ident_char(*c)) {
                pos += 1;
            }
            let digits = full.get(digits_start..pos).unwrap_or_default();
            if matches!(digits.len(), 3 | 4 | 6 | 8) && digits.bytes().all(|d| d.is_ascii_hexdigit()) {
                if let Some(token) = match_token(&prop, digits, palette) {
                    hits.push(CssHit {
                        prop: prop.clone(),
                        decl_line,
                        line: line_of(full, start),
                        start,
                        end: pos,
                        raw_hex: format!("#{digits}"),
                        token,
                    });
                }
            }
            continue;
        }
        pos += 1;
    }
}

fn is_url_call(bytes: &[u8], pos: usize, floor: usize) -> bool {
    let prev_ident = pos > floor && bytes.get(pos - 1).is_some_and(|c| is_ident_char(*c));
    if prev_ident {
        return false;
    }
    matches!(
        bytes.get(pos..pos + 4),
        Some([u, r, l, b'('])
            if u.eq_ignore_ascii_case(&b'u')
                && r.eq_ignore_ascii_case(&b'r')
                && l.eq_ignore_ascii_case(&b'l')
    )
}

fn block_kind_for(full: &str, seg_start: usize, pos: usize) -> BlockKind {
    let mut header_start = seg_start;
    skip_ws_and_comments(full.as_bytes(), &mut header_start, pos);
    let header = full.get(header_start..pos).unwrap_or_default().trim();
    if header.starts_with('@') {
        if is_at_container(header) {
            BlockKind::AtContainer
        } else {
            BlockKind::AtSkip
        }
    } else {
        BlockKind::Rule
    }
}

fn scan_css_range(full: &str, range_start: usize, range_end: usize, palette: &[TokenColor], hits: &mut Vec<CssHit>) {
    let bytes = full.as_bytes();
    let mut stack: Vec<BlockKind> = vec![];
    let mut seg_start = range_start;
    let mut pos = range_start;
    let mut paren_depth: u32 = 0;
    while pos < range_end {
        if skip_comment(bytes, &mut pos, range_end) || skip_string(bytes, &mut pos, range_end) {
            continue;
        }
        let Some(&b) = bytes.get(pos) else {
            break;
        };
        if b == b'(' || b == b')' {
            paren_depth = if b == b'(' {
                paren_depth.saturating_add(1)
            } else {
                paren_depth.saturating_sub(1)
            };
            pos += 1;
            continue;
        }
        if paren_depth == 0 {
            match b {
                b'{' => {
                    stack.push(block_kind_for(full, seg_start, pos));
                    seg_start = pos + 1;
                }
                b';' => {
                    if stack.last().copied() == Some(BlockKind::Rule) {
                        scan_decl_hexes(full, seg_start, pos, palette, hits);
                    }
                    seg_start = pos + 1;
                }
                b'}' => {
                    if stack.last().copied() == Some(BlockKind::Rule) {
                        scan_decl_hexes(full, seg_start, pos, palette, hits);
                    }
                    stack.pop();
                    seg_start = pos + 1;
                }
                _ => {}
            }
        }
        pos += 1;
    }
}

pub(crate) fn find_css_hits(file: &str, text: &str, schemes: &PerMode<Scheme>) -> Vec<CssHit> {
    let palette = collect_tokens(schemes);
    let mut hits = vec![];
    if is_html(file) {
        for (start, end) in extract_style_ranges(text) {
            scan_css_range(text, start, end, &palette, &mut hits);
        }
    } else {
        scan_css_range(text, 0, text.len(), &palette, &mut hits);
    }
    hits
}

pub(crate) fn fix_css_asset(file: &str, text: &str, schemes: &PerMode<Scheme>) -> Option<FileFix> {
    let hits = find_css_hits(file, text, schemes);
    if hits.is_empty() {
        return None;
    }
    let edits: Vec<TextEdit> = hits
        .iter()
        .map(|h| TextEdit {
            start: h.start,
            end: h.end,
            replacement: format!("var({})", h.token),
        })
        .collect();
    let after = apply_edits(text, &edits)?;
    if after == text {
        return None;
    }
    let records = hits
        .into_iter()
        .map(|h| FixRecord {
            rule: "css/no-restyle".to_owned(),
            file: file.to_owned(),
            at: h.prop,
            before: h.raw_hex,
            after: format!("var({})", h.token),
            line: Some(h.line),
        })
        .collect();
    let diff = unified_diff(file, text, &after);
    Some(FileFix {
        file: file.to_owned(),
        before: text.to_owned(),
        after: Some(after),
        diff,
        records,
    })
}

pub(crate) fn suggest_css_patches(
    file: &str,
    text: &str,
    schemes: &PerMode<Scheme>,
) -> Vec<(String, u32, String, FixPatch)> {
    let hits = find_css_hits(file, text, schemes);
    let mut out = Vec::with_capacity(hits.len());
    for h in hits {
        let replacement = format!("var({})", h.token);
        let edit = TextEdit {
            start: h.start,
            end: h.end,
            replacement: replacement.clone(),
        };
        let diff = apply_edits(text, &[edit]).map(|after| unified_diff(file, text, &after));
        let patch = FixPatch {
            file: file.to_owned(),
            summary: format!("replace `{}` with `{replacement}`", h.raw_hex),
            before: h.raw_hex.clone(),
            after: replacement,
            line: Some(h.line),
            pointer: None,
            diff,
        };
        out.push((h.prop, h.decl_line, h.raw_hex, patch));
    }
    out
}
