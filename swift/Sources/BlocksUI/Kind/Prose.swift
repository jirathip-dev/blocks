import Blocks
import SwiftUI

internal struct ProseBlock: View {
    @Environment(\.look) private var look
    @Environment(\.accessibilityReduceMotion) private var reduce
    @Environment(\.folds) private var folds
    @Environment(\.proseContext) private var proseContext
    #if os(iOS)
        @Environment(\.horizontalSizeClass) private var sizeClass
    #endif
    internal let block: Blocks.Text

    private var compactWidth: Bool {
        #if os(iOS)
            sizeClass == .compact
        #else
            false
        #endif
    }

    internal var body: some View {
        let streaming = block.streaming == true
        let metrics = look.proseMetrics(context: proseContext, rhythm: block.rhythm, compact: compactWidth)
        Group {
            if streaming, !reduce, !look.still {
                Clocked(every: Scale.blink) { now in
                    parts(
                        Int(now.timeIntervalSinceReferenceDate / Scale.blink) % 2 == 0 ? look.palette.lead : .clear,
                        metrics: metrics
                    )
                }
            } else {
                parts(streaming ? look.palette.lead : nil, metrics: metrics)
            }
        }
        .accessibilityAddTraits(streaming ? .updatesFrequently : [])
        .environment(\.citeSources, block.sources)
    }

    @ViewBuilder
    private func parts(_ caret: Color?, metrics: ProseMetrics) -> some View {
        let all = block.parts ?? []
        let last = all.indices.last
        let streaming = block.streaming == true
        let trailing = all.last.map(\.needsTrailingCaret) ?? true
        let footnote = block.style?.rawValue == "footnote" && block.rhythm == nil
        let bodySize = footnote ? Double(Scale.meta) : metrics.bodySize
        let bodyLine = footnote ? Double(Scale.meta) * metrics.leading : metrics.lineHeight
        let content = VStack(alignment: .leading, spacing: 0) {
            ForEach(Array(all.enumerated()), id: \.offset) { index, part in
                let prev = index > 0 ? Self.kind(all[index - 1]) : nil
                let gap = CGFloat(metrics.gapBefore(prev: prev, curr: Self.kind(part)))
                self.part(
                    part, at: index, metrics: metrics, bodySize: bodySize, bodyLine: bodyLine,
                    caret: index == last ? caret : nil, streaming: streaming
                )
                .padding(.top, gap)
            }
            if let caret, trailing {
                let gap = all.last.map { CGFloat(metrics.gapBefore(prev: Self.kind($0), curr: .para)) } ?? 0
                Spans.caretSlot(caret, fontSize: bodySize, lineHeight: bodyLine)
                    .padding(.top, gap)
            }
        }
        .foregroundStyle(look.palette.tone(block.tone?.rawValue) ?? (footnote ? look.palette.mute : look.palette.foreground))
        #if !os(watchOS)
            .textSelection(.enabled)
        #endif
        if let measure = metrics.measure {
            content.frame(maxWidth: CGFloat(measure), alignment: .leading)
        } else {
            content
        }
    }

