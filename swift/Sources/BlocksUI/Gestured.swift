import Blocks
import SwiftUI
#if canImport(AppKit)
import AppKit
#endif

private struct ActedKey: EnvironmentKey {
    fileprivate static var defaultValue: (@MainActor (BlockAction) async -> Bool)? { nil }
}

extension EnvironmentValues {
    internal var acted: (@MainActor (BlockAction) async -> Bool)? {
        get {
            guard let acted = self[ActedKey.self] else { return nil }
            let block = actionBlock
            return { await acted($0.from(block)) }
        }
        set { self[ActedKey.self] = newValue }
    }
}

private func announce(_ text: String) { AccessibilityNotification.Announcement(text).post() }

private func live<C>(_ p: Phase<C>?) -> Bool {
    switch p {
    case .pressed?, .dragging?, .previewing?: true
    default: false
    }
}

private struct Asked<R: Rules> {
    let change: R.Change
    let driven: Driven<R>
}

/// One item's gesture: a held drag, its keys and its named actions feed one machine; `show` draws a candidate.
internal struct Gestured<R: Rules>: ViewModifier where R.Change: Sendable {
    @Environment(\.act) private var act
    @Environment(\.acted) private var acted
    @Environment(\.accessibilityReduceMotion) private var still
    internal let rules: R
    internal let grab: R.Grab
    internal let gesture: Blocks.Gesture
    internal let label: String
    internal let reach: (DragGesture.Value) -> R.Reach
    internal let value: (R.Change) -> JSONValue
    internal let show: (R.Change?) -> Void
    internal var tapped: Nudge?
    internal var confirm: Confirm?
    @State private var driven: Driven<R>?
    @State private var asking: Asked<R>?

    internal func body(content: Content) -> some View {
        if let base = Driven(rules, grab) {
            let phase = driven?.phase ?? .idle
            content
                .opacity(phase == .dragging ? 0.6 : phase == .idle || phase == .pressed ? 1 : 0.5)
                .scaleEffect(phase == .pressed ? 1.02 : 1).animation(still ? nil : .snappy, value: phase)
                .gesture(
                    LongPressGesture(minimumDuration: 0.3).sequenced(before: DragGesture(coordinateSpace: .global))
                        .onChanged { if case .second(true, let d?) = $0 { moved(base) { $0.reach(reach(d)) } } }
                        .onEnded { _ in released() }
                )
                .simultaneousGesture(
                    TapGesture().onEnded { if let tapped { named(base, tapped) } }, including: tapped == nil ? .subviews : .all)
                .focusable()
                #if !os(watchOS)
                    .onKeyPress(keys: [.space, .return, .escape, .upArrow, .downArrow, .leftArrow, .rightArrow]) { key($0, base) }
                #endif
                .accessibilityLabel(label)
                .accessibilityActions {
                    ForEach(rules.steps(grab), id: \.0) { step in
                        Button(step.0) { named(base, step.1) }
                    }
                }
                .confirmationDialog(
                    confirm?.title ?? "", isPresented: Binding(get: { asking != nil }, set: { if !$0 { asking = nil } }),
                    titleVisibility: .visible, presenting: asking
                ) { a in
                    Button(confirm?.ok ?? "OK", role: confirm?.destructive == true ? .destructive : nil) { post(a.change, a.driven) }
                    Button("Cancel", role: .cancel) { show(nil) }
                } message: { _ in
                    if let message = confirm?.message { Text(message) }
                }
        } else {
            content
        }
    }

    private func named(_ base: Driven<R>, _ n: Nudge) {
        guard driven == nil else { return }
        var d = base
        if case .send(let c)? = d.named(n) { sent(c, d) }
    }

    private func moved(_ base: Driven<R>, _ change: (inout Driven<R>) -> Void) {
        var d = driven ?? base
        if case .sent = d.phase { return }
        if d.phase == .idle {
            d.on(.press)
            announce("\(label), grabbed, \(rules.says(grab, d.start))")
        }
        change(&d)
        driven = d
        show(d.candidate)
        if let c = d.candidate { announce(rules.says(grab, c)) }
    }

    private func released() {
        guard var d = driven else { return }
        if case .send(let c)? = d.on(.release) { return sent(c, d) }
        driven = nil
        show(nil)
    }

