use super::super::Files;
use crate::theme::{prose, ProseTriple};

pub(super) fn files() -> Files {
    vec![("swift/Sources/Blocks/Gen/Prose.swift".into(), text())]
}

fn triple(t: ProseTriple) -> String {
    let (s, l, f) = t.raw();
    format!("ProseTriple(flow: {f}, leading: {l}, size: {s})")
}

fn text() -> String {
    let mut out = constants_block();
    out.push_str(PART_KIND);
    out.push_str(METRICS_FIELDS);
    out.push_str(METRICS_RESOLVE);
    out.push_str(METRICS_METHODS);
    out
}

const CONSTANTS: [(&str, f64); 36] = [
    ("sizeMin", prose::PROSE_SIZE_MIN),
    ("sizeMax", prose::PROSE_SIZE_MAX),
    ("leadingMin", prose::PROSE_LEADING_MIN),
    ("leadingMax", prose::PROSE_LEADING_MAX),
    ("flowMin", prose::PROSE_FLOW_MIN),
    ("flowMax", prose::PROSE_FLOW_MAX),
    ("flowScaleMin", prose::PROSE_FLOW_SCALE_MIN),
    ("flowScaleMax", prose::PROSE_FLOW_SCALE_MAX),
    ("headingKBase", prose::PROSE_HEADING_K_BASE),
    ("headingKSlope", prose::PROSE_HEADING_K_SLOPE),
    ("headingLeadHigh", prose::PROSE_HEADING_LEAD_HIGH),
    ("headingLeadLow", prose::PROSE_HEADING_LEAD_LOW),
    ("headingTrackHigh", prose::PROSE_HEADING_TRACK_HIGH),
    ("headingTrackMid", prose::PROSE_HEADING_TRACK_MID),
    ("gapBody", prose::PROSE_GAP_BODY),
    ("gapH1", prose::PROSE_GAP_H1),
    ("gapH2", prose::PROSE_GAP_H2),
    ("gapH3", prose::PROSE_GAP_H3),
    ("gapAfterHeading", prose::PROSE_GAP_AFTER_HEADING),
    ("gapBlock", prose::PROSE_GAP_BLOCK),
    ("gapRule", prose::PROSE_GAP_RULE),
    ("gapList", prose::PROSE_GAP_LIST),
    ("indentBase", prose::PROSE_INDENT_BASE),
    ("indentSlope", prose::PROSE_INDENT_SLOPE),
    ("quoteIndent", prose::PROSE_QUOTE_INDENT),
    ("quotePadBlock", prose::PROSE_QUOTE_PAD_BLOCK),
    ("codeSize", prose::PROSE_CODE_SIZE),
    ("codePadBlock", prose::PROSE_CODE_PAD_BLOCK),
    ("codePadInline", prose::PROSE_CODE_PAD_INLINE),
    ("tableSize", prose::PROSE_TABLE_SIZE),
    ("tablePadBlock", prose::PROSE_TABLE_PAD_BLOCK),
    ("tablePadInline", prose::PROSE_TABLE_PAD_INLINE),
    ("measureEm", prose::PROSE_MEASURE_EM),
    ("caretWidth", prose::PROSE_CARET_WIDTH),
    ("caretHeight", prose::PROSE_CARET_HEIGHT),
    ("caretGap", prose::PROSE_CARET_GAP),
];

fn constants_block() -> String {
    let c = triple(ProseTriple::COMPACT);
    let b = triple(ProseTriple::BODY);
    let d = triple(ProseTriple::DOC);
    let [h1, h2, h3, h4] = prose::PROSE_HEADING_SCALES;
    let mut out = String::from("public enum ProseConstants {\n");
    for (name, val) in CONSTANTS {
        out.push_str(&format!("    public static let {name}: Double = {val}\n"));
        if name == "headingKSlope" {
            out.push_str(&format!(
                "    public static let headingScales: [Double] = [{h1}, {h2}, {h3}, {h4}]\n"
            ));
        }
    }
    out.push_str(&format!(
        "    public static let caretDrop: Double = {}\n\
         \x20   public static let compact = {c}\n\
         \x20   public static let body = {b}\n\
         \x20   public static let doc = {d}\n\n\
         \x20   public static func preset(_ preset: ProsePreset, fallback: ProsePreset = .body, theme: ProseTheme?) -> ProseTriple {{\n\
         \x20       switch preset {{\n\
         \x20       case .compact: theme?.compact ?? compact\n\
         \x20       case .body: theme?.body ?? body\n\
         \x20       case .doc: theme?.doc ?? doc\n\
         \x20       default:\n\
         \x20           switch fallback {{\n\
         \x20           case .compact: theme?.compact ?? compact\n\
         \x20           case .doc: theme?.doc ?? doc\n\
         \x20           default: theme?.body ?? body\n\
         \x20           }}\n\
         \x20       }}\n\
         \x20   }}\n\
         }}\n\n",
        prose::PROSE_CARET_DROP
    ));
    out
}

const PART_KIND: &str = "\
public enum ProsePartKind: Equatable, Sendable {
    case heading(UInt8), para, quote, list, nestedList, code, table, rule
}

";

