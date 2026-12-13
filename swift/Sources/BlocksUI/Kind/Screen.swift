import Blocks
import SwiftUI

internal struct ScreenBlock: View {
    @Environment(\.look) private var look
    @Environment(\.refresh) private var refresh
    @Environment(\.screenTitle) private var shown
    @State private var finding = false
    @State private var wide = false
    @State private var rest: CGFloat?
    @State private var top: CGFloat = 0
    @State private var moving = false
    @FocusState private var typing: Bool
    @Environment(\.horizontalSizeClass) private var size
    @State private var inspecting: Bool?
    internal let block: Screen

    private var query: String? { block.search?.value.flatMap { $0.isEmpty ? nil : $0 } }
    private var opener: (() -> Void)? { block.search != nil && wide ? { reveal() } : nil }
    private var open: Binding<Bool> {
        Binding { inspecting ?? (block.pill?.open == true) } set: { inspecting = $0 }
    }

    internal var body: some View {
        Group {
            if block.header?.look == .floating {
                floating
            } else {
                standard
            }
        }
        .onGeometryChange(for: CGFloat.self) { $0.size.width } action: { wide = $0 >= Scale.wide }
        .background { keys }
        .task(id: top) {
            guard moving, (try? await Task.sleep(for: .seconds(Scale.rest))) != nil else { return }
            moving = false
        }
        .overlay(alignment: .topTrailing) {
            if let corner = block.chrome?.corner { ToolbarItemView(item: corner).padding(Token.s2) }
        }
        .safeAreaInset(edge: .bottom) {
            if block.footer != nil || block.chrome?.search != nil {
                VStack(spacing: 0) {
                    if let footer = block.footer { ScreenFooterBar(footer: footer) }
                    if let search = block.chrome?.search { SearchPill(field: search).padding(Token.s2) }
                }
            }
        }
        .modifier(Grounded())
        .modifier(BuildsUp())
        .modifier(MessagesArrive(screen: block))
        .environment(\.screenID, block.id)
        .environment(\.thai, block.locale?.lang == .th)
        .environment(\.proseContext, .doc)
        .modifier(OpensAt(at: block.at))
    }

    private var standard: some View {
        VStack(alignment: .leading, spacing: 14) {
            if let search = block.search, finding || query != nil {
                ScreenFind(search: search, open: $finding, typing: $typing)
            }
            if block.bar != false { bar }
            if let call = block.call { CallPill(call: call) }
            if let pill = block.pill { HeaderPill(pill: pill, open: open) }
            found(block.blocks ?? [])
        }
        .onGeometryChange(for: CGFloat?.self) { $0.bounds(of: .scrollView).map { -$0.minY } } action: { pulled($0) }
    }