    #if !os(watchOS)
        private func key(_ press: KeyPress, _ base: Driven<R>) -> KeyPress.Result {
            let dirs: [KeyEquivalent: Nudge.Dir] = [.upArrow: .up, .downArrow: .down, .leftArrow: .left, .rightArrow: .right]
            switch (press.key, live(driven?.phase)) {
            case (.space, false): moved(base) { _ in }
            case (let k, true) where dirs[k] != nil:
                moved(base) { $0.nudge(Nudge(dirs[k] ?? .up, big: press.modifiers.contains(.shift))) }
            case (.space, true), (.return, true):
                if driven?.phase == .pressed { cancel() } else { released() }
            case (.escape, true): cancel()
            default: return .ignored
            }
            return .handled
        }
    #endif

    private func cancel() {
        driven = nil
        show(nil)
    }

    private func sent(_ c: R.Change, _ d: Driven<R>) {
        guard confirm == nil else {
            show(c)
            asking = Asked(change: c, driven: d)
            return
        }
        post(c, d)
    }

    private func post(_ c: R.Change, _ d: Driven<R>) {
        driven = d
        show(c)
        announce("Sending")
        let a = BlockAction(action: gesture.action, values: [gesture.name: value(c)])
        Task { @MainActor in
            var ok = true
            if let acted { ok = await acted(a) } else { act(a) }
            driven = nil
            show(nil)
            announce(ok ? rules.says(grab, c) : "Not changed")
        }
    }
}

/// A stroke drawn in place through the machine: a press, each move the stroke so far as its candidate, and a release sends it once to `drawn`.
internal struct Inked: ViewModifier {
    internal let on: Bool
    internal let show: ([CGPoint]?) -> Void
    internal let drawn: ([CGPoint]) -> Void
    @State private var phase: Phase<[CGPoint]> = .idle
    @State private var stroke: [CGPoint] = []

    internal func body(content: Content) -> some View {
        content.gesture(
            DragGesture(minimumDistance: 0)
                .onChanged { v in
                    if phase == .idle {
                        stroke = [v.startLocation]
                        go(.press)
                    }
                    stroke.append(v.location)
                    go(.move(stroke))
                }
                .onEnded { _ in go(.release) }, including: on ? .all : .none)
    }

    private func go(_ e: GestureEvent<[CGPoint]>) {
        let (next, fx) = step(phase, e, start: [])
        phase = next
        if case .previewing(let c) = next { show(c) } else { show(nil) }
        guard let fx else { return }
        if case .send(let c) = fx { drawn(c) } else if stroke.count > 0 { drawn(stroke) }
        phase = .idle
    }
}

/// The one pinch and double-tap zoom: the image viewer's, the pages' and later marks'; a pinch scales by transform, `scale` is written once on release.
internal struct Zoomed: ViewModifier {
    @Binding internal var scale: CGFloat
    @State private var live: CGFloat = 1
    internal let most: CGFloat

    internal func body(content: Content) -> some View {
        content.scaleEffect(live)
            #if !os(watchOS)
                .gesture(
                    MagnifyGesture()
                        .onChanged { live = min(most, max(1, scale * $0.magnification)) / scale }
                        .onEnded { _ in (scale, live) = (scale * live, 1) }
                )
            #endif
            .onTapGesture(count: 2) { scale = scale > 1 ? 1 : 2.5 }
            .accessibilityAction(named: "Zoom in") { scale = min(most, scale * 1.25) }
            .accessibilityAction(named: "Zoom out") { scale = max(1, scale / 1.25) }
            .accessibilityAction(named: "Fit") { scale = 1 }
    }
}

/// What a typed cell tells its table: the typed candidate, a sent edit, and its answer.
internal struct TypedOut {
    internal let preview: (CellEdit?) -> Void
    internal let sent: (CellEdit, Bool?) -> Void
    internal let next: () -> Void
}

/// One typed cell, as `Gestured` is one drag: focus presses, typing previews, Return or leaving sends once, Escape puts it back.
internal struct Typed: View {
    @Environment(\.act) private var act
    @Environment(\.acted) private var acted
    internal let table: Blocks.Table
    internal let row: String
    internal let column: Column
    internal let label: String
    internal let out: TypedOut
    internal let cursor: FocusState<String?>.Binding
    internal let key: String
    @State private var text = ""
    @State private var driven: Driven<Blocks.Table>?

    private var grab: GridGrab { .cell(row: row, column: column.id) }
    private var was: String {
        switch table.rows.first(where: { $0.id == row })?.cells[column.id]?.plain {
        case .number(let n)?: Expr.cat([.lit(.number(n))]).eval([:]).json.string ?? ""
        case .string(let s)?: s
        default: ""
        }
    }