const METRICS_FIELDS: &str = "\
public struct ProseMetrics: Equatable, Sendable {
    public let size: Double
    public let leading: Double
    public let flow: Double
    public let bodySize: Double
    public let lineHeight: Double
    public let flowUnit: Double
    public let headingK: Double
    public let indent: Double
    public let listItemGap: Double
    public let quotePadStart: Double
    public let quotePadBlock: Double
    public let codeSize: Double
    public let codeLineHeight: Double
    public let codePadBlock: Double
    public let codePadInline: Double
    public let tableSize: Double
    public let tablePadBlock: Double
    public let tablePadInline: Double
    public let measure: Double?

    public init(
        size: Double, leading: Double, flow: Double,
        bodySize: Double, lineHeight: Double, flowUnit: Double,
        headingK: Double, indent: Double, listItemGap: Double,
        quotePadStart: Double, quotePadBlock: Double,
        codeSize: Double, codeLineHeight: Double,
        codePadBlock: Double, codePadInline: Double,
        tableSize: Double, tablePadBlock: Double, tablePadInline: Double,
        measure: Double?
    ) {
        self.size = size
        self.leading = leading
        self.flow = flow
        self.bodySize = bodySize
        self.lineHeight = lineHeight
        self.flowUnit = flowUnit
        self.headingK = headingK
        self.indent = indent
        self.listItemGap = listItemGap
        self.quotePadStart = quotePadStart
        self.quotePadBlock = quotePadBlock
        self.codeSize = codeSize
        self.codeLineHeight = codeLineHeight
        self.codePadBlock = codePadBlock
        self.codePadInline = codePadInline
        self.tableSize = tableSize
        self.tablePadBlock = tablePadBlock
        self.tablePadInline = tablePadInline
        self.measure = measure
    }

    private static func clamp(_ v: Double?, _ lo: Double, _ hi: Double, _ fallback: Double) -> Double {
        guard let v, v.isFinite else { return fallback }
        return min(max(v, lo), hi)
    }

";

const METRICS_RESOLVE: &str = "\
    private static func known(_ preset: ProsePreset?) -> ProsePreset? {
        switch preset {
        case .compact, .body, .doc: preset
        default: nil
        }
    }

    public static func resolve(base: Double, context: ProsePreset, rhythm: ProseRhythm?, theme: ProseTheme?, s1: Double, s2: Double) -> ProseMetrics {
        let fallback = known(context) ?? .body
        let chosen: ProsePreset
        let knobs: ProseKnobs?
        switch rhythm {
        case .prosePreset(let p):
            chosen = known(p) ?? fallback
            knobs = nil
        case .proseKnobs(let k):
            chosen = known(k.preset) ?? fallback
            knobs = k
        case nil:
            chosen = fallback
            knobs = nil
        }
        let baseTriple = ProseConstants.preset(chosen, fallback: fallback, theme: theme)
        let size = clamp(knobs?.size, ProseConstants.sizeMin, ProseConstants.sizeMax, baseTriple.size)
        let leading = clamp(knobs?.leading, ProseConstants.leadingMin, ProseConstants.leadingMax, baseTriple.leading)
        let flow = clamp(knobs?.flow, ProseConstants.flowMin, ProseConstants.flowMax, baseTriple.flow)
        let bodySize = base * size
        let lineHeight = bodySize * leading
        let flowUnit = lineHeight * flow
        let flowC = min(max(flow, ProseConstants.flowScaleMin), ProseConstants.flowScaleMax)
        let headingK = ProseConstants.headingKBase + ProseConstants.headingKSlope * flowC
        let indent = bodySize * (ProseConstants.indentBase + ProseConstants.indentSlope * flowC)
        return ProseMetrics(
            size: size, leading: leading, flow: flow,
            bodySize: bodySize, lineHeight: lineHeight, flowUnit: flowUnit,
            headingK: headingK, indent: indent, listItemGap: ProseConstants.gapList * flowUnit,
            quotePadStart: ProseConstants.quoteIndent * indent, quotePadBlock: ProseConstants.quotePadBlock * flowUnit,
            codeSize: ProseConstants.codeSize * bodySize, codeLineHeight: ProseConstants.codeSize * lineHeight,
            codePadBlock: max(s2, ProseConstants.codePadBlock * flowUnit), codePadInline: max(s2, ProseConstants.codePadInline * indent),
            tableSize: ProseConstants.tableSize * bodySize,
            tablePadBlock: max(s1, ProseConstants.tablePadBlock * flowUnit), tablePadInline: max(s2, ProseConstants.tablePadInline * indent),
            measure: chosen == .doc ? ProseConstants.measureEm * bodySize : nil
        )
    }

";

const METRICS_METHODS: &str = "\
    public func headingSize(_ level: UInt8) -> Double {
        let idx = min(max(Int(level), 1), 4) - 1
        return bodySize * (1 + ProseConstants.headingScales[idx] * headingK)
    }

    public func headingLineHeight(_ level: UInt8) -> Double {
        let ratio = level <= 2 ? 1 + (leading - 1) * ProseConstants.headingLeadHigh : 1 + (leading - 1) * ProseConstants.headingLeadLow
        return headingSize(level) * ratio
    }

    public func headingTracking(_ level: UInt8) -> Double {
        let sz = headingSize(level)
        if level <= 2 { return sz * ProseConstants.headingTrackHigh }
        if level == 3 { return sz * ProseConstants.headingTrackMid }
        return 0
    }

    public func gapBefore(prev: ProsePartKind?, curr: ProsePartKind) -> Double {
        guard let prev else { return 0 }
        let factor: Double
        switch (prev, curr) {
        case (.list, .nestedList), (.nestedList, .nestedList), (.nestedList, .list):
            factor = ProseConstants.gapList
        case (.heading, _):
            factor = ProseConstants.gapAfterHeading
        case (_, .heading(1)):
            factor = ProseConstants.gapH1
        case (_, .heading(2)):
            factor = ProseConstants.gapH2
        case (_, .heading):
            factor = ProseConstants.gapH3
        case (.rule, _), (_, .rule):
            factor = ProseConstants.gapRule
        case (.code, _), (.table, _), (_, .code), (_, .table):
            factor = ProseConstants.gapBlock
        default:
            factor = ProseConstants.gapBody
        }
        return factor * flowUnit
    }
}
";