    private var floating: some View {
        let all = block.blocks ?? []
        let pinned = all.filter(Self.composer)
        let scroll = all.filter { !Self.composer($0) }
        let content = found(scroll)
            .frame(maxWidth: .infinity, alignment: .leading)
            .padding(.top, Scale.fade + Token.s2)
            .padding(.bottom, Token.s2)
        return VStack(alignment: .leading, spacing: gap) {
            if let search = block.search, finding || query != nil {
                ScreenFind(search: search, open: $finding, typing: $typing)
            }
            VStack(alignment: .leading, spacing: Token.s2) {
                Group {
                    if look.still {
                        Color.clear
                            .overlay(alignment: .topLeading) { content.fixedSize(horizontal: false, vertical: true) }
                            .clipped()
                    } else {
                        ScrollView { content }
                            .mask { faded }
                            .onScrollGeometryChange(for: CGFloat.self) { $0.contentOffset.y + $0.contentInsets.top } action: { _, offset in
                                scrolled(-offset)
                                pulledOffset(offset)
                            }
                    }
                }
                .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
                if query == nil, !pinned.isEmpty {
                    arranged(pinned)
                }
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
            .overlay(alignment: .top) { FloatingHeader(block: block, moving: moving, find: opener) }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
    }

    private var bar: some View {
        HStack(spacing: 8) {
            if shown { heading }
            Spacer(minLength: 4)
            if let opener { SearchOpener(find: opener) }
            ForEach(Array((block.actions ?? []).enumerated()), id: \.offset) { _, item in
                ToolbarItemView(item: item, size: 36)
            }
            if block.refresh == true, let refresh {
                Button(action: refresh) { RoundButton(symbol: "arrow.clockwise", ascii: "r", size: 36) }
                    .buttonStyle(.plain).accessibilityLabel("Refresh")
            }
            if let done = block.done { DoneButton(done: done) }
            if let status = block.status { ScreenStatus(status: status) }
        }
        .modifier(BoxTitle())
    }

    @ViewBuilder private func found(_ blocks: [Block]) -> some View {
        if let query {
            let results = block.search?.results ?? []
            if results.isEmpty {
                Text("No chats or messages match “\(query)”.").ui(Token.fs, .regular, look).foregroundStyle(look.palette.mute)
            } else {
                BlockStack(blocks: results, spacing: gap)
            }
        } else {
            arranged(blocks)
        }
    }

    @ViewBuilder private func arranged(_ blocks: [Block]) -> some View {
        if let column {
            VStack(alignment: .leading, spacing: gap) {
                ForEach(Array(Self.runs(blocks).enumerated()), id: \.offset) { _, run in
                    if run.contains(where: Self.rail) {
                        BlockStack(blocks: run, spacing: gap)
                    } else {
                        stack(run).frame(maxWidth: column, alignment: .leading).frame(maxWidth: .infinity)
                    }
                }
            }
        } else {
            stack(blocks)
        }
    }

    private var gap: CGFloat { look.tiles.map { $0.dotGap * 2 } ?? 14 }

    private var column: CGFloat? {
        zip(ScreenWidth.all, [40, 55, 75] as [CGFloat]).first { $0.0 == block.width }.map { Token.s4 * $0.1 }
    }

    private var fadeEdge: CGFloat { wide ? Scale.fade - Token.s2 : Scale.fade }

    private var faded: some View {
        GeometryReader { g in
            let edge = min(1, fadeEdge / max(g.size.height, 1))
            LinearGradient(
                stops: [
                    .init(color: .clear, location: 0),
                    .init(color: look.palette.foreground, location: edge),
                    .init(color: look.palette.foreground, location: 1),
                ],
                startPoint: .top, endPoint: .bottom)
        }
    }

    @ViewBuilder private var keys: some View {
        #if !os(watchOS)
            if block.search != nil {
                ForEach(["k", "f"], id: \.self) { key in
                    Button("Search") { reveal() }.keyboardShortcut(KeyEquivalent(Character(key)), modifiers: .command)
                }
                .opacity(0).accessibilityHidden(true)
            }
        #endif
    }

    private func reveal() {
        finding = true
        typing = true
    }

    private func scrolled(_ y: CGFloat) {
        moving = TitleHide.moving(at: y, was: moving)
        top = y
    }

    private func pulledOffset(_ offset: CGFloat) {
        guard block.search != nil, !wide else { return }
        if offset < -Scale.pull { finding = true }
        if finding, query == nil, offset > Scale.pull { finding = false }
    }

    private func pulled(_ y: CGFloat?) {
        guard let y else { return rest = nil }
        guard let base = rest else {
            if y >= 0 { rest = y }
            return
        }
        guard block.search != nil, !wide else { return }
        if y - base > Scale.pull { finding = true }
        if finding, query == nil, base - y > Scale.pull { finding = false }
    }

    private static func composer(_ block: Block) -> Bool {
        if case .composer = block { return true }
        return false
    }

    private var heading: some View {
        let mute = look.palette.mute
        return HStack(alignment: .firstTextBaseline, spacing: Token.s2) {
            if let mark = block.mark {
                Text(mark).ui(Scale.count, .bold, look).foregroundStyle(mute).lineLimit(1)
                    .padding(.horizontal, Scale.gap).padding(.vertical, Scale.pad)
                    .overlay(RoundedRectangle(cornerRadius: look.radius(Scale.gap)).strokeBorder(look.palette.edge, lineWidth: 1))
            }
            if let figure = block.figure, figure.avatars?.isEmpty == false {
                Faces(figure: figure, size: Scale.faces.head, key: block.id ?? "").alignmentGuide(.firstTextBaseline) { $0[.bottom] * 3 / 4 }
            }
            ForEach(Array((block.trail ?? []).enumerated()), id: \.offset) { _, crumb in
                Text(crumb).ui(Token.fs, .regular, look).foregroundStyle(mute).lineLimit(1)
                Text("/").ui(Token.fs, .regular, look).foregroundStyle(mute).accessibilityHidden(true)
            }
            HStack(spacing: 0) {
                if look.terminal { Text("> ").foregroundStyle(look.palette.amber) }
                Text(block.title ?? "")
            }
            .ui(block.large == false ? 17 : 30, .bold, look).layoutPriority(1)
            if let aside = block.aside { Text(aside).ui(Token.fs, .regular, look).foregroundStyle(mute).lineLimit(1) }
        }
    }

    @ViewBuilder private func stack(_ all: [Block]) -> some View {
        let side = block.focus == true ? [] : all.filter { Self.aside($0) != nil }
        let rest = all.filter { Self.aside($0) == nil }
        let mains = rest.filter { !Self.rail($0) }
        if side.isEmpty || mains.isEmpty {
            BlockStack(blocks: all, spacing: gap)
        } else {
            let main = BlockStack(blocks: mains, spacing: gap)
            let start = side.filter { Self.aside($0) == true }
            let ends = side.filter { Self.aside($0) == false }
            let sheet = block.pill != nil && size == .compact
            let end = block.pill == nil || (open.wrappedValue && !sheet) ? ends : []
            let endContext: ProsePreset = block.pill != nil ? .compact : .body
            BlockStack(blocks: rest.filter(Self.rail), spacing: gap)
            ViewThatFits(in: .horizontal) {
                HStack(alignment: .top, spacing: gap) {
                    if !start.isEmpty {
                        BlockStack(blocks: start, spacing: gap).environment(\.pillRows, true)
                            .environment(\.proseContext, .body)
                            .frame(width: Token.s4 * 20, alignment: .leading)
                    }
                    main.frame(minWidth: Token.s4 * 23, idealWidth: Token.s4 * 23, maxWidth: .infinity, alignment: .leading)
                    if !end.isEmpty {
                        BlockStack(blocks: end, spacing: gap).environment(\.proseContext, endContext)
                            .frame(width: Token.s4 * 20, alignment: .leading)
                    }
                }
                VStack(alignment: .leading, spacing: gap) {
                    if !start.isEmpty {
                        BlockStack(blocks: start, spacing: gap).environment(\.pillRows, true)
                            .environment(\.proseContext, .body)
                    }
                    main
                    if !end.isEmpty { BlockStack(blocks: end, spacing: gap).environment(\.proseContext, endContext) }
                }
            }
            .sheet(isPresented: Binding { sheet && open.wrappedValue } set: { open.wrappedValue = $0 }) {
                BlockStack(blocks: ends, spacing: gap).environment(\.proseContext, endContext).padding(Token.s4)
            }
            if end.isEmpty {
                ForEach(Array(ends.enumerated()), id: \.offset) { _, b in Color.clear.frame(width: 0, height: 0).modifier(Reported(block: b, hidden: true)) }
            }
        }
    }

    private static func runs(_ all: [Block]) -> [[Block]] {
        all.reduce(into: []) { out, x in
            if let last = out.last?.last, rail(last) == rail(x) { out[out.count - 1].append(x) } else { out.append([x]) }
        }
    }

    private static func rail(_ block: Block) -> Bool {
        switch block {
        case .sidebar: true
        case .nav(let n): n.variant != .bar
        default: false
        }
    }

    private static func aside(_ block: Block) -> Bool? {
        guard case .section(let s) = block else { return nil }
        switch s.side {
        case .bool(true): return false
        case .sectionEdge(let e) where e == .start: return true
        case .sectionEdge(let e) where e == .end: return false
        default: return nil
        }
    }
}

internal struct ScreenStatus: View {
    @Environment(\.look) private var look
    @Environment(\.behaved) private var behaved
    internal let status: Blocks.Label

    internal var body: some View {
        HStack(spacing: Scale.gap) {
            Circle().fill(look.palette.tone(status.tone?.rawValue) ?? look.palette.mute)
                .frame(width: Token.s2, height: Token.s2)
            RelativeValue { status.text.text(at: $0, behaved.view.values) }.ui(Token.meta, .regular, look)
                .foregroundStyle(look.palette.mute).lineLimit(1)
        }
        .accessibilityElement(children: .combine)
    }
}

internal struct ToolbarItemView: View {
    internal let item: Act
    internal var size: CGFloat = 36

    internal var body: some View {
        let icon = RoundButton(symbol: item.symbol ?? "ellipsis", ascii: item.label, size: size).accessibilityLabel(item.label)
        if let menu = item.menu {
            MenuButton(name: item.label, said: item.label, acts: menu) { icon }.environment(\.actionBlock, nil)
        } else {
            ActButton(source: Source(item)) { icon }
        }
    }
}