    internal var body: some View {
        TextField(label, text: $text)
            .focused(cursor, equals: key)
            .multilineTextAlignment(column.end ? .trailing : .leading)
            .onAppear { text = was }
            .onChange(of: was) { text = was }
            .onChange(of: cursor.wrappedValue == key) { _, focused in
                guard focused else { return release() }
                driven = Driven(table, grab)
                driven?.on(.press)
            }
            .onChange(of: text) {
                guard var d = driven else { return }
                d.reach(.text(text))
                driven = d
                if case .cell(let e)? = d.candidate { out.preview(e) }
            }
            .onSubmit {
                release()
                out.next()
            }
            #if !os(watchOS)
                .onKeyPress(.escape) {
                    driven?.on(.cancel)
                    driven = nil
                    text = was
                    out.preview(nil)
                    return .handled
                }
            #endif
            .accessibilityLabel(label)
    }

    private func release() {
        guard var d = driven else { return }
        driven = nil
        out.preview(nil)
        guard case .send(let c)? = d.on(.release) else { return text = was }
        if !sendCell(table, grab, c, out, act: act, acted: acted, back: { text = was }) { text = was }
    }
}

@MainActor @discardableResult
private func sendCell(
    _ table: Blocks.Table, _ grab: GridGrab, _ c: GridChange, _ out: TypedOut, act: @escaping @MainActor (BlockAction) -> Void,
    acted: (@MainActor (BlockAction) async -> Bool)?,
    back: @escaping () -> Void
) -> Bool {
    guard let edit = table.edit, case .cell(let e) = c else { return false }
    out.sent(e, nil)
    announce("Sending")
    let a = BlockAction(action: edit.action, values: [edit.name: c.json])
    Task { @MainActor in
        var ok = true
        if let acted { ok = await acted(a) } else { act(a) }
        out.sent(e, ok)
        if !ok { back() }
        announce(ok ? table.says(grab, c) : "Not changed")
    }
    return true
}

/// One check cell's tick box: a tap sends the opposite tick at once, as `Typed` sends on Return.
internal struct Ticked: View {
    @Environment(\.act) private var act
    @Environment(\.acted) private var acted
    internal let table: Blocks.Table
    internal let row: String
    internal let column: Column
    internal let label: String
    internal let on: Bool
    internal let out: TypedOut

    internal var body: some View {
        TableTick(on: on, label: label) { setCell(table, .cell(row: row, column: column.id), on ? "false" : "true", out, act: act, acted: acted) }
    }
}

/// One pick cell's menu of its column's options: a pick sends its value at once, as `Ticked` sends a tick.
internal struct PickedCell: View {
    @Environment(\.act) private var act
    @Environment(\.acted) private var acted
    internal let table: Blocks.Table
    internal let row: String
    internal let column: Column
    internal let label: String
    internal let value: String
    internal let out: TypedOut

    internal var body: some View {
        let pick = Binding { value } set: { setCell(table, .cell(row: row, column: column.id), $0, out, act: act, acted: acted) }
        Picker(label, selection: pick) {
            if column.option(value) == nil { Text("").tag(value) }
            ForEach(column.options ?? [], id: \.value) { Text($0.label).tag($0.value) }
        }
        .labelsHidden().accessibilityLabel(label)
    }
}

@MainActor
private func setCell(
    _ table: Blocks.Table, _ grab: GridGrab, _ reach: String, _ out: TypedOut, act: @escaping @MainActor (BlockAction) -> Void,
    acted: (@MainActor (BlockAction) async -> Bool)?
) {
    guard var d = Driven(table, grab) else { return }
    d.on(.press)
    d.reach(.text(reach))
    guard case .send(let c)? = d.on(.release) else { return }
    sendCell(table, grab, c, out, act: act, acted: acted, back: {})
}

/// Shared drag state for a table fill handle so Escape cancels across frames until pointer release.
internal struct FillSession: Equatable {
    internal var phase: Phase<[String]> = .idle
    internal var cancelled = false

    internal mutating func drag(targets: [String], locationY: CGFloat, translationY: CGFloat, rowYs: [String: CGFloat]) -> [String]? {
        if cancelled { return nil }
        if phase == .idle { phase = step(phase, .press, start: []).0 }
        let ids = Self.pick(targets: targets, locationY: locationY, translationY: translationY, rowYs: rowYs)
        let (next, _) = step(phase, .move(ids), start: [])
        phase = next
        if case .previewing(let preview) = next, !preview.isEmpty { return preview }
        return nil
    }