    @ViewBuilder
    private func part(
        _ part: Part, at index: Int, metrics: ProseMetrics, bodySize: Double, bodyLine: Double,
        caret: Color?, streaming: Bool
    ) -> some View {
        let palette = look.palette
        let bodyFont = CGFloat(bodySize)
        let bodySpace = CGFloat(max(0, bodyLine - bodySize))
        switch part {
        case .heading(let heading):
            let hSize = metrics.headingSize(heading.level)
            let hLine = metrics.headingLineHeight(heading.level)
            let weight: Font.Weight = heading.level <= 2 ? .bold : .semibold
            Spans(spans: heading.spans, fontSize: hSize, lineHeight: hLine, caret: caret)
                .ui(CGFloat(hSize), weight, look)
                .lineSpacing(CGFloat(max(0, hLine - hSize)))
                .tracking(CGFloat(metrics.headingTracking(heading.level)))
        case .list(let list):
            let first = Int(list.start ?? 1)
            VStack(alignment: .leading, spacing: CGFloat(metrics.listItemGap)) {
                ForEach(Array(list.items.enumerated()), id: \.offset) { itemIndex, item in
                    HStack(alignment: .firstTextBaseline, spacing: Token.s2) {
                        Self.mark(item.first?.check, list.ordered ? "\(first + itemIndex)." : "•")
                            .foregroundStyle(palette.mute)
                            .frame(minWidth: CGFloat(metrics.indent), alignment: .leading)
                        Spans(
                            spans: item, fontSize: bodySize, lineHeight: bodyLine,
                            caret: itemIndex == list.items.count - 1 ? caret : nil
                        )
                    }
                }
            }
            .padding(.leading, CGFloat(list.depth ?? 0) * CGFloat(metrics.indent))
            .ui(bodyFont, .regular, look)
            .lineSpacing(bodySpace)
        case .table(let table):
            self.table(table, metrics: metrics, caret: caret)
        case .quote(let quote):
            Spans(spans: quote.spans, fontSize: bodySize, lineHeight: bodyLine, caret: caret)
                .ui(bodyFont, .regular, look)
                .lineSpacing(bodySpace)
                .foregroundStyle(palette.mute)
                .padding(.leading, CGFloat(metrics.quotePadStart))
                .padding(.vertical, CGFloat(metrics.quotePadBlock))
                .overlay(alignment: .leading) { Rectangle().fill(palette.edge).frame(width: Scale.mark) }
        case .code(let code):
            let key = "fold:\(block.id ?? ""):\(index)"
            let lines = code.text.split(separator: "\n", omittingEmptySubsequences: false)
            if let fold = Part.codeFold(code.fold, lines: lines.count, streaming: streaming), !folds.open.contains(key) {
                VStack(alignment: .leading, spacing: Scale.pad) {
                    ProseCode(
                        shown: lines.prefix(fold).joined(separator: "\n"), copy: code.text,
                        lang: code.lang, metrics: metrics, caret: nil, highlight: code.highlight,
                        numbers: code, block: block.id
                    )
                    Button("Show all \(lines.count) lines") { folds.flip(key) }.ui(Token.fs, .regular, look)
                        .foregroundStyle(palette.foreground).frame(minHeight: 44)
                }
            } else {
                ProseCode(
                    shown: code.text, copy: code.text, lang: code.lang, metrics: metrics, caret: caret,
                    highlight: code.highlight, numbers: code, block: block.id
                )
            }
        case .rule:
            Rectangle().fill(palette.edge).frame(height: 1)
        case .para(let para):
            Spans(spans: para.spans, fontSize: bodySize, lineHeight: bodyLine, caret: caret)
                .ui(bodyFont, .regular, look)
                .lineSpacing(bodySpace)
        case .unknown:
            Spans(spans: [], fontSize: bodySize, lineHeight: bodyLine)
                .ui(bodyFont, .regular, look)
                .lineSpacing(bodySpace)
        }
    }

    private static func kind(_ part: Part) -> ProsePartKind {
        switch part {
        case .heading(let h): .heading(h.level)
        case .para: .para
        case .quote: .quote
        case .list(let l): (l.depth ?? 0) > 0 ? .nestedList : .list
        case .code: .code
        case .table: .table
        case .rule: .rule
        case .unknown: .para
        }
    }
}

extension ProseBlock {
    @ViewBuilder
    fileprivate static func mark(_ check: Bool?, _ bullet: String) -> some View {
        if let check {
            Image(systemName: check ? "checkmark.square" : "square").accessibilityLabel(check ? "Done" : "To do")
        } else {
            Text(bullet)
        }
    }

