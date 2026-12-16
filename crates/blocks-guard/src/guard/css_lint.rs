use crate::guard::Seen;
use blocks_core::{theme, Block};

struct Decl {
    line: u32,
    prop: String,
    value: String,
}

struct RuleBlock {
    header: String,
    line: u32,
    in_keyframes: bool,
    decls: Vec<Decl>,
}

const PARTS: [&str; 6] = ["title", "subtitle", "badge", "value", "figure", "actions"];
const CHEAP_MOTION: [&str; 2] = ["transform", "opacity"];
const BLUR_TOKENS: [&str; 4] = ["--glass-blur", "--blur-peek", "--overlay-blur", "--shell-blur"];
const MUTED_TOKENS: [&str; 5] = ["--mute", "--muted", "--sub", "--gray", "--grey"];
const COLORED_EXACT: [&str; 12] = [
    "--l", "--g", "--a", "--r", "--p", "--c", "--accent", "--tint", "--wash", "--ok", "--warn", "--bad",
];
const COLORED_PREFIX: [&str; 6] = ["--fk-", "--cat-", "--tone-", "--info", "--brand", "--primary"];
const PAINT_EXACT: [&str; 16] = [
    "color",
    "colour",
    "fill",
    "stroke",
    "background",
    "outline",
    "box-shadow",
    "text-shadow",
    "text-decoration",
    "column-rule",
    "-webkit-text-stroke",
    "border",
    "border-top",
    "border-right",
    "border-bottom",
    "border-left",
];
const PAINT_BORDER: [&str; 6] = [
    "border-block",
    "border-block-start",
    "border-block-end",
    "border-inline",
    "border-inline-start",
    "border-inline-end",
];
const NAMED_COLOURS: [&str; 32] = [
    "black", "white", "red", "green", "blue", "yellow", "orange", "purple", "pink", "gray", "grey", "silver", "navy",
    "teal", "aqua", "cyan", "magenta", "fuchsia", "lime", "maroon", "olive", "indigo", "violet", "coral", "crimson",
    "gold", "tomato", "salmon", "brown", "tan", "beige", "ivory",
];

/// What the static `css/` guard rules see in stylesheet `text` (at `file`, if named).
#[must_use]
pub fn lint_css(text: &str, file: Option<&str>) -> Vec<Seen> {
    let mut out = vec![];
    for block in parse_blocks(text) {
        check_anti_slop(&block, file, &mut out);
        check_fixed_width(&block, file, &mut out);
        check_motion(&block, file, &mut out);
        check_raw_colour(&block, file, &mut out);
        check_private_selector(&block, file, &mut out);
    }
    out
}

fn saw(rule: &str, file: Option<&str>, line: u32, detail: String) -> Seen {
    Seen {
        rule: rule.into(),
        at: String::new(),
        detail,
        file: file.map(String::from),
        line: Some(line),
        ..Seen::default()
    }
}

fn strip_comments(text: &str) -> String {
    let mut out = String::with_capacity(text.len());
    let mut chars = text.chars().peekable();
    while let Some(c) = chars.next() {
        if c == '/' && chars.peek() == Some(&'*') {
            chars.next();
            out.push(' ');
            out.push(' ');
            while let Some(inner) = chars.next() {
                if inner == '*' && chars.peek() == Some(&'/') {
                    chars.next();
                    out.push(' ');
                    out.push(' ');
                    break;
                }
                out.push(if inner == '\n' { '\n' } else { ' ' });
            }
        } else {
            out.push(c);
        }
    }
    out
}

fn line_at(text: &str, byte_idx: usize) -> u32 {
    let prefix = text.get(..byte_idx).unwrap_or_default();
    let count = prefix.bytes().filter(|&b| b == b'\n').count() + 1;
    u32::try_from(count).unwrap_or(u32::MAX)
}

fn parse_blocks(text: &str) -> Vec<RuleBlock> {
    let css = strip_comments(text);
    let mut open: Vec<RuleBlock> = vec![];
    let mut finished: Vec<RuleBlock> = vec![];
    let mut from = 0;
    for (idx, ch) in css.char_indices() {
        if !matches!(ch, '{' | '}' | ';') {
            continue;
        }
        let chunk = css.get(from..idx).unwrap_or_default();
        let ws = chunk.len() - chunk.trim_start().len();
        let line = line_at(&css, from + ws);
        if ch == '{' {
            let header = chunk.trim().to_string();
            let in_keyframes =
                open.last().is_some_and(|b| b.in_keyframes) || header.to_ascii_lowercase().starts_with("@keyframes");
            open.push(RuleBlock {
                header,
                line,
                in_keyframes,
                decls: vec![],
            });
        } else {
            if let Some((prop, val)) = chunk.split_once(':') {
                let prop = prop.trim().to_ascii_lowercase();
                let value = val.trim().to_string();
                if let Some(top) = open.last_mut().filter(|_| !prop.is_empty()) {
                    top.decls.push(Decl { line, prop, value });
                }
            }
            if ch == '}' {
                finished.extend(open.pop());
            }
        }
        from = idx + ch.len_utf8();
    }
    finished
}

