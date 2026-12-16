use std::io::Write as _;

use blocks_guard::guard::{self, Finding, Outcome, Severity};

use super::args::{value, Args};

#[derive(Default, PartialEq, Eq)]
pub(crate) enum Format {
    #[default]
    Text,
    Json,
    Sarif,
}

impl Format {
    pub(crate) fn flag(&mut self, a: &str, it: &mut Args<'_>) -> Result<bool, String> {
        *self = match a {
            "--json" => Format::Json,
            "--format" => match value(it, a)?.as_str() {
                "text" => Format::Text,
                "json" => Format::Json,
                "sarif" => Format::Sarif,
                other => return Err(format!("--format {other}: not text, json or sarif")),
            },
            _ => return Ok(false),
        };
        Ok(true)
    }
}

pub(crate) fn report(format: &Format, out: Option<&String>, outcome: &Outcome, prefix: &str) -> Result<bool, String> {
    if *format != Format::Text && !prefix.is_empty() {
        std::io::stderr()
            .write_all(prefix.as_bytes())
            .map_err(|e| format!("stderr: {e}"))?;
    }
    let body = match format {
        Format::Text => format!("{prefix}{}", text(outcome)),
        Format::Json => json(outcome)?,
        Format::Sarif => json(&guard::sarif(outcome))?,
    };
    write(out, &body).map(|()| outcome.pass)
}

pub(crate) fn write(out: Option<&String>, body: &str) -> Result<(), String> {
    match out {
        Some(path) => std::fs::write(path, body).map_err(|e| format!("{path}: {e}")),
        None => std::io::stdout()
            .write_all(body.as_bytes())
            .map_err(|e| format!("stdout: {e}")),
    }
}

pub(crate) fn json<T: serde::Serialize>(v: &T) -> Result<String, String> {
    serde_json::to_string_pretty(v)
        .map(|s| s + "\n")
        .map_err(|e| e.to_string())
}

fn text(o: &Outcome) -> String {
    let mut shown: Vec<&Finding> = o.new.iter().chain(&o.warned).collect();
    shown.sort_by(|a, b| a.file.cmp(&b.file));
    let mut s = String::new();
    let mut file = "";
    for f in shown {
        if f.file != file {
            file = &f.file;
            s.push_str(&format!("{file}\n"));
        }
        let sev = if f.severity == Severity::Error { "error" } else { "warn" };
        s.push_str(&format!("  {sev:<5}  {:<24} {}\n", f.rule, f.at));
        s.push_str(&format!("         {}\n         fix: {}\n", f.message, f.fix));
        if let Some(doc) = &f.doc {
            s.push_str(&format!("         doc: {doc}\n"));
        }
        if let Some(steps) = &f.steps {
            s.push_str(&format!("         replay: blocks check --replay {steps}\n"));
        }
    }
    let verdict = if o.pass { "PASS" } else { "FAIL" };
    s.push_str(&format!(
        "{} screens checked: {} new errors, {} known, {} ignored, {} warnings. {verdict}\n",
        o.checked.len(),
        o.new.len(),
        o.known.len(),
        o.ignored.len(),
        o.warned.len()
    ));
    s
}
