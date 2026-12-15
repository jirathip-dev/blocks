import Blocks
import SwiftUI

internal struct CodeGutter {
    internal let first: Int
    internal let mark: Int?
    internal let tap: (@MainActor (Int) -> Void)?
}

internal struct CodeBox: View {
    @Environment(\.look) private var look
    @State private var copied = false
    @State private var reset: Task<Void, Never>?
    @State private var wrapped = false
    @State private var boxWidth: CGFloat = 0
    @State private var unwrappedWidth: CGFloat = 0

    internal let shown: String
    internal let copy: String
    internal let label: String?
    internal let caret: Color?
    internal let highlight: [UInt32]?
    internal var metrics: ProseMetrics? = nil
    internal var failed = false
    internal var maxHeight: CGFloat? = nil
    internal var framed = true
    internal var runs: [[SyntaxRun]]? = nil
    internal var gutter: CodeGutter? = nil

    private var codeFontSize: CGFloat { metrics.map { CGFloat($0.codeSize) } ?? Token.fs }
    private var codeLineSpace: CGFloat { metrics.map { CGFloat(max(0, $0.codeLineHeight - $0.codeSize)) } ?? 0 }
    private var codePadH: CGFloat { metrics.map { CGFloat($0.codePadInline) } ?? (Token.s2 + Scale.pad) }
    private var codePadV: CGFloat { metrics.map { CGFloat($0.codePadBlock) } ?? Token.s2 }
    private var codeMinH: CGFloat? { metrics.map { CGFloat($0.codeLineHeight) } }

    private var rowH: CGFloat {
        let line = codeMinH ?? codeFontSize + codeLineSpace + Scale.pad
        return gutter?.tap != nil && boxWidth > 0 && boxWidth < Scale.wide ? max(line, Scale.hit) : line
    }

    private var overflows: Bool {
        boxWidth > 0 && unwrappedWidth > boxWidth + 1
    }

    internal var body: some View {
        let corner = look.radius(Token.s2)
        let box = VStack(alignment: .leading, spacing: 0) {
            header(corner: corner)
            content
        }
        .background(framed ? look.palette.card : look.palette.background)
        .onGeometryChange(for: CGFloat.self) { $0.size.width } action: { w in
            boxWidth = w
            if wrapped && unwrappedWidth <= w + 1 { wrapped = false }
        }
        .background { measurer }
        .onDisappear { reset?.cancel() }

        if framed {
            box
                .overlay { RoundedRectangle(cornerRadius: corner).stroke(look.palette.edge, lineWidth: 1) }
                .clipShape(RoundedRectangle(cornerRadius: corner))
        } else {
            box
        }
    }

    @ViewBuilder
    private func header(corner: CGFloat) -> some View {
        let text = label.flatMap { $0.isEmpty ? nil : $0 }
        if text != nil || overflows || Clipboard.can {
            HStack(spacing: 0) {
                if let text {
                    Text(text)
                        .font(.system(size: Scale.count, design: .monospaced))
                        .foregroundStyle(look.palette.mute)
                        .padding(.leading, Token.s2 + Scale.pad)
                }
                Spacer(minLength: 0)
                if overflows {
                    wrapButton(corner: corner)
                }
                if Clipboard.can {
                    copyButton(corner: corner)
                }
            }
            .padding(.trailing, Scale.pad)
            .frame(minHeight: 44)
            .background(look.palette.card)
            Rectangle().fill(look.palette.edge).frame(height: 1)
        }
    }

