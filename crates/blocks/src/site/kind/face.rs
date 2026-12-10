use serde_json::Value;

use crate::site::write::{get, W};

const MASKS: [(&str, [&str; 4]); 8] = [
    ("kook", ["(", ")", "°", "v"]),
    ("owo", ["|", "|", "o", "w"]),
    ("zap", ["<", ">", "0", "_"]),
    ("tin", ["/", "\\", "o", "-"]),
    ("bit", ["[", "]", "o", "_"]),
    ("dj", ["d", "b", "·", "_"]),
    ("moss", ["{", "}", "•", "."]),
    ("cat", ["=", "=", "o", "."]),
];
const STATES: [&str; 5] = ["idle", "working", "done", "needs", "fail"];

fn fnv(seed: &str) -> u32 {
    seed.bytes()
        .fold(0x811c_9dc5, |h, b| (h ^ u32::from(b)).wrapping_mul(0x0100_0193))
}

fn mask(face: Option<&str>, seed: &str) -> (&'static str, [&'static str; 4]) {
    let picked = usize::try_from(fnv(seed) % 8).ok().and_then(|i| MASKS.get(i));
    MASKS
        .iter()
        .find(|(n, _)| Some(*n) == face)
        .or(picked)
        .copied()
        .unwrap_or(("kook", ["(", ")", "°", "v"]))
}

pub(super) fn picked(seed: &str) -> &'static str {
    mask(None, seed).0
}

fn frames([l, r, eye, mouth]: [&str; 4], state: &str) -> Vec<String> {
    let at = |e: &str, m: &str, l: &str, r: &str| format!("{l}{e}{m}{e}{r}");
    match state {
        "working" => ["-", "\\", "|", "/", "-", "\\", "|", "/"]
            .iter()
            .enumerate()
            .map(|(i, m)| at(if i < 4 { eye } else { "°" }, m, l, r))
            .collect(),
        "done" => vec![
            at("^", mouth, l, r),
            at("^", "v", "\\", "/"),
            at("^", mouth, l, r),
            at("^", "v", "\\", "/"),
            at("^", mouth, l, r),
        ],
        "needs" => vec![
            at("O", "o", "!", r),
            at("O", "o", l, "!"),
            at("O", "o", l, r),
            at("O", "o", "!", r),
        ],
        "fail" => vec![at("x", mouth, l, r), at("x", ".", l, r)],
        _ => vec![
            at(eye, mouth, l, r),
            at("-", mouth, l, r),
            at(eye, mouth, l, r),
            at("-", mouth, l, r),
            at(eye, mouth, l, r),
            at(".", mouth, l, r),
        ],
    }
}

pub(super) fn draw(w: &mut W<'_>, b: &Value) {
    let (name, parts) = mask(get(b, "face"), get(b, "name").unwrap_or_default());
    let state = match get(b, "state") {
        Some("merged") => "done",
        s => STATES.into_iter().find(|k| Some(*k) == s).unwrap_or("idle"),
    };
    w.open_block("span", "face", b, &[("data-face", name), ("data-state", state)]);
    for t in frames(parts, state) {
        w.el("i", "", &t);
    }
    w.close("span");
}
