use blocks_core::theme;
use blocks_html::site::Look;
use serde_json::Value;

/// The site's nine looks: the name a page stores and the label its switcher shows; the first is the one a page is written in.
pub const NAMES: [(&str, &str); 9] = [
    ("default", "Default"),
    ("clean", "Clean"),
    ("slate", "Slate"),
    ("editorial", "Editorial"),
    ("air", "Air"),
    ("compact", "Compact"),
    ("paper", "Paper"),
    ("terminal", "Terminal"),
    ("playful", "Playful"),
];

/// Each look in `NAMES` from `site/looks.json`: its scheme pair (the crate's default pair when it names none) and its style.
pub fn all() -> Result<Vec<(&'static str, &'static str, Look)>, String> {
    let file: Value = serde_json::from_str(include_str!("../looks.json")).map_err(|e| e.to_string())?;
    NAMES
        .iter()
        .map(|(name, label)| {
            let at = |k: &str| file.get(name).and_then(|l| l.get(k)).cloned();
            let schemes = match at("schemes") {
                Some(s) => serde_json::from_value(s),
                None => Ok(theme::default().clone()),
            };
            let style = serde_json::from_value(at("style").unwrap_or_default());
            let look = Look {
                schemes: schemes.map_err(|e| format!("{name}: {e}"))?,
                style: style.map_err(|e| format!("{name}: {e}"))?,
            };
            Ok((*name, *label, look))
        })
        .collect()
}

/// The look switcher's rules: each look's code row, its colour swatches and the `Look: <label> ▾` its menu shows.
pub fn css(looks: &[(&str, &str, Look)]) -> String {
    let mut out = String::new();
    let rows: Vec<String> = looks
        .iter()
        .map(|(id, _, _)| format!("html[data-look={id}]:not([data-shared]) [data-id=code-{id}] .rs"))
        .collect();
    out.push_str(&format!(
        "[data-id^=code-] .rs{{display:none}}html:not([data-look]) [data-id=code-default] .rs,{}{{display:revert}}\n",
        rows.join(",")
    ));
    let worn: Vec<String> = looks
        .iter()
        .map(|(id, _, _)| format!("html[data-look={id}]:not([data-shared]) [data-id=sw-{id}]"))
        .collect();
    out.push_str(&format!(
        "[data-block=list][data-id^=sw-]{{display:none}}html:not([data-look]) [data-id=sw-default],{}{{display:revert}}\n",
        worn.join(",")
    ));
    let named = looks
        .iter()
        .skip(1)
        .map(|(id, label, _)| (format!("[data-look={id}]:not([data-shared])"), *label));
    for (at, label) in named.chain([("[data-shared]".to_string(), "Shared")]) {
        out.push_str(&format!(
            "html{at} [data-menu=tb-look]>span{{display:none}}html{at} [data-menu=tb-look]::before{{content:\"Look: {label} ▾\"}}\n"
        ));
    }
    out
}