    private func wrapButton(corner: CGFloat) -> some View {
        Button {
            wrapped.toggle()
        } label: {
            Text(wrapped ? "✓ Wrap" : "Wrap")
                .ui(Scale.count, .medium, look)
                .foregroundStyle(wrapped ? look.palette.foreground : look.palette.mute)
                .padding(.horizontal, Token.s2)
                .padding(.vertical, Scale.pad)
                .background(wrapped ? look.palette.edge : .clear)
                .clipShape(RoundedRectangle(cornerRadius: corner))
                .frame(minWidth: 44, minHeight: 44)
                .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .accessibilityLabel("Wrap lines")
        .accessibilityValue(wrapped ? "on" : "off")
    }

    private func copyButton(corner: CGFloat) -> some View {
        Button {
            Clipboard.copy(copy)
            copied = true
            reset?.cancel()
            reset = Task {
                try? await Task.sleep(for: .seconds(Scale.copied))
                if !Task.isCancelled { copied = false }
            }
        } label: {
            LookText(.button, fieldWord(copied ? "copied" : "copy"), Scale.count)
                .padding(.horizontal, Token.s2)
                .padding(.vertical, Scale.pad)
                .frame(minWidth: 44, minHeight: 44)
                .plainButton(radius: corner)
                .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .foregroundStyle(look.palette.mute)
        .accessibilityLabel(fieldWord(copied ? "copied" : "copy"))
    }

    private var measurer: some View {
        caretText(shown)
            .font(.system(size: codeFontSize, design: .monospaced))
            .padding(.horizontal, codePadH)
            .fixedSize(horizontal: true, vertical: false)
            .hidden()
            .allowsHitTesting(false)
            .accessibilityHidden(true)
            .onGeometryChange(for: CGFloat.self) { $0.size.width } action: { w in
                unwrappedWidth = w
                if wrapped && boxWidth > 0 && w <= boxWidth + 1 { wrapped = false }
            }
    }

    @ViewBuilder
    private var content: some View {
        let body = codeBody
        if wrapped {
            if let maxHeight {
                ScrollView(.vertical) { body }.frame(maxHeight: maxHeight)
            } else {
                body
            }
        } else {
            let measured = body.fixedSize(horizontal: true, vertical: false)
            if let gutter, maxHeight == nil {
                HStack(alignment: .top, spacing: 0) {
                    gutterColumn(gutter)
                    ScrollView(.horizontal, showsIndicators: true) { measured }
                }
            } else if let maxHeight {
                ScrollView([.horizontal, .vertical]) { measured }.frame(maxHeight: maxHeight)
            } else {
                ScrollView(.horizontal, showsIndicators: true) { measured }
            }
        }
    }

    @ViewBuilder
    private var codeBody: some View {
        let hl = highlightSet(highlight)
        let floorWidth = wrapped ? 0 : max(boxWidth, unwrappedWidth)
        if hl.isEmpty && runs == nil && gutter == nil {
            caretText(shown)
                .font(.system(size: codeFontSize, design: .monospaced))
                .lineSpacing(codeLineSpace)
                .foregroundStyle(look.palette.foreground)
                .frame(minWidth: floorWidth > 0 ? floorWidth : nil, maxWidth: .infinity, minHeight: codeMinH, alignment: .leading)
                .padding(.horizontal, codePadH)
                .padding(.vertical, codePadV)
        } else {
            let lines = shown.split(separator: "\n", omittingEmptySubsequences: false)
            let accent = failed ? look.palette.red : look.palette.lead
            VStack(alignment: .leading, spacing: 0) {
                if floorWidth > 0 {
                    Color.clear.frame(width: floorWidth, height: 0)
                }
                ForEach(Array(lines.enumerated()), id: \.offset) { idx, line in
                    let isLast = idx == lines.count - 1
                    let n = gutter.map { $0.first + idx }
                    let lit = hl.contains(idx + 1) || (n != nil && n == gutter?.mark)
                    let raw = line.isEmpty ? " " : String(line)
                    let text = lit ? SwiftUI.Text(raw) : lineText(idx, raw)
                    HStack(spacing: 0) {
                        if wrapped, let gutter, let n { number(gutter, n) }
                        (isLast ? caretText(text) : text)
                            .font(.system(size: codeFontSize, design: .monospaced))
                            .lineSpacing(codeLineSpace)
                            .foregroundStyle(look.palette.foreground)
                            .frame(maxWidth: .infinity, alignment: .leading)
                            .padding(.horizontal, codePadH)
                    }
                    .frame(minHeight: gutter == nil ? nil : rowH)
                    .background(lit ? accent.opacity(Token.wash) : .clear)
                    .overlay(alignment: .leading) {
                        if lit { Rectangle().fill(accent).frame(width: Scale.mark) }
                    }
                }
            }
            .padding(.vertical, codePadV)
        }
    }

    private func ink(_ role: SyntaxRole?) -> Color {
        let p = look.palette
        switch role {
        case .keyword: return p.syntax[.keyword] ?? p.purple
        case .string: return p.syntax[.string] ?? p.green
        case .comment: return p.mute
        case .number: return p.syntax[.number] ?? p.amber
        case .type: return p.syntax[.type] ?? p.cyan
        case nil: return p.foreground
        }
    }

    internal func lineText(_ idx: Int, _ raw: String) -> SwiftUI.Text {
        guard let runs, idx < runs.count, !runs[idx].isEmpty else { return SwiftUI.Text(raw) }
        return runs[idx].reduce(SwiftUI.Text("")) { text, run in
            SwiftUI.Text("\(text)\(SwiftUI.Text(run.text).foregroundStyle(ink(run.role)))")
        }
    }

    private func gutterColumn(_ g: CodeGutter) -> some View {
        let count = shown.split(separator: "\n", omittingEmptySubsequences: false).count
        return VStack(alignment: .trailing, spacing: 0) {
            ForEach(0..<count, id: \.self) { idx in
                number(g, g.first + idx).frame(minHeight: rowH)
            }
        }
        .padding(.vertical, codePadV)
        .overlay(alignment: .trailing) { Rectangle().fill(look.palette.edge).frame(width: 1) }
    }

    @ViewBuilder
    private func number(_ g: CodeGutter, _ n: Int) -> some View {
        let label = Text(String(n))
            .font(.system(size: codeFontSize, design: .monospaced))
            .foregroundStyle(g.mark == n ? look.palette.foreground : look.palette.mute)
            .padding(.horizontal, Token.s2)
        if let tap = g.tap {
            Button { tap(n) } label: {
                label.frame(minHeight: rowH, alignment: .trailing).contentShape(Rectangle())
            }
            .buttonStyle(.plain)
            .accessibilityLabel("Line \(n)")
        } else {
            label.accessibilityHidden(true)
        }
    }

    private func caretText(_ s: String) -> SwiftUI.Text {
        caretText(Text(s))
    }

    private func caretText(_ base: SwiftUI.Text) -> SwiftUI.Text {
        guard let caret else { return base }
        let fs = Double(codeFontSize)
        let gap = CGFloat(fs * ProseConstants.caretGap)
        let width = CGFloat(fs * ProseConstants.caretWidth)
        let height = CGFloat(fs * (ProseConstants.caretHeight + ProseConstants.caretDrop * 2))
        let img = Image(size: CGSize(width: gap + width, height: height)) { ctx in
            ctx.fill(Path(CGRect(x: gap, y: 0, width: width, height: height)), with: .color(caret))
        }
        return Text("\(base)\(Text(img))")
    }
}
