use std::path::Path;

use serde_json::Value;

use super::Files;
use crate::syntax::{CodeLang, Syntax, LANGS};

pub(super) fn files(_: &Path, _: &Value) -> std::io::Result<Files> {
    Ok(vec![
        ("web/src/gen/syntax.ts".into(), ts()?),
        ("swift/Sources/Blocks/Gen/Syntax.swift".into(), swift()?),
    ])
}

fn role(s: Syntax) -> serde_json::Result<String> {
    Ok(serde_json::to_value(s)?.as_str().unwrap_or_default().to_string())
}

fn ts() -> serde_json::Result<String> {
    let roles = Syntax::ALL
        .iter()
        .map(|s| Ok(format!("\"{}\"", role(*s)?)))
        .collect::<serde_json::Result<Vec<_>>>()?;
    let shades = Syntax::ALL
        .iter()
        .map(|s| {
            Ok(format!(
                "{}: {{ shade: \"{}\", class: \"{}\" }}",
                role(*s)?,
                s.shade(),
                s.class()
            ))
        })
        .collect::<serde_json::Result<Vec<_>>>()?;
    Ok(format!(
        "export type Role = {};\n\n\
         export type CodeLang = {{ names: readonly string[]; words: readonly string[]; line: readonly string[]; block: readonly [string, string] | null; quotes: string; multi: string; lead: readonly (readonly [string, Role])[]; caps: boolean; calls: boolean; vars: boolean; tags: boolean; nocase: boolean; numbers: boolean }};\n\n\
         export const roles: Record<Role, {{ shade: string; class: string }}> = {{ {} }};\n\n\
         export const langs: readonly CodeLang[] = {};\n",
        roles.join(" | "),
        shades.join(", "),
        serde_json::to_string_pretty(&LANGS)?,
    ))
}

const SWIFT_FIELDS: [(&str, &str); 13] = [
    ("names", "[String]"),
    ("words", "[String]"),
    ("line", "[String]"),
    ("block", "(String, String)?"),
    ("quotes", "String"),
    ("multi", "String"),
    ("lead", "[(String, SyntaxRole)]"),
    ("caps", "Bool"),
    ("calls", "Bool"),
    ("vars", "Bool"),
    ("tags", "Bool"),
    ("nocase", "Bool"),
    ("numbers", "Bool"),
];

fn swift_lang(l: &CodeLang) -> serde_json::Result<String> {
    fn s<T: serde::Serialize + ?Sized>(v: &T) -> serde_json::Result<String> {
        serde_json::to_string(v)
    }
    let block = l.block.map_or(Ok("nil".to_string()), |(a, b)| {
        Ok::<_, serde_json::Error>(format!("({}, {})", s(a)?, s(b)?))
    })?;
    let lead = l
        .lead
        .iter()
        .map(|(p, r)| Ok(format!("({}, .{})", s(p)?, role(*r)?)))
        .collect::<serde_json::Result<Vec<_>>>()?;
    Ok(format!(
        "        CodeLang(names: {}, words: {}, line: {}, block: {block}, quotes: {}, multi: {}, lead: [{}], caps: {}, calls: {}, vars: {}, tags: {}, nocase: {}, numbers: {}),\n",
        s(l.names)?,
        s(l.words)?,
        s(l.line)?,
        s(l.quotes)?,
        s(l.multi)?,
        lead.join(", "),
        l.caps,
        l.calls,
        l.vars,
        l.tags,
        l.nocase,
        l.numbers,
    ))
}

fn swift() -> serde_json::Result<String> {
    let cases = Syntax::ALL
        .iter()
        .map(|s| role(*s))
        .collect::<serde_json::Result<Vec<_>>>()?;
    let langs = LANGS.iter().map(swift_lang).collect::<serde_json::Result<String>>()?;
    let field = |f: &(&str, &str)| format!("    public let {}: {}", f.0, f.1);
    let fields = SWIFT_FIELDS.iter().map(field).collect::<Vec<_>>().join("\n");
    let params = SWIFT_FIELDS
        .iter()
        .map(|(n, t)| format!("{n}: {t}"))
        .collect::<Vec<_>>()
        .join(", ");
    let sets = SWIFT_FIELDS
        .iter()
        .map(|(n, _)| format!("        self.{n} = {n}"))
        .collect::<Vec<_>>()
        .join("\n");
    Ok(format!(
        "public enum SyntaxRole: String, Sendable, CaseIterable {{\n    case {}\n}}\n\n\
         public struct CodeLang: Sendable {{\n{fields}\n    public init({params}) {{\n{sets}\n    }}\n}}\n\n\
         public enum CodeLangs {{\n    public static let all: [CodeLang] = [\n{langs}    ]\n}}\n",
        cases.join(", "),
    ))
}
