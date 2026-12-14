import Blocks
import SwiftUI

internal struct BlockActs: ViewModifier {
    @Environment(\.look) private var look
    @State private var pending: Source?
    private let fire = Fire()
    @State private var open: Bool?
    internal let menu: [Act]
    internal var swipe: [Act] = []
    internal var peek: Row?

    private var shown: Bool { !swiped.isEmpty && open == true }

    private var swiped: [Act] {
        #if os(watchOS)
            swipe + menu
        #else
            swipe
        #endif
    }

    private var acts: [Act] {
        #if os(iOS)
            menu
        #else
            menu + swipe
        #endif
    }

    internal func body(content: Content) -> some View {
        swiping(content)
            #if !os(watchOS)
                .modifier(PeekMenu(row: peek, items: MenuItems(acts: (peek?.opened ?? []) + acts, run: ask)))
            #endif
            .modifier(Confirming(pending: $pending, run: run))
    }

    @ViewBuilder
    private func swiping(_ content: Content) -> some View {
        if swiped.isEmpty {
            content
        } else {
            content.offset(x: shown ? -CGFloat(swiped.count) * SwipeButtons.width : 0)
                .overlay(alignment: .trailing) {
                    if shown {
                        SwipeButtons(acts: swiped) { item in
                            open = false
                            ask(item)
                        }
                    }
                }
                .clipped()
                #if os(iOS) || os(watchOS)
                    .simultaneousGesture(drag)
                #endif
                .animation(.snappy(duration: 0.5 * (look.motion)), value: shown)
        }
    }

    #if os(iOS) || os(watchOS)
        private var drag: some SwiftUI.Gesture {
            DragGesture(minimumDistance: 24).onEnded { drag in
                let (across, down) = (drag.translation.width, drag.translation.height)
                if abs(across) > abs(down) { open = across < 0 }
            }
        }
    #endif

    private func ask(_ item: Act) {
        let source = Source(item)
        if source.confirm == nil { run(source) } else { pending = source }
    }

    private func run(_ source: Source) { fire(source) }
}

/// Acts as menu buttons with their icons, a `bad` tone destructive under a rule, an act that is off disabled; `run` gets the picked one.
public struct MenuItems: View {
    @Environment(\.behaved) private var behaved
    @Environment(\.pending) private var pending
    private let acts: [Act]
    private let run: (Act) -> Void

    public init(acts: [Act], run: @escaping (Act) -> Void) {
        (self.acts, self.run) = (acts, run)
    }

    public var body: some View {
        let rule = acts.rule
        ForEach(Array(acts.enumerated()), id: \.offset) { at, item in
            if at == rule { Divider() }
            Button(role: item.bad ? .destructive : nil) { run(item) } label: {
                if let symbol = item.symbol { Label(item.menuLabel, systemImage: symbol) } else { Text(item.menuLabel) }
            }
            .disabled(item.off(behaved.view.acts, pending))
            .modifier(Identified(id: Source(item).sent()?.action, action: true))
        }
    }
}

private struct SwipeButtons: View {
    fileprivate static let width: CGFloat = 76
    @Environment(\.look) private var look
    fileprivate let acts: [Act]
    fileprivate let run: (Act) -> Void

    fileprivate var body: some View {
        HStack(spacing: 0) {
            ForEach(Array(acts.enumerated()), id: \.offset) { _, item in
                Button {
                    run(item)
                } label: {
                    Text(item.label).ui(13, .semibold, look).foregroundStyle(look.palette.background)
                        .frame(width: Self.width).frame(maxHeight: .infinity)
                        .background(look.palette.tone(item.tone?.rawValue) ?? look.palette.link)
                }
                .buttonStyle(.plain)
                .modifier(Identified(id: Source(item).sent()?.action, action: true))
            }
        }
    }
}

private struct RefreshKey: EnvironmentKey {
    fileprivate static var defaultValue: (@MainActor () -> Void)? { nil }
}

extension EnvironmentValues {
    internal var refresh: (@MainActor () -> Void)? {
        get { self[RefreshKey.self] }
        set { self[RefreshKey.self] = newValue }
    }
}

/// Pull to refresh when `refresh` is set; the content as it is otherwise.
public struct Refreshing: ViewModifier {
    private let refresh: (@MainActor () -> Void)?

    public init(refresh: (@MainActor () -> Void)?) {
        self.refresh = refresh
    }

    public func body(content: Content) -> some View {
        if let refresh { content.refreshable { refresh() } } else { content }
    }
}
