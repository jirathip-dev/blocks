use crate::guard::cx::{each_except, Cx};
use crate::guard::{Rule, Seen, Severity};

pub(super) const RULE: Rule = Rule {
    id: "guard/no-inline-waiver",
    severity: Severity::Error,
    since: 18,
    what: "an inline waiver or suppression attribute or comment appears in screen JSON",
    fix: "Remove inline suppressions from the screen JSON; record waivers only in `.blocks/baseline/<screen>.json` with a non-empty `reason`.",
};

const PAYLOAD_KEYS: &[&str] = &["state", "values", "set", "props", "copy", "cursor"];

const WAIVER_KEYS: &[&str] = &[
    "blocksignore",
    "blockswaive",
    "blocksdisable",
    "blockssuppress",
    "guardignore",
    "guardwaive",
    "guarddisable",
    "guardsuppress",
    "ignorerules",
    "suppressrules",
    "waiverules",
    "noguard",
    "xblocksignore",
    "xguardignore",
    "$ignore",
    "$waive",
    "$suppress",
    "contractwaive",
    "contractwaiver",
    "contractwaivers",
    "contractignore",
];

const INLINE_DIRECTIVES: &[&str] = &[
    "blocks-ignore",
    "blocks-disable",
    "blocks-waive",
    "guard-ignore",
    "guard-disable",
    "guard-waive",
    "contract-waive",
    "contract-ignore",
    "no-guard",
];

pub(super) fn is_waiver_key(key: &str) -> bool {
    let norm: String = key
        .chars()
        .filter(|c| *c != '-' && *c != '_')
        .map(|c| c.to_ascii_lowercase())
        .collect();
    WAIVER_KEYS.contains(&norm.as_str())
}

fn is_comment_key(key: &str) -> bool {
    matches!(key.to_ascii_lowercase().as_str(), "$comment" | "_comment" | "//")
}

fn has_inline_directive(text: &str) -> bool {
    let lc = text.to_ascii_lowercase();
    INLINE_DIRECTIVES.iter().any(|d| lc.contains(d))
}

fn has_comment_directive(text: &str) -> bool {
    if has_inline_directive(text) {
        return true;
    }
    let lc = text.to_ascii_lowercase();
    lc.contains("suppress") || lc.contains("waive") || lc.contains("ignore")
}

pub(super) fn check(cx: &Cx, out: &mut Vec<Seen>) {
    for b in &cx.blocks {
        each_except(b.o, PAYLOAD_KEYS, &mut |_, k, v| {
            if is_waiver_key(k) {
                out.push(RULE.saw(&b.at, format!("inline waiver attribute `{k}`")));
            } else if let Some(s) = v.as_str() {
                if is_comment_key(k) && has_comment_directive(s) {
                    out.push(RULE.saw(&b.at, format!("inline waiver comment `{k}`: {s}")));
                } else if !is_comment_key(k) && has_inline_directive(s) {
                    out.push(RULE.saw(&b.at, format!("inline waiver directive in `{k}`: {s}")));
                }
            }
        });
    }
}
