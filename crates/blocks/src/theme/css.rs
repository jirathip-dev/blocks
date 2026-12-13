use super::finish::write;
use super::{At, Axis, Finish, On, PerMode, Scheme, Style, AXES, DEFAULT_STYLE};

fn vars(s: &Scheme) -> String {
    let mut out: String = s
        .tokens
        .all()
        .iter()
        .map(|(k, v)| format!("{k}:{};", v.as_str()))
        .collect();
    for (name, hex) in &s.tones {
        out.push_str(&format!("--tone-{name}:{};", hex.as_str()));
    }
    out
}

pub(super) fn prose_vars(style: &Style, indent: &str, sep: &str, end: &str) -> String {
    let Some(prose) = &style.prose else {
        return String::new();
    };
    [("compact", prose.compact), ("body", prose.body), ("doc", prose.doc)]
        .into_iter()
        .filter_map(|(name, triple)| {
            let (s, l, f) = triple?.raw();
            Some(format!(
                "{indent}--pr-{name}-size:{sep}{s};{end}{indent}--pr-{name}-leading:{sep}{l};{end}{indent}--pr-{name}-flow:{sep}{f};{end}"
            ))
        })
        .collect()
}

/// Every token as a CSS variable: the tile style and the light scheme on `:root`, the dark one under `prefers-color-scheme: dark`, then the style's axes.
pub fn css(schemes: &PerMode<Scheme>, style: &Style) -> String {
    let mut tiles: std::collections::BTreeMap<&str, String> =
        DEFAULT_STYLE.iter().map(|(k, v)| (*k, (*v).to_owned())).collect();
    tiles.insert("--radius", format!("{}px", f64::from(style.radius) * 12.0));
    tiles.insert("--ease", style.easing.curve().to_owned());
    format!(
        ":root{{color-scheme:light dark;--space:{};--motion:{};{}{}{}}}@media (prefers-color-scheme: dark){{:root{{{}}}}}{}",
        f64::from(style.space),
        f64::from(style.motion),
        tiles.iter().map(|(k, v)| format!("{k}:{v};")).collect::<String>(),
        prose_vars(style, "", "", ""),
        vars(&schemes.light),
        vars(&schemes.dark),
        axes(style, |_| true)
    )
}

pub(super) fn axes(style: &Style, keep: fn(&Axis) -> bool) -> String {
    let mut out: String = AXES
        .iter()
        .filter(|a| keep(a))
        .flat_map(|a| (a.of)(style))
        .map(|rule| rule.css())
        .collect();
    for (role, label) in &style.labels {
        let on = On::Finish(Finish::Label(*role));
        out.push_str(&write(on, At::Part, &format!("text-transform:{}", label.case.css())));
        for (at, affix) in [(At::Before, &label.prefix), (At::After, &label.suffix)] {
            let text = String::from(affix.clone());
            if !text.is_empty() {
                let text = text.replace('\\', "\\\\").replace('"', "\\\"");
                out.push_str(&write(on, at, &format!("content:\"{text}\"")));
            }
        }
    }
    out
}