fn check_anti_slop(block: &RuleBlock, file: Option<&str>, out: &mut Vec<Seen>) {
    if block.header.starts_with('@') || block.in_keyframes {
        return;
    }
    let rounded_or_card = is_card_selector(&block.header) || has_border_radius(&block.decls);
    let balanced_sides = block.decls.iter().any(|d| {
        matches!(
            d.prop.as_str(),
            "border-right" | "border-inline-end" | "border-right-width" | "border-inline-end-width"
        )
    });
    let colored_surface = is_colored_selector(&block.header)
        || block
            .decls
            .iter()
            .any(|d| matches!(d.prop.as_str(), "background" | "background-color") && has_colored_token(&d.value));
    for d in &block.decls {
        if rounded_or_card && !balanced_sides && is_start_border_prop(&d.prop) && is_visible_border(&d.value) {
            out.push(saw(
                "css/anti-slop",
                file,
                d.line,
                format!("side-tab: {}: {}", d.prop, d.value),
            ));
        }
        if matches!(d.prop.as_str(), "backdrop-filter" | "-webkit-backdrop-filter") && has_raw_blur(&d.value) {
            out.push(saw(
                "css/anti-slop",
                file,
                d.line,
                format!("backdrop-filter: {}", d.value),
            ));
        }
        if colored_surface && d.prop == "color" && is_muted_token(&d.value) {
            out.push(saw(
                "css/anti-slop",
                file,
                d.line,
                format!("gray-on-color: color: {}", d.value),
            ));
        }
    }
}

fn is_card_selector(selector: &str) -> bool {
    let lower = selector.to_ascii_lowercase();
    lower.contains(".b-card") || lower.contains("[data-card") || has_word(&lower, "card")
}

fn has_word(haystack: &str, word: &str) -> bool {
    haystack.split(|c: char| !c.is_ascii_alphanumeric()).any(|w| w == word)
}

fn has_border_radius(decls: &[Decl]) -> bool {
    decls.iter().any(|d| {
        d.prop.contains("border")
            && d.prop.contains("radius")
            && !matches!(d.value.trim().to_ascii_lowercase().as_str(), "0" | "0px" | "none")
    })
}

fn is_start_border_prop(prop: &str) -> bool {
    matches!(
        prop,
        "border-left"
            | "border-inline-start"
            | "border-left-width"
            | "border-inline-start-width"
            | "border-left-color"
            | "border-inline-start-color"
    )
}

fn is_visible_border(value: &str) -> bool {
    let lower = value.trim().to_ascii_lowercase();
    !lower.is_empty()
        && !matches!(
            lower.as_str(),
            "none" | "0" | "0px" | "transparent" | "unset" | "initial"
        )
        && !lower.starts_with("0 ")
        && !lower.starts_with("0px ")
}

fn has_raw_blur(value: &str) -> bool {
    let lower = value.to_ascii_lowercase();
    if BLUR_TOKENS.iter().any(|t| lower.contains(t)) {
        return false;
    }
    let Some((_, after)) = lower.split_once("blur(") else {
        return false;
    };
    let arg = after.split(')').next().unwrap_or_default().trim();
    !matches!(arg, "" | "0" | "0px" | "0rem" | "0em")
}

fn var_tokens(value: &str) -> Vec<String> {
    let mut out = vec![];
    let lower = value.to_ascii_lowercase();
    let mut rest = lower.as_str();
    while let Some((_, after)) = rest.split_once("var(") {
        let trimmed = after.trim_start();
        let end = trimmed
            .find(|c: char| !c.is_ascii_alphanumeric() && c != '-' && c != '_')
            .unwrap_or(trimmed.len());
        if let Some(tok) = trimmed.get(..end).filter(|t| t.starts_with("--")) {
            out.push(tok.to_string());
        }
        rest = after;
    }
    out
}

fn is_muted_token(value: &str) -> bool {
    var_tokens(value).iter().any(|t| MUTED_TOKENS.contains(&t.as_str()))
}

fn has_colored_token(value: &str) -> bool {
    var_tokens(value)
        .iter()
        .any(|t| COLORED_EXACT.contains(&t.as_str()) || COLORED_PREFIX.iter().any(|p| t.starts_with(p)))
}

fn is_colored_selector(selector: &str) -> bool {
    let lower = selector.to_ascii_lowercase();
    if lower.contains(".as-tint") || lower.contains("data-variant=\"tint\"") || lower.contains("data-variant='tint'") {
        return true;
    }
    let mut rest = lower.as_str();
    while let Some((_, after)) = rest.split_once("data-tone=") {
        let val = after
            .trim_start_matches(['"', '\''])
            .split(['"', '\'', ']', ' '])
            .next()
            .unwrap_or_default();
        if !val.is_empty() && !matches!(val, "mute" | "idle" | "neutral") {
            return true;
        }
        rest = after;
    }
    false
}