    private func table(_ table: PartTable, metrics: ProseMetrics, caret: Color?) -> some View {
        let leans: [CellAlign: HorizontalAlignment] = [.center: .center, .end: .trailing]
        let align = table.align ?? []
        let lean = { (index: Int) in align.indices.contains(index) ? leans[align[index]] ?? .leading : .leading }
        let lastRow = table.rows.count - 1
        let cellSize = metrics.tableSize
        let cellLine = cellSize * metrics.leading
        let cellSpace = CGFloat(max(0, cellLine - cellSize))
        return ScrollView(.horizontal) {
            Grid(
                alignment: .leading,
                horizontalSpacing: CGFloat(metrics.tablePadInline),
                verticalSpacing: CGFloat(metrics.tablePadBlock)
            ) {
                GridRow {
                    ForEach(Array(table.head.enumerated()), id: \.offset) { index, cell in
                        Spans(
                            spans: cell, fontSize: cellSize, lineHeight: cellLine,
                            caret: table.rows.isEmpty && index == table.head.count - 1 ? caret : nil
                        )
                        .ui(CGFloat(cellSize), .bold, look)
                        .lineSpacing(cellSpace)
                        .gridColumnAlignment(lean(index))
                    }
                }
                Rectangle().fill(look.palette.edge).frame(height: 1).gridCellUnsizedAxes(.horizontal)
                ForEach(Array(table.rows.enumerated()), id: \.offset) { row, cells in
                    GridRow {
                        ForEach(Array(cells.enumerated()), id: \.offset) { index, cell in
                            Spans(
                                spans: cell, fontSize: cellSize, lineHeight: cellLine,
                                caret: row == lastRow && index == cells.count - 1 ? caret : nil
                            )
                            .ui(CGFloat(cellSize), .regular, look)
                            .lineSpacing(cellSpace)
                        }
                    }
                }
            }
            .padding(.vertical, CGFloat(metrics.tablePadBlock))
            .padding(.horizontal, CGFloat(metrics.tablePadInline))
        }
        .overlay { Rectangle().stroke(look.palette.edge, lineWidth: 1) }
    }
}

internal struct ProseCode: View {
    @Environment(\.act) private var act
    internal let shown: String
    internal let copy: String
    internal let lang: String?
    internal let metrics: ProseMetrics
    internal let caret: Color?
    internal var highlight: [UInt32]? = nil
    internal var numbers: PartCode? = nil
    internal var block: String? = nil

    internal var body: some View {
        CodeBox(
            shown: shown, copy: copy, label: lang, caret: caret, highlight: highlight, metrics: metrics,
            runs: codeLang(lang) == nil ? nil : codeLines(lang, copy), gutter: gutter
        )
    }

    private var gutter: CodeGutter? { Self.gutter(numbers, block: block, act: act) }

    internal static func gutter(_ n: PartCode?, block: String?, act: @escaping @MainActor (BlockAction) -> Void) -> CodeGutter? {
        guard let n, n.first != nil || n.line != nil || n.mark != nil else { return nil }
        let first = Int(n.first ?? 1)
        let mark = n.mark.map { Int($0) }
        guard let action = n.line else { return CodeGutter(first: first, mark: mark, tap: nil) }
        let tap: @MainActor (Int) -> Void = { line in
            act(BlockAction(action: action, block: block, values: ["line": JSONValue.number(Double(line))]))
        }
        return CodeGutter(first: first, mark: mark, tap: tap)
    }
}

extension Part {
    fileprivate var needsTrailingCaret: Bool {
        switch self {
        case .rule, .unknown: true
        case .heading, .para, .quote, .list, .table, .code: false
        }
    }
}

private struct Spans: View {
    @Environment(\.look) private var look
    @Environment(\.citeSources) private var sources
    fileprivate let spans: [Span]
    fileprivate let fontSize: Double
    fileprivate let lineHeight: Double
    fileprivate var caret: Color?

    fileprivate var body: some View {
        if spans.isEmpty, let caret {
            Self.caretSlot(caret, fontSize: fontSize, lineHeight: lineHeight)
        } else if spans.contains(where: Self.pictured) {
            let runs = Self.runs(spans)
            VStack(alignment: .leading, spacing: Scale.pad) {
                ForEach(Array(runs.enumerated()), id: \.offset) { index, run in
                    if let image = run.first, run.count == 1, Self.pictured(image) {
                        Picture(src: image.image ?? "", alt: image.text, fit: true)
                            .frame(maxWidth: .infinity, alignment: .leading).accessibilityLabel(image.text)
                    } else {
                        text(run, index == runs.count - 1 ? caret : nil)
                    }
                }
            }
        } else {
            text(spans, caret)
        }
    }

