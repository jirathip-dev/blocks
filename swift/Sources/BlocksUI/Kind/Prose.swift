import Blocks
import SwiftUI

internal struct ProseBlock: View {
    @Environment(\.look) private var look
    @Environment(\.accessibilityReduceMotion) private var reduce
    @Environment(\.folds) private var folds
    @Environment(\.inBubble) private var inBubble
    internal let block: Blocks.Text

    internal var body: some View {
        let streaming = block.streaming == true
        Group {
            if streaming, !reduce, !look.still {
                Clocked(every: Scale.blink) { now in
                    parts(Int(now.timeIntervalSinceReferenceDate / Scale.blink) % 2 == 0 ? look.palette.foreground : .clear)
                }
            } else {
                parts(streaming ? look.palette.foreground : nil)
            }
        }
        .accessibilityAddTraits(streaming ? .updatesFrequently : [])
    }

    @ViewBuilder
    private func parts(_ caret: Color?) -> some View {
        let all = block.parts ?? []
        let last = all.indices.last
        let inline = all.last.map(\.holdsText) ?? false
        let content = VStack(alignment: .leading, spacing: 12) {
            ForEach(Array(all.enumerated()), id: \.offset) { index, part in
                self.part(part, at: index, caret: index == last ? caret : nil)
            }
            if let caret, !inline { Text(Scale.caret).ui(Scale.title, .regular, look).foregroundStyle(caret) }
        }
        #if !os(watchOS)
            .textSelection(.enabled)
        #endif
        if inBubble {
            content
        } else {
            content.frame(maxWidth: 720, alignment: .leading)
        }
    }

    @ViewBuilder
    private func part(_ part: Part, at index: Int, caret: Color?) -> some View {
        let palette = look.palette
        switch part {
        case .heading(let heading):
            let sizes: [UInt8: CGFloat] = [1: 28, 2: 22]
            Spans(spans: heading.spans, caret: caret).ui(sizes[heading.level] ?? 18, .bold, look)
        case .list(let list):
            let first = Int(list.start ?? 1)
            VStack(alignment: .leading, spacing: 4) {
                ForEach(Array(list.items.enumerated()), id: \.offset) { index, item in
                    HStack(alignment: .firstTextBaseline, spacing: 8) {
                        Self.mark(item.first?.check, list.ordered ? "\(first + index)." : "•").foregroundStyle(palette.mute).frame(width: 18)
                        Spans(spans: item, caret: index == list.items.count - 1 ? caret : nil)
                    }
                }
            }
            .padding(.leading, CGFloat(list.depth ?? 0) * Token.s4)
            .ui(15, .regular, look)
        case .table(let table): self.table(table, caret: caret)
        case .quote(let quote):
            Spans(spans: quote.spans, caret: caret).ui(15, .regular, look).padding(.leading, 12)
                .overlay(alignment: .leading) { Rectangle().fill(palette.foreground).frame(width: 3) }
        case .code(let code):
            let key = "fold:\(block.id ?? ""):\(index)"
            let lines = code.text.split(separator: "\n", omittingEmptySubsequences: false)
            if let fold = code.fold.map(Int.init), lines.count > fold, !folds.open.contains(key) {
                VStack(alignment: .leading, spacing: Scale.pad) {
                    self.code(lines.prefix(fold).joined(separator: "\n"), lang: code.lang, caret: nil)
                    Button("Show all \(lines.count) lines") { folds.flip(key) }.ui(Token.fs, .regular, look)
                        .foregroundStyle(palette.foreground).frame(minHeight: 44)
                }
            } else {
                self.code(code.text, lang: code.lang, caret: caret)
            }
        case .rule: Rectangle().fill(palette.edge).frame(height: 1)
        case .para(let para): Spans(spans: para.spans, caret: caret).ui(15, .regular, look)
        case .unknown: Spans(spans: []).ui(15, .regular, look)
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

    private func table(_ table: PartTable, caret: Color?) -> some View {
        let leans: [CellAlign: HorizontalAlignment] = [.center: .center, .end: .trailing]
        let align = table.align ?? []
        let lean = { (index: Int) in align.indices.contains(index) ? leans[align[index]] ?? .leading : .leading }
        let lastRow = table.rows.count - 1
        return ScrollView(.horizontal) {
            Grid(alignment: .leading, horizontalSpacing: Token.s4, verticalSpacing: Scale.gap) {
                GridRow {
                    ForEach(Array(table.head.enumerated()), id: \.offset) { index, cell in
                        Spans(spans: cell, caret: table.rows.isEmpty && index == table.head.count - 1 ? caret : nil)
                            .ui(Scale.title, .bold, look).gridColumnAlignment(lean(index))
                    }
                }
                Rectangle().fill(look.palette.edge).frame(height: 1).gridCellUnsizedAxes(.horizontal)
                ForEach(Array(table.rows.enumerated()), id: \.offset) { row, cells in
                    GridRow {
                        ForEach(Array(cells.enumerated()), id: \.offset) { index, cell in
                            Spans(spans: cell, caret: row == lastRow && index == cells.count - 1 ? caret : nil)
                                .ui(Scale.title, .regular, look)
                        }
                    }
                }
            }
            .padding(Token.s2)
        }
        .overlay { Rectangle().stroke(look.palette.edge, lineWidth: 1) }
    }

    private func code(_ text: String, lang: String?, caret: Color?) -> some View {
        Text(Spans.caret(AttributedString(text), caret)).font(.system(size: 13, design: .monospaced))
            .frame(maxWidth: .infinity, alignment: .leading).padding(12).background(look.palette.background)
            .overlay(alignment: .topTrailing) {
                Text(lang ?? "").ui(11, .regular, look).foregroundStyle(look.palette.mute).padding(6)
            }
    }
}

extension Part {
    fileprivate var holdsText: Bool {
        switch self {
        case .heading(let p): !p.spans.isEmpty
        case .para(let p): !p.spans.isEmpty
        case .quote(let p): !p.spans.isEmpty
        case .list(let p): !(p.items.last ?? []).isEmpty
        case .table(let p): !((p.rows.last ?? p.head).last ?? []).isEmpty
        case .code: true
        case .rule, .unknown: false
        }
    }
}

private struct Spans: View {
    @Environment(\.look) private var look
    fileprivate let spans: [Span]
    fileprivate var caret: Color?

    fileprivate var body: some View {
        if spans.contains(where: Self.pictured) {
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

    private func text(_ spans: [Span], _ caret: Color?) -> some View {
        Text(Self.caret(spans.reduce(into: AttributedString()) { text, span in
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
        }, caret))
        .tint(look.palette.foreground).modifier(Follows())
    }

    fileprivate static func caret(_ text: AttributedString, _ caret: Color?) -> AttributedString {
        guard let caret else { return text }
        var sign = AttributedString(Scale.caret)
        sign.foregroundColor = caret
        return text + sign
    }
}
