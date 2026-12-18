import Blocks
import SwiftUI

internal struct ScreenBlock: View {
    private static let bottomID = "blocks-screen-bottom"
    @Environment(\.blocksConversation) private var conversation
    @Environment(\.look) private var look
    @Environment(\.refresh) private var refresh
    @Environment(\.screenTitle) private var shown
    @Environment(\.accessibilityReduceMotion) private var reduce
    @State private var finding = false
    @State private var wide = false
    @State private var rest: CGFloat?
    @State private var top: CGFloat = 0
    @State private var moving = false
    @State private var metrics = ScrollMetrics()
    @State private var follow: ScrollFollowState
    @FocusState private var typing: Bool
    @Environment(\.horizontalSizeClass) private var size
    @State private var inspecting: Bool?
    @State private var tab = 0
    @Environment(\.splitDetail) private var detail
    internal let block: Screen

    internal init(block: Screen) {
        self.block = block
        _follow = State(initialValue: ScrollFollowState(following: !block.opensAtMessage))
    }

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
        let transcript = PersonalTranscript(block.blocks ?? [], personal: conversation?.personal == true && block.follows)
        let all = transcript.blocks
        let pinned = all.filter(Self.composer)
        let scroll = all.filter { !Self.composer($0) }
        return VStack(alignment: .leading, spacing: 14) {
            if let search = block.search, finding || query != nil {
                ScreenFind(search: search, open: $finding, typing: $typing)
            }
            if block.bar != false { bar }
            if let call = block.call { CallPill(call: call) }
            if let pill = block.pill { HeaderPill(pill: pill, open: open) }
            if block.follows && (!look.still || conversation != nil) {
                followArea(scroll, pinned: pinned, floating: false)
            } else {
                found(all)
            }
        }
        .environment(\.conversationActivity, transcript.activity)
        .onGeometryChange(for: CGFloat?.self) { $0.bounds(of: .scrollView).map { -$0.minY } } action: { pulled($0) }
    }

    private var floating: some View {
        let all = block.blocks ?? []
        let pinned = all.filter(Self.composer)
        let scroll = all.filter { !Self.composer($0) }
        return VStack(alignment: .leading, spacing: gap) {
            if let search = block.search, finding || query != nil {
                ScreenFind(search: search, open: $finding, typing: $typing)
            }
            followArea(scroll, pinned: pinned, floating: true)
                .overlay(alignment: .top) { FloatingHeader(block: block, moving: moving, find: opener) }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
    }

    private func followArea(_ scroll: [Block], pinned: [Block], floating: Bool) -> some View {
        let content = found(scroll)
            .frame(maxWidth: .infinity, alignment: .leading)
            .padding(.top, floating ? Scale.fade + Token.s2 : 0)
            .padding(.bottom, Token.s2)
        return ScrollViewReader { proxy in
            VStack(alignment: .leading, spacing: Token.s2) {
                Group {
                    if look.still && conversation == nil {
                        Color.clear
                            .overlay(alignment: .topLeading) { content.fixedSize(horizontal: false, vertical: true) }
                            .clipped()
                    } else if look.still {
                        GeometryReader { area in
                            content.fixedSize(horizontal: false, vertical: true)
                                .frame(minHeight: area.size.height, alignment: .topLeading)
                                .frame(height: area.size.height, alignment: block.opensAtMessage ? .topLeading : .bottomLeading)
                                .clipped()
                        }
                    } else {
                        ScrollView {
                            VStack(alignment: .leading, spacing: 0) {
                                content
                                Color.clear.frame(height: 0).id(Self.bottomID)
                            }
                        }
                        .defaultScrollAnchor(block.follows && !block.opensAtMessage ? .bottom : .top)
                        .defaultScrollAnchor(conversation == nil ? nil : .top, for: .alignment)
                        .mask {
                            ScrollFadeMask(
                                axis: .vertical, edges: metrics.edges,
                                startDepth: floating ? fadeEdge : ScrollFadeEdges.depth,
                                endDepth: ScrollFadeEdges.depth, solid: look.palette.foreground)
                        }
                        .onScrollGeometryChange(for: ScrollMetrics.self) { g in
                            ScrollMetrics(
                                offset: g.contentOffset.y + g.contentInsets.top,
                                container: g.containerSize.height,
                                content: g.contentSize.height)
                        } action: { old, now in
                            metrics = now
                            if floating {
                                scrolled(-now.offset)
                                pulledOffset(now.offset)
                            }
                            if block.follows, follow.geometryChanged(from: old, to: now) {
                                proxy.scrollTo(Self.bottomID, anchor: .bottom)
                            }
                        }
                        .onChange(of: block.streamSignature) {
                            guard block.follows else { return }
                            if follow.following {
                                proxy.scrollTo(Self.bottomID, anchor: .bottom)
                            } else if metrics.overflow > ScrollFadeEdges.epsilon {
                                follow.arrived()
                            }
                        }
                    }
                }
                .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
                .overlay(alignment: .bottom) {
                    if block.follows, !follow.following, metrics.overflow > ScrollFadeEdges.epsilon {
                        JumpToLatestPill(unread: follow.unread, wide: wide) { jump(proxy) }
                            .padding(.bottom, Token.s2 + Scale.pad)
                    }
                }
                if query == nil, !pinned.isEmpty {
                    arranged(pinned).environment(\.onSendFollow) { jump(proxy) }
                }
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
        }
    }

    private func jump(_ proxy: ScrollViewProxy) {
        follow.jumped()
        let still = reduce || look.still || look.motion == 0
        if still {
            proxy.scrollTo(Self.bottomID, anchor: .bottom)
        } else {
            let tiles = look.tiles ?? .default
            withAnimation(eased(look.easing, tiles.enter * look.motion)) {
                proxy.scrollTo(Self.bottomID, anchor: .bottom)
            }
        }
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
            if let toggle = block.toggle { ScreenToggleChip(toggle: toggle) }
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
            let column = Token.s4 * (detail ? 16 : 20)
            let tabs = Self.phoneTabs(block, mains: mains, ends: end)
            let at = tab < (tabs?.count ?? 0) ? tab : 0
            BlockStack(blocks: rest.filter(Self.rail), spacing: gap)
            ViewThatFits(in: .horizontal) {
                HStack(alignment: .top, spacing: gap) {
                    if !start.isEmpty {
                        BlockStack(blocks: start, spacing: gap).environment(\.pillRows, true)
                            .environment(\.proseContext, .body)
                            .frame(width: column, alignment: .leading)
                    }
                    main.frame(minWidth: Token.s4 * 23, idealWidth: Token.s4 * 23, maxWidth: .infinity, alignment: .leading)
                    if !end.isEmpty {
                        BlockStack(blocks: end, spacing: gap).environment(\.proseContext, endContext)
                            .frame(width: column, alignment: .leading)
                    }
                }
                VStack(alignment: .leading, spacing: gap) {
                    if let tabs { ScreenTabs(labels: tabs, at: $tab) }
                    if !start.isEmpty {
                        BlockStack(blocks: start, spacing: gap).environment(\.pillRows, true)
                            .environment(\.proseContext, .body)
                    }
                    if tabs == nil {
                        main
                        if !end.isEmpty { BlockStack(blocks: end, spacing: gap).environment(\.proseContext, endContext) }
                    } else {
                        if at == 0 { main } else { Self.hidden(mains) }
                        ForEach(Array(end.enumerated()), id: \.offset) { i, b in
                            if i + 1 == at {
                                BlockStack(blocks: [b], spacing: gap).environment(\.proseContext, endContext)
                            } else {
                                Self.hidden([b])
                            }
                        }
                    }
                }
            }
            .sheet(isPresented: Binding { sheet && open.wrappedValue } set: { open.wrappedValue = $0 }) {
                BlockStack(blocks: ends, spacing: gap).environment(\.proseContext, endContext).padding(Token.s4)
            }
            if end.isEmpty { Self.hidden(ends) }
        }
    }

    private static func hidden(_ blocks: [Block]) -> some View {
        ForEach(Array(blocks.enumerated()), id: \.offset) { _, b in Color.clear.frame(width: 0, height: 0).modifier(Reported(block: b, hidden: true)) }
    }

    private static func phoneTabs(_ block: Screen, mains: [Block], ends: [Block]) -> [String]? {
        let sections = ends.compactMap { b -> Blocks.Section? in if case .section(let s) = b { s } else { nil } }
        let drawer = sections.contains { $0.drawer?.isEmpty == false }
        guard block.pill == nil, block.side_stack != true, !sections.isEmpty, sections.count <= 6, !drawer else { return nil }
        let named = { (s: String?) in s.flatMap { $0.isEmpty ? nil : $0 } }
        var first: String?
        if case .some(.section(let s)) = mains.first { first = named(s.header) }
        return [named(block.main_tab) ?? first ?? named(block.title) ?? "Main"] + sections.map { named($0.tab) ?? named($0.header) ?? "Details" }
    }

    private static func runs(_ all: [Block]) -> [[Block]] {
        all.reduce(into: []) { out, x in
            if let last = out.last?.last, rail(last) == rail(x) { out[out.count - 1].append(x) } else { out.append([x]) }
        }
    }

    private static func rail(_ block: Block) -> Bool {
        switch block {
        case .sidebar: true
        case .nav(let n): n.variant != .bar && n.variant != .trail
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

/// A phone's row of tabs over a screen: its main blocks, then each end side section, one shown at a time.
internal struct ScreenTabs: View {
    @Environment(\.look) private var look
    internal let labels: [String]
    @Binding internal var at: Int

    internal var body: some View {
        ScrollView(.horizontal) {
            HStack(spacing: Token.s2) {
                ForEach(Array(labels.enumerated()), id: \.offset) { i, label in
                    Button { at = i } label: {
                        Text(label).ui(Token.fs, .semibold, look)
                            .foregroundStyle(i == at ? look.palette.background : look.palette.foreground)
                            .padding(.horizontal, Token.s3).frame(minHeight: Scale.hit)
                            .background(i == at ? look.palette.link : look.palette.edge.opacity(Token.wash), in: look.pill)
                            .contentShape(look.pill)
                    }
                    .buttonStyle(.plain).pointer()
                    .accessibilityAddTraits(i == at ? .isSelected : [])
                }
            }
        }
        .scrollIndicators(.hidden)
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

internal struct ScreenToggleChip: View {
    @Environment(\.look) private var look
    internal let toggle: ScreenToggle

    internal var body: some View {
        let on = toggle.pressed == true
        let tint = look.palette.tone(toggle.tone?.rawValue) ?? look.palette.link
        ActButton(source: Source(action: toggle.action, values: ["on": .bool(!on)])) {
            Text(on ? toggle.on : toggle.off).ui(Token.meta, .semibold, look).lineLimit(1)
                .foregroundStyle(on ? look.palette.background : tint)
                .padding(.horizontal, Token.s3).padding(.vertical, Scale.pad)
                .background(on ? tint : .clear, in: look.pill)
                .overlay(look.pill.stroke(tint, lineWidth: 1))
        }
        .buttonStyle(.plain).fixedSize()
        .accessibilityAddTraits(on ? .isSelected : [])
    }
}

internal struct ToolbarItemView: View {
    internal let item: Act
    internal var size: CGFloat = 36

    internal var body: some View {
        let icon = RoundButton(symbol: item.symbol ?? "ellipsis", ascii: item.label, size: size)
            .accessibilityLabel(item.label)
            .accessibilityHint(Kbd.hint(item.kbd))
            .accessibilityAddTraits(item.pressed == true ? .isSelected : [])
        if let menu = item.menu {
            MenuButton(name: item.label, said: item.label, acts: menu) { icon }.environment(\.actionBlock, nil)
        } else {
            ActButton(source: Source(item)) { icon }
        }
    }
}