    private static func pictured(_ span: Span) -> Bool { span.image.map(linkable) ?? false }

    private static func runs(_ spans: [Span]) -> [[Span]] {
        spans.reduce(into: [[Span]]()) { runs, span in
            if pictured(span) || runs.last?.first.map(pictured) ?? true { runs.append([span]) } else { runs[runs.count - 1].append(span) }
        }
    }

    @ViewBuilder
    private func text(_ spans: [Span], _ caret: Color?) -> some View {
        if spans.contains(where: { $0.cite != nil }) {
            Self.withCaret(cited(spans), fontSize: fontSize, caret: caret)
                .textRenderer(CitePills(fill: look.palette.card, edge: look.palette.edge))
                .tint(look.palette.foreground).modifier(Follows())
        } else {
            Self.withCaret(Text(attributed(spans)), fontSize: fontSize, caret: caret)
                .tint(look.palette.foreground).modifier(Follows())
        }
    }

    private func cited(_ spans: [Span]) -> SwiftUI.Text {
        var out = Text("")
        var run: [Span] = []
        for span in spans {
            guard let n = span.cite else {
                run.append(span)
                continue
            }
            out = Text("\(out)\(Text(attributed(run)))\(CitePills.pill(n, fontSize: fontSize, sources: sources, palette: look.palette))")
            run = []
        }
        return Text("\(out)\(Text(attributed(run)))")
    }

    private func attributed(_ spans: [Span]) -> AttributedString {
        spans.reduce(into: AttributedString()) { text, span in
            if let keys = span.kbd, !keys.isEmpty {
                for (index, key) in keys.enumerated() {
                    if index > 0 { text += AttributedString(" ") }
                    var cap = AttributedString(" \(Kbd.resolve(key)) ")
                    cap.inlinePresentationIntent = .code
                    cap.foregroundColor = look.palette.foreground
                    cap.backgroundColor = look.palette.line
                    text += cap
                }
                return
            }
            var run = AttributedString(span.text)
            let marks: [(Bool?, InlinePresentationIntent)] = [
                (span.bold, .stronglyEmphasized), (span.italic, .emphasized), (span.code, .code),
                (span.strike, .strikethrough),
            ]
            run.inlinePresentationIntent = marks.reduce(into: []) { if $1.0 == true { $0.insert($1.1) } }
            if span.strike == true { run.strikethroughStyle = .single }
            if let link = span.link, linkable(link), let url = URL(string: link) {
                (run.link, run.underlineStyle, run.foregroundColor) = (url, .single, look.palette.foreground)
            }
            text += run
        }
    }

    fileprivate static func codeText(_ shown: String, fontSize: Double, caret: Color?) -> SwiftUI.Text {
        Self.withCaret(Text(shown), fontSize: fontSize, caret: caret)
    }

    fileprivate static func withCaret(_ base: SwiftUI.Text, fontSize: Double, caret: Color?) -> SwiftUI.Text {
        guard let caret else { return base }
        let mark = caretInline(caret, fontSize: fontSize)
        return Text("\(base)\(mark)")
    }

    fileprivate static func caretInline(_ color: Color, fontSize: Double) -> SwiftUI.Text {
        let gap = CGFloat(fontSize * ProseConstants.caretGap)
        let width = CGFloat(fontSize * ProseConstants.caretWidth)
        let height = CGFloat(fontSize * (ProseConstants.caretHeight + ProseConstants.caretDrop * 2))
        let img = Image(size: CGSize(width: gap + width, height: height)) { ctx in
            ctx.fill(Path(CGRect(x: gap, y: 0, width: width, height: height)), with: .color(color))
        }
        return Text(img)
    }

    fileprivate static func caretSlot(_ color: Color, fontSize: Double, lineHeight: Double) -> some View {
        let width = CGFloat(fontSize * ProseConstants.caretWidth)
        let height = CGFloat(fontSize * ProseConstants.caretHeight)
        return Rectangle()
            .fill(color)
            .frame(width: width, height: height)
            .frame(height: CGFloat(lineHeight), alignment: .center)
    }
}
