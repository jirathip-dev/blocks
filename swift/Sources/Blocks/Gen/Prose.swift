public enum ProseConstants {
    public static let sizeMin: Double = 0.75
    public static let sizeMax: Double = 2
    public static let leadingMin: Double = 1.15
    public static let leadingMax: Double = 2.2
    public static let flowMin: Double = 0.25
    public static let flowMax: Double = 2
    public static let flowScaleMin: Double = 0.25
    public static let flowScaleMax: Double = 1.5
    public static let headingKBase: Double = 0.45
    public static let headingKSlope: Double = 0.55
    public static let headingScales: [Double] = [0.68, 0.42, 0.22, 0.08]
    public static let headingLeadHigh: Double = 0.35
    public static let headingLeadLow: Double = 0.55
    public static let headingTrackHigh: Double = -0.02
    public static let headingTrackMid: Double = -0.01
    public static let gapBody: Double = 0.65
    public static let gapH1: Double = 1.35
    public static let gapH2: Double = 1.15
    public static let gapH3: Double = 0.9
    public static let gapAfterHeading: Double = 0.38
    public static let gapBlock: Double = 0.85
    public static let gapRule: Double = 1
    public static let gapList: Double = 0.22
    public static let indentBase: Double = 1.15
    public static let indentSlope: Double = 0.35
    public static let quoteIndent: Double = 0.85
    public static let quotePadBlock: Double = 0.15
    public static let codeSize: Double = 0.88
    public static let codePadBlock: Double = 0.45
    public static let codePadInline: Double = 0.65
    public static let tableSize: Double = 0.92
    public static let tablePadBlock: Double = 0.22
    public static let tablePadInline: Double = 0.45
    public static let measureEm: Double = 42
    public static let caretWidth: Double = 0.45
    public static let caretHeight: Double = 0.92
    public static let caretGap: Double = 0.18
    public static let caretDrop: Double = -0.08
    public static let compact = ProseTriple(flow: 0.5, leading: 1.4, size: 0.95)
    public static let body = ProseTriple(flow: 0.75, leading: 1.55, size: 1)
    public static let doc = ProseTriple(flow: 1, leading: 1.65, size: 1.125)

    public static func preset(_ preset: ProsePreset, fallback: ProsePreset = .body, theme: ProseTheme?) -> ProseTriple {
        switch preset {
        case .compact: theme?.compact ?? compact
        case .body: theme?.body ?? body
        case .doc: theme?.doc ?? doc
        default:
            switch fallback {
            case .compact: theme?.compact ?? compact
            case .doc: theme?.doc ?? doc
            default: theme?.body ?? body
            }
        }
    }
}

public enum ProsePartKind: Equatable, Sendable {
    case heading(UInt8), para, quote, list, nestedList, code, table, rule
}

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