    @discardableResult
    internal mutating func cancel() -> Bool {
        guard phase != .idle else { return false }
        phase = step(phase, .cancel, start: []).0
        cancelled = true
        return true
    }

    internal mutating func end() -> [String] {
        if cancelled {
            cancelled = false
            phase = .idle
            return []
        }
        let (_, fx) = step(phase, .release, start: [])
        phase = .idle
        if case .send(let ids) = fx { return ids }
        return []
    }

    internal static func pick(targets: [String], locationY: CGFloat, translationY: CGFloat, rowYs: [String: CGFloat]) -> [String] {
        var measured = 0
        var hit = 0
        for (i, id) in targets.enumerated() {
            guard let top = rowYs[id] else { continue }
            measured += 1
            if locationY >= top { hit = i + 1 }
        }
        if measured > 0 { return Array(targets.prefix(hit)) }
        let n = min(targets.count, max(0, Int((translationY / 44).rounded())))
        return Array(targets.prefix(n))
    }
}

/// One fill-handle drag: pressing arms it, moving down previews target rows, releasing sends once, Escape cancels.
internal struct Filled: ViewModifier {
    internal let targets: [String]
    internal let rowYs: [String: CGFloat]
    @Binding internal var session: FillSession
    internal let show: ([String]?) -> Void
    internal let send: ([String]) -> Void
    #if canImport(AppKit)
    @State private var escapeMonitor: Any?
    #endif

    internal func body(content: Content) -> some View {
        content.gesture(
            DragGesture(minimumDistance: Scale.pad, coordinateSpace: .global)
                .onChanged { v in
                    let ids = session.drag(targets: targets, locationY: v.location.y, translationY: v.translation.height, rowYs: rowYs)
                    #if canImport(AppKit)
                    armEscape()
                    #endif
                    show(ids)
                }
                .onEnded { _ in
                    #if canImport(AppKit)
                    disarmEscape()
                    #endif
                    let ids = session.end()
                    show(nil)
                    if !ids.isEmpty { send(ids) }
                })
            .onDisappear {
                #if canImport(AppKit)
                disarmEscape()
                #endif
            }
    }

    #if canImport(AppKit)
    @MainActor
    private func armEscape() {
        guard escapeMonitor == nil, session.phase != .idle else { return }
        escapeMonitor = NSEvent.addLocalMonitorForEvents(matching: .keyDown) { event in
            guard event.keyCode == 53 else { return event }
            let consumed = MainActor.assumeIsolated { () -> Bool in
                guard session.cancel() else { return false }
                show(nil)
                disarmEscape()
                return true
            }
            return consumed ? nil : event
        }
    }

    @MainActor
    private func disarmEscape() {
        guard let m = escapeMonitor else { return }
        NSEvent.removeMonitor(m)
        escapeMonitor = nil
    }
    #endif
}

@MainActor
internal func fillCells(
    _ table: Blocks.Table, _ col: Column, _ value: Cell, _ targets: [String], _ grid: Binding<GridState>,
    act: @escaping @MainActor (BlockAction) -> Void, acted: (@MainActor (BlockAction) async -> Bool)?
) {
    guard let edit = table.edit, !targets.isEmpty else { return }
    for id in targets {
        let e = CellEdit(row: id, column: col.id, value: value)
        let k = GridState.key(id, col.id)
        grid.wrappedValue.out[k] = value
        let a = BlockAction(action: edit.action, values: [edit.name: e.json])
        Task { @MainActor in
            var ok = true
            if let acted { ok = await acted(a) } else { act(a) }
            grid.wrappedValue.out[k] = nil
            if !ok { grid.wrappedValue.refused = k }
        }
    }
    announce("Filled \(targets.count) \(targets.count == 1 ? "row" : "rows")")
}

/// One horizontal pointer drag in global space, shared by local resize handles.
internal struct ResizedDrag: ViewModifier {
    internal let onDrag: (CGFloat) -> Void
    internal let onEnd: () -> Void

    internal func body(content: Content) -> some View {
        content.gesture(
            DragGesture(minimumDistance: 0, coordinateSpace: .global)
                .onChanged { onDrag($0.translation.width) }
                .onEnded { _ in onEnd() })
    }
}
