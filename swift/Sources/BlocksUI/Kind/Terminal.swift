import Blocks
import SwiftUI

#if os(macOS)
    import AppKit
#endif

internal struct TerminalBlock: View {
    @Environment(\.look) private var look
    @Environment(\.act) private var act
    @Environment(\.acted) private var acted
    @Environment(\.open) private var open
    @Environment(\.terms) private var desk
    @State private var own = TermDesk()
    @State private var draft = ""
    @FocusState private var focused: Bool
    internal let block: Terminal

    private static let shown = 24
    private static let cell = Token.fs * 1266 / 2048
    private static let line = Token.s4
    private static let blink = [530, 530]

    internal var body: some View {
        let typing = (desk ?? own).typing(block.id ?? block.title)
        typing.wire(block, post: post)
        let held = block.history ?? []
        let all = held + block.rows
        let height = Self.line * CGFloat(block.input == nil ? min(all.count, block.rows.count) : Self.shown)
        let grid = VStack(alignment: .leading, spacing: 0) {
            ForEach(Array(all.enumerated()), id: \.offset) { _, r in row(r) }
        }
        .overlay(alignment: .topLeading) { caret(held.count + block.cursor.row) }
        return VStack(alignment: .leading, spacing: Scale.pad) {
            Group {
                if look.still {
                    let over = Self.line * CGFloat(all.count) > height
                    Color.clear.overlay(alignment: over ? .bottomLeading : .topLeading) { grid.fixedSize() }.clipped()
                } else {
                    ScrollView([.horizontal, .vertical]) { grid }.scrollIndicators(.hidden)
                        .defaultScrollAnchor(.bottomLeading, for: .initialOffset)
                        .defaultScrollAnchor(.bottomLeading, for: .sizeChanges)
                }
            }
            .frame(height: height).background { fitting(typing) }
            .contentShape(Rectangle()).onTapGesture { if block.input != nil { focused = true } }
            if block.input == nil {
                Text("Read only").ui(Scale.count, .regular, look).foregroundStyle(look.palette.mute).frame(height: Self.line)
            }
        }
        .background { if block.input != nil { field(typing) } }
        .font(.system(size: Token.fs, design: .monospaced)).foregroundStyle(look.palette.foreground)
        .padding(Token.s2).padding(1).frame(maxWidth: .infinity, alignment: .leading).background(look.palette.background)
        .overlay(RoundedRectangle(cornerRadius: look.tiles?.radius ?? 0).strokeBorder(look.palette.edge, lineWidth: 1))
    }

    private func post(_ a: BlockAction, _ answer: @escaping @MainActor (Bool) -> Void) {
        guard let acted else {
            act(a)
            return answer(true)
        }
        Task { @MainActor in answer(await acted(a)) }
    }

    private func fitting(_ typing: TermTyping) -> some View {
        GeometryReader { proxy in
            let fit = Terminal.fit(width: proxy.size.width, height: proxy.size.height, cellW: Self.cell, cellH: Self.line)
            let _ = typing.measured(fit)
            Color.clear.task(id: fit) {
                guard (try? await Task.sleep(for: .milliseconds(TermTyping.settle))) != nil else { return }
                typing.elapse(TermTyping.settle)
            }
        }
    }

    private func row(_ r: TermRow) -> some View {
        HStack(spacing: 0) {
            ForEach(Array(r.runs.enumerated()), id: \.offset) { _, run in self.run(run) }
        }
        .frame(width: Self.cell * CGFloat(block.cols), height: Self.line, alignment: .leading).clipped()
    }

    @ViewBuilder private func run(_ r: TermRun) -> some View {
        let palette = look.palette
        let (fg, bg) = (r.fg.map(palette.term) ?? palette.foreground, r.bg.map(palette.term))
        let (ink, back) = r.inverse == true ? (bg ?? palette.background, Optional(fg)) : (fg, bg)
        let text = Text(r.text).bold(r.bold == true).italic(r.italic == true).underline(r.underline == true)
            .foregroundStyle(ink).fixedSize()
            .frame(width: Self.cell * CGFloat(r.column), height: Self.line, alignment: .leading)
            .background(back ?? .clear).clipShape(Rectangle().inset(by: r.cells == nil ? -Self.cell : 0))
        if let link = r.link {
            Button { open(link) } label: { text }.buttonStyle(.plain)
        } else {
            text
        }
    }

    @ViewBuilder private func caret(_ at: Int) -> some View {
        let c = block.cursor
        if c.hidden != true {
            let ink = look.palette.foreground.opacity(0.5)
            let (x, y) = (Self.cell * CGFloat(c.col), Self.line * CGFloat(at))
            switch c.shape {
            case .bar?:
                ink.frame(width: Token.ring, height: Self.line).offset(x: x, y: y)
            case .underline?:
                ink.frame(width: Self.cell, height: Token.ring).offset(x: x, y: y + Self.line - Token.ring)
            default:
                Group {
                    if look.terminal {
                        Looped(holds: Self.blink) { look.palette.amber.opacity($0 == 0 ? 1 : 0) }
                    } else if focused {
                        Rectangle().fill(ink)
                    } else {
                        Rectangle().strokeBorder(look.palette.foreground, lineWidth: 1)
                    }
                }
                .frame(width: Self.cell, height: Self.line).offset(x: x, y: y)
            }
        }
    }

    private func field(_ typing: TermTyping) -> some View {
        SwiftUI.TextField("", text: $draft).focused($focused).textFieldStyle(.plain).autocorrectionDisabled()
            .accessibilityLabel("Type in \(block.title)").frame(width: 1, height: 1).opacity(0)
            .onChange(of: draft) {
                guard !draft.isEmpty else { return }
                typing.type(draft)
                draft = ""
            }
            .onChange(of: focused) { if focused { typing.focus() } else { typing.blur() } }
            #if os(iOS)
                .textInputAutocapitalization(.never)
            #endif
            #if !os(watchOS)
                .onKeyPress { typing.press(Press($0)) ? .handled : .ignored }
            #endif
            #if os(macOS)
                .onPasteCommand(of: [.plainText]) { _ in typing.paste(NSPasteboard.general.string(forType: .string) ?? "") }
            #endif
    }
}

#if !os(watchOS)
    extension Press {
        private static let names: [KeyEquivalent: String] = [
            .return: "enter", .tab: "tab", .escape: "esc", .delete: "backspace", .deleteForward: "delete", .upArrow: "up",
            .downArrow: "down", .leftArrow: "left", .rightArrow: "right", .home: "home", .end: "end", .pageUp: "page-up",
            .pageDown: "page-down",
        ]

        fileprivate init(_ k: KeyPress) {
            let m = k.modifiers
            self.init(
                key: Self.names[k.key] ?? String(k.key.character), ctrl: m.contains(.control), alt: m.contains(.option),
                shift: m.contains(.shift), meta: m.contains(.command), apple: true)
        }
    }
#endif

extension Palette {
    /// The colour a terminal's colour paints: its scheme token for 0 to 15, else the colour itself.
    internal func term(_ c: TermColour) -> Color {
        switch c.shade {
        case "--bg": background
        case "--fg": foreground
        case "--mute": mute
        case "--link": link
        case "--r": red
        case "--g": green
        case "--a": amber
        case "--p": purple
        case "--c": cyan
        case let shade: Optional(shade).flatMap(Color.hex) ?? foreground
        }
    }
}
