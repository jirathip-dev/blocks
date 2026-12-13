import Blocks
import SwiftUI

/// How the floating title pill hides while the screen scrolls: it rises, shrinks and fades; still, it only fades.
internal struct TitleHide: Equatable {
    internal let opacity: CGFloat
    internal let rise: CGFloat
    internal let scale: CGFloat

    internal init(moving: Bool, still: Bool) {
        let moves = moving && !still
        (opacity, rise, scale) = (moving ? 0 : 1, moves ? -Token.s2 : 0, moves ? Scale.dip : 1)
    }

    internal static func moving(at top: CGFloat, was: Bool) -> Bool {
        top < -Token.s4 ? true : top >= -Token.s2 ? false : was
    }
}

internal struct FloatingHeader: View {
    @Environment(\.look) private var look
    @Environment(\.accessibilityReduceMotion) private var reduce
    internal let block: Screen
    internal let moving: Bool
    internal let find: (() -> Void)?

    internal static func backLabel(_ back: String?) -> String? {
        guard let back, !back.isEmpty else { return nil }
        return back.hasPrefix("/") ? "Back" : back
    }

    internal var body: some View {
        ZStack(alignment: .top) {
            HStack(spacing: Token.s2) {
                if let back = Self.backLabel(block.back) {
                    ActButton(source: Source(action: "back")) { RoundButton(symbol: "chevron.left", ascii: "<", size: 44) }
                        .buttonStyle(.plain).accessibilityLabel(back)
                }
                Spacer(minLength: 0)
                if let find { SearchOpener(find: find) }
                ForEach(Array((block.actions ?? []).enumerated()), id: \.offset) { _, item in
                    ToolbarItemView(item: item, size: 44).buttonStyle(.plain)
                }
            }
            centre.allowsHitTesting(false)
        }
    }

    private var centre: some View {
        let title = block.title ?? ""
        let hide = TitleHide(moving: moving, still: reduce || look.still)
        let tiles = look.tiles ?? .default
        return VStack(spacing: Scale.pad) {
            HeaderFaces(figures: block.header?.figures ?? [])
            Text(title).ui(Token.meta, .medium, look).foregroundStyle(look.palette.foreground).lineLimit(1)
                .padding(.vertical, Scale.pad).padding(.horizontal, Token.s2 + Scale.pad).modifier(PillGlass())
                .opacity(hide.opacity).offset(y: hide.rise).scaleEffect(hide.scale)
                .animation(look.motion == 0 ? nil : eased(look.easing, tiles.enter * look.motion), value: moving)
        }
        .accessibilityElement(children: .ignore).accessibilityLabel(title).accessibilityAddTraits(.isHeader)
    }
}

private struct PillGlass: ViewModifier {
    @Environment(\.look) private var look
    @Environment(\.accessibilityReduceTransparency) private var opaque

    @ViewBuilder func body(content: Content) -> some View {
        if opaque {
            content.background(look.palette.card, in: Capsule()).overlay(Capsule().strokeBorder(look.palette.edge, lineWidth: 1))
        } else {
            content.surface(look, radius: 44, floating: true)
        }
    }
}

internal struct HeaderFaces: View {
    @Environment(\.look) private var look
    @Environment(\.appBlocks) private var appBlocks
    internal let figures: [Blocks.Figure]

    internal var body: some View {
        let group = figures.count > 1
        let side = group ? Token.s4 * 2 : Scale.figure
        HStack(spacing: group ? -(Token.s2 + Token.ring) : 0) {
            ForEach(Array(figures.prefix(3).enumerated()), id: \.offset) { _, figure in
                face(figure, group).frame(width: side, height: side).clipShape(.circle)
                    .overlay { if group { Circle().strokeBorder(look.palette.background, lineWidth: Token.ring) } }
            }
        }
        .accessibilityHidden(true)
    }

    @ViewBuilder private func face(_ figure: Blocks.Figure, _ group: Bool) -> some View {
        if let draw = appBlocks?.figure, let json = try? JSONValue(figure) {
            draw(json)
        } else if let src = figure.avatar, src.contains("/") || src.contains(".") {
            Picture(src: src, alt: nil)
        } else {
            Text((figure.avatar ?? "").prefix(1).uppercased()).ui(group ? Scale.cell : Scale.title, .bold, look)
                .foregroundStyle(look.palette.foreground).frame(maxWidth: .infinity, maxHeight: .infinity)
                .background(look.palette.line)
        }
    }
}

internal struct SearchOpener: View {
    internal let find: () -> Void

    internal var body: some View {
        Button(action: find) { RoundButton(symbol: "magnifyingglass", ascii: "/", size: 44) }
            .buttonStyle(.plain).accessibilityLabel("Search").accessibilityIdentifier("screen-search")
        #if !os(watchOS)
            .help("Search (⌘K / ⌘F)")
        #endif
    }
}

/// The screen's search field: sends its action with `q` 250 ms after the last key, and at once on Enter, Cancel and Clear.
internal struct ScreenFind: View {
    @Environment(\.look) private var look
    @Environment(\.act) private var act
    @State private var text: String
    @State private var sent: String
    @Binding internal var open: Bool
    internal var typing: FocusState<Bool>.Binding
    internal let search: ScreenSearch

    internal init(search: ScreenSearch, open: Binding<Bool>, typing: FocusState<Bool>.Binding) {
        (self.search, _open, self.typing) = (search, open, typing)
        _text = State(initialValue: search.value ?? "")
        _sent = State(initialValue: search.value ?? "")
    }

    internal var body: some View {
        let said = search.placeholder ?? "Search"
        HStack(spacing: Scale.gap) {
            Image(systemName: "magnifyingglass").foregroundStyle(look.palette.mute).accessibilityHidden(true)
            SwiftUI.TextField(said, text: $text).textFieldStyle(.plain).ui(Scale.title, .regular, look)
                .focused(typing).accessibilityLabel(said).accessibilityAddTraits(.isSearchField).onSubmit { commit(text) }
            Button(action: close) {
                Text(text.isEmpty ? "Cancel" : "Clear").ui(Scale.cell, .medium, look).foregroundStyle(look.palette.link)
                    .frame(minWidth: 44, minHeight: 44).contentShape(.rect)
            }
            .buttonStyle(.plain).accessibilityIdentifier("screen-search-close")
        }
        .padding(.horizontal, Token.s2 + Scale.pad).surface(look, radius: 44, floating: true)
        #if !os(watchOS)
            .onKeyPress(.escape) {
                close()
                return .handled
            }
        #endif
        .task(id: text) {
            guard text != sent, (try? await Task.sleep(for: .milliseconds(SearchRow.quiet))) != nil else { return }
            commit(text)
        }
    }

    private func close() {
        text = ""
        commit("")
        open = false
        typing.wrappedValue = false
    }

    private func commit(_ q: String) {
        guard q != sent else { return }
        sent = q
        act(BlockAction(action: search.action, values: ["q": .string(q)]))
    }
}
