use std::path::Path;

use serde_json::Value;

use super::Files;
use crate::{theme, TermColour};

pub(super) mod mood;

fn term_colours() -> serde_json::Result<String> {
    serde_json::to_string(&(0..=255).map(|i| TermColour::Index(i).shade()).collect::<Vec<_>>())
}

pub(super) fn files(_: &Path, _: &Value) -> std::io::Result<Files> {
    Ok(vec![
        ("web/src/gen/schemes.ts".into(), schemes_ts()?),
        ("swift/Sources/Blocks/Gen/Schemes.swift".into(), schemes_swift()?),
    ])
}

fn schemes_ts() -> serde_json::Result<String> {
    let tokens = theme::default()
        .light
        .tokens
        .all()
        .map(|(k, _)| format!("\"{k}\""))
        .join(" | ");
    Ok(format!(
        "export type Mode = \"dark\" | \"light\";\n\nexport type Token = {tokens};\n\n\
         export type Scheme = {{ label: string; \"color-scheme\": Mode; tokens: Record<Token, string>; tones?: Record<string, string> }};\n\n\
         export const defaultPair: Record<Mode, Scheme> = {};\n\n\
         export const defaultStyle: Record<string, string> = {};\n\n\
         export const rules = {{\n{}}};\n\n\
         export const curves = {};\n\n\
         export const cases = {};\n\n\
         export const drawn = {};\n\n\
         type Label = {{ prefix?: string; suffix?: string; case?: keyof typeof cases }};\n\n\
         export type ProseTriple = {{ size: number; leading: number; flow: number }};\n\n\
         export type ProseTheme = {{ compact?: ProseTriple; body?: ProseTriple; doc?: ProseTriple }};\n\n\
         export const proseBounds = {{ size: [{}, {}], leading: [{}, {}], flow: [{}, {}] }} as const;\n\n\
         export const proseDefaults: Record<\"compact\" | \"body\" | \"doc\", ProseTriple> = {};\n\n\
         export type Axes = {{ [K in keyof typeof rules]?: keyof (typeof rules)[K] }};\n\n\
         export type Scale = Axes & {{ space?: number; motion?: number; radius?: number; easing?: keyof typeof curves; labels?: Record<string, Label>; prose?: ProseTheme }};\n\n\
         export const termColours: readonly string[] = {};\n\n\
         export const seriesNames: readonly string[] = {};\n\n\
         export const seriesLight: readonly string[] = {};\n\n\
         export const seriesDark: readonly string[] = {};\n\n\
         export type IconMark = {{ line: [number, number][] }} | {{ shape: [number, number][] }} | {{ rect: {{ x: number; y: number; w: number; h: number; r: number }} }} | {{ circle: {{ x: number; y: number; r: number }} }};\n\n\
         export const icons: Record<string, readonly IconMark[]> = {};\n",
        serde_json::to_string_pretty(theme::default())?,
        serde_json::to_string_pretty(&std::collections::BTreeMap::from(theme::DEFAULT_STYLE))?,
        theme::AXES
            .iter()
            .map(|a| Ok(format!("  {}: {},\n", a.name, table(a.values.iter().map(|(v, rows)| (v, rows.iter().map(|r| r.css()).collect::<String>())))?)))
            .collect::<serde_json::Result<String>>()?,
        table(theme::Easing::ALL.iter().map(|v| (v, v.curve())))?,
        table(theme::LabelCase::ALL.iter().map(|v| (v, v.css())))?,
        table(theme::LabelRole::ALL.iter().filter_map(|r| Some((r, theme::Finish::Label(*r).selector()?))))?,
        theme::prose::PROSE_SIZE_MIN, theme::prose::PROSE_SIZE_MAX, theme::prose::PROSE_LEADING_MIN, theme::prose::PROSE_LEADING_MAX, theme::prose::PROSE_FLOW_MIN, theme::prose::PROSE_FLOW_MAX,
        serde_json::to_string(&std::collections::BTreeMap::from([("compact", theme::ProseTriple::COMPACT), ("body", theme::ProseTriple::BODY), ("doc", theme::ProseTriple::DOC)]))?,
        term_colours()?,
        serde_json::to_string(&theme::SERIES_NAMES)?,
        serde_json::to_string(&theme::SERIES_LIGHT)?,
        serde_json::to_string(&theme::SERIES_DARK)?,
        serde_json::to_string(&theme::ICONS.iter().map(|i| (i.name, i.marks)).collect::<std::collections::BTreeMap<_, _>>())?,
    ))
}

fn pairs<K: serde::Serialize, V: serde::Serialize>(kv: impl IntoIterator<Item = (K, V)>) -> serde_json::Result<String> {
    let out = kv
        .into_iter()
        .map(|(k, v)| {
            Ok(format!(
                "{}: {}",
                serde_json::to_string(&k)?,
                serde_json::to_string(&v)?
            ))
        })
        .collect::<serde_json::Result<Vec<_>>>()?;
    Ok(out.join(", "))
}

fn table<K: serde::Serialize, V: serde::Serialize>(rows: impl Iterator<Item = (K, V)>) -> serde_json::Result<String> {
    Ok(format!("{{ {} }}", pairs(rows)?))
}

fn scheme_swift(s: &theme::Scheme) -> serde_json::Result<String> {
    let mode = if s.mode == theme::Mode::Dark { "dark" } else { "light" };
    let tokens = pairs(s.tokens.all().map(|(k, v)| (k, v.as_str())))?;
    Ok(format!(
        "Scheme(label: {}, mode: .{mode}, tokens: [{tokens}])",
        serde_json::to_string(&s.label)?
    ))
}

fn schemes_swift() -> serde_json::Result<String> {
    let pair = theme::default();
    let style = pairs(theme::DEFAULT_STYLE)?;
    let curves = pairs(theme::Easing::ALL.iter().map(|v| (v, v.curve())))?;
    Ok(format!(
        "public enum SchemeMode: String, Codable, Equatable, Sendable {{\n    case dark, light\n}}\n\n\
         public struct Scheme: Equatable, Sendable {{\n    public let label: String\n    public let mode: SchemeMode\n    \
         public let tokens: [String: String]\n\n    \
         public init(label: String, mode: SchemeMode, tokens: [String: String]) {{\n        \
         self.label = label\n        self.mode = mode\n        self.tokens = tokens\n    }}\n}}\n\n\
         public let blocksDefaultLight = {}\n\npublic let blocksDefaultDark = {}\n\n\
         public let blocksDefaultStyle: [String: String] = [{style}]\n\n\
         public let blocksCurves: [String: String] = [{curves}]\n\n\
         public let blocksTermColours: [String] = {}\n\n\
         public let blocksSeriesLight: [String] = {}\n\n\
         public let blocksSeriesDark: [String] = {}\n\n\
         public let blocksIconSymbols: [String: String] = [{}]\n",
        scheme_swift(&pair.light)?,
        scheme_swift(&pair.dark)?,
        term_colours()?,
        serde_json::to_string(&theme::SERIES_LIGHT)?,
        serde_json::to_string(&theme::SERIES_DARK)?,
        pairs(theme::ICONS.iter().map(|i| (i.name, i.symbol)))?,
    ))
}