fn check_fixed_width(block: &RuleBlock, file: Option<&str>, out: &mut Vec<Seen>) {
    for d in &block.decls {
        if !matches!(d.prop.as_str(), "width" | "min-width") {
            continue;
        }
        if d.value
            .strip_suffix("px")
            .and_then(|n| n.parse::<f64>().ok())
            .is_some_and(|px| px > 390.0)
        {
            out.push(saw("css/fixed-width", file, d.line, format!("{}: {}", d.prop, d.value)));
        }
    }
}

fn check_motion(block: &RuleBlock, file: Option<&str>, out: &mut Vec<Seen>) {
    for d in &block.decls {
        if block.in_keyframes {
            if !CHEAP_MOTION.contains(&d.prop.as_str()) {
                out.push(saw("css/motion", file, d.line, format!("{} in @keyframes", d.prop)));
            }
            continue;
        }
        if !matches!(d.prop.as_str(), "transition" | "transition-property") {
            continue;
        }
        for part in d.value.split(',') {
            let first = part.split_whitespace().next().unwrap_or_default();
            let is_time = first
                .strip_suffix("ms")
                .or_else(|| first.strip_suffix('s'))
                .is_some_and(|n| n.parse::<f64>().is_ok());
            if !first.is_empty() && !CHEAP_MOTION.contains(&first) && !is_time && first != "none" {
                out.push(saw("css/motion", file, d.line, format!("{}: {first}", d.prop)));
            }
        }
    }
}

fn is_paint_prop(prop: &str) -> bool {
    !prop.starts_with("--")
        && (prop.ends_with("-color")
            || prop.ends_with("-colour")
            || PAINT_EXACT.contains(&prop)
            || PAINT_BORDER.contains(&prop))
}

fn strip_call(input: &str, name: &str) -> String {
    let mut out = String::with_capacity(input.len());
    let mut rest = input;
    while let Some((before, after)) = rest.split_once(name) {
        out.push_str(before);
        let mut depth = 1usize;
        let mut consumed = after.len();
        for (i, c) in after.char_indices() {
            if c == '(' {
                depth += 1;
            } else if c == ')' {
                depth -= 1;
                if depth == 0 {
                    consumed = i + 1;
                    break;
                }
            }
        }
        rest = after.get(consumed..).unwrap_or_default();
    }
    out.push_str(rest);
    out
}

fn check_raw_colour(block: &RuleBlock, file: Option<&str>, out: &mut Vec<Seen>) {
    let fns = [
        "rgb(",
        "rgba(",
        "hsl(",
        "hsla(",
        "hwb(",
        "lab(",
        "lch(",
        "oklab(",
        "oklch(",
        "color(",
        "color-mix(",
        "light-dark(",
    ];
    for d in &block.decls {
        if !is_paint_prop(&d.prop) {
            continue;
        }
        let cleaned = strip_call(&strip_call(&d.value.to_ascii_lowercase(), "url("), "var(");
        for token in cleaned.split(|c: char| c.is_whitespace() || matches!(c, ',' | '/' | ';')) {
            let t = token.trim();
            let hex = t.starts_with('#') && t.len() >= 4 && t.chars().skip(1).all(|c| c.is_ascii_hexdigit());
            if hex || fns.iter().any(|f| t.starts_with(f)) || NAMED_COLOURS.contains(&t) {
                out.push(saw("css/raw-colour", file, d.line, format!("{}: {t}", d.prop)));
            }
        }
    }
}

fn check_private_selector(block: &RuleBlock, file: Option<&str>, out: &mut Vec<Seen>) {
    if block.header.starts_with('@') || block.in_keyframes {
        return;
    }
    let mut rest = block.header.as_str();
    while let Some((_, after)) = rest.split_once('.') {
        let end = after
            .find(|c: char| !c.is_ascii_alphanumeric() && c != '-' && c != '_')
            .unwrap_or(after.len());
        let cls = after.get(..end).unwrap_or_default();
        let invalid = if let Some(kind_or_part) = cls.strip_prefix("b-") {
            match kind_or_part.split_once("__") {
                Some((k, p)) => !(Block::KINDS.contains(&k) && PARTS.contains(&p)),
                None => !Block::KINDS.contains(&kind_or_part),
            }
        } else if let Some(fin) = cls.strip_prefix("as-") {
            !theme::Finish::ALL.iter().any(|f| f.name() == fin)
        } else {
            false
        };
        if invalid {
            out.push(saw(
                "css/private-selector",
                file,
                block.line,
                format!(".{cls} in {}", block.header),
            ));
        }
        rest = after.get(end..).unwrap_or_default();
    }
}
