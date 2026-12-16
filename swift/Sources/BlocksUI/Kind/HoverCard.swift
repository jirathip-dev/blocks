import Blocks
import SwiftUI

internal struct HoverCardBlock: View {
    @Environment(\.accessibilityReduceMotion) private var still
    #if os(iOS)
        @Environment(\.horizontalSizeClass) private var size
    #endif
    @FocusState private var focused: Bool
    @State private var shown = false
    @State private var over = HoverOver()
    @State private var timer: Task<Void, Never>?
    internal let block: HoverCard

    internal var body: some View {
        #if os(watchOS)
            Button { shown = true } label: { BlockNode(block: block.trigger) }
                .buttonStyle(.plain)
                .sheet(isPresented: $shown) { HoverCardBody(block: block) }
        #else
            if block.open == .tap {
                tip
            } else if compact {
                touch
            } else {
                BlockNode(block: block.trigger)
                    .onHover { over.trigger = $0; settle() }
                    .focusable()
                    .focused($focused)
                    .onChange(of: focused) { _, on in over.focus = on; settle() }
                    .onKeyPress(.escape) {
                        guard shown else { return .ignored }
                        close()
                        return .handled
                    }
                    .accessibilityAddTraits(.isButton)
                    .accessibilityValue(shown ? "expanded" : "collapsed")
                    .popover(isPresented: $shown, arrowEdge: edge) {
                        HoverCardBody(block: block)
                            .onHover { over.card = $0; settle() }
                            .presentationCompactAdaptation(.popover)
                            .transition(still ? .opacity : .opacity.combined(with: .scale(scale: Scale.dip)))
                    }
            }
        #endif
    }

    private var compact: Bool {
        #if os(iOS)
            size == .compact
        #else
            false
        #endif
    }

    #if !os(watchOS)
        @ViewBuilder private var touch: some View {
            Group {
                if block.trigger.navigates {
                    HStack(spacing: Token.s2) {
                        BlockNode(block: block.trigger)
                        Button { shown = true } label: {
                            Image(systemName: "rectangle.portrait.bottomhalf.inset.filled")
                                .frame(width: 44, height: 44).contentShape(.rect)
                        }
                        .buttonStyle(.plain)
                        .accessibilityLabel("Preview \(block.title ?? block.trigger.said)")
                    }
                } else {
                    Button { shown = true } label: { BlockNode(block: block.trigger) }
                        .buttonStyle(.plain)
                }
            }
            .sheet(isPresented: $shown) {
                ScrollView { HoverCardBody(block: block) }
                    .presentationDetents([.medium])
                    .presentationDragIndicator(.visible)
            }
        }
    #endif

    #if !os(watchOS)
        private var tip: some View {
            Button { shown.toggle() } label: { BlockNode(block: block.trigger) }
                .buttonStyle(.plain)
                .accessibilityLabel(block.title ?? block.trigger.said)
                .accessibilityValue(shown ? "expanded" : "collapsed")
                .popover(isPresented: $shown, arrowEdge: .bottom) {
                    HoverCardBody(block: block)
                        .presentationCompactAdaptation(.popover)
                        .interactiveDismissDisabled(block.dismiss?.tap_outside == false)
                        .transition(still ? .opacity : .scale(scale: Scale.dip, anchor: .top).combined(with: .opacity))
                }
                .onChange(of: shown) { _, on in fold(on) }
                .onDisappear { timer?.cancel() }
        }
    #endif

    private func fold(_ on: Bool) {
        timer?.cancel()
        guard on, let after = block.dismiss?.after_ms else { return }
        timer = Task { @MainActor in
            try? await Task.sleep(for: .milliseconds(Int(after)))
            guard !Task.isCancelled else { return }
            shown = false
        }
    }

    private var edge: Edge {
        switch block.side {
        case .top: .bottom
        case .start: .trailing
        case .end: .leading
        default: .top
        }
    }

    private func settle() {
        timer?.cancel()
        let wanted = over.any
        guard wanted != shown else { return }
        let wait = wanted ? Scale.intent : Scale.bridge
        timer = Task { @MainActor in
            try? await Task.sleep(for: .seconds(wait))
            guard !Task.isCancelled else { return }
            shown = wanted
        }
    }

    private func close() {
        timer?.cancel()
        over = HoverOver()
        shown = false
    }
}

internal struct HoverOver: Equatable {
    internal var trigger = false
    internal var card = false
    internal var focus = false
    internal var any: Bool { trigger || card || focus }
}

internal struct HoverCardBody: View {
    @Environment(\.look) private var look
    internal let block: HoverCard

    internal var body: some View {
        VStack(alignment: .leading, spacing: Token.s2) {
            if block.title != nil || block.figure != nil || block.badge != nil {
                HStack(spacing: Token.s2) {
                    if let figure = block.figure { Faces(figure: figure, size: Scale.avatar) }
                    if let title = block.title {
                        Text(title).ui(Token.fs, .semibold, look).foregroundStyle(look.palette.foreground).lineLimit(2)
                    }
                    Spacer(minLength: Token.s2)
                    if let badge = block.badge { Pill(badge: badge) }
                }
            }
            if let subtitle = block.subtitle {
                switch subtitle {
                case .string(let text): Text(text).ui(Token.meta, .regular, look).foregroundStyle(look.palette.mute)
                case .label(let label): Pill(badge: label)
                }
            }
            BlockStack(blocks: block.blocks)
            if let actions = block.actions, !actions.isEmpty {
                HStack(spacing: Token.s2) {
                    Spacer(minLength: 0)
                    ForEach(Array(actions.enumerated()), id: \.offset) { _, item in
                        ActButton(source: Source(item)) { CardButton(title: item.label, primary: false) }.fixedSize()
                    }
                }
            }
        }
        .padding(Token.s3)
        .frame(minWidth: Scale.hover.min, maxWidth: Scale.hover.max, alignment: .leading)
        .accessibilityElement(children: .contain)
        .accessibilityLabel(block.title ?? block.trigger.said)
    }
}

extension Block {
    internal var navigates: Bool {
        let s = source
        return s.action != nil || s.tap != nil
    }

    internal var said: String {
        named.compactMap { $0 }.first ?? type
    }
}
