import Blocks
import SwiftUI

internal struct FlatTrack {
    internal let row: TimeRow
    internal let depth: Int
    internal let hasChildren: Bool
    internal let open: Bool
    internal let lanes: (of: [String: Int], n: Int)
}

internal func timelineToday(_ block: Timeline, screenToday: String?, now: Date) -> Int? {
    guard let f = dayNumber(block.from), let t = dayNumber(block.to), t >= f else { return nil }
    let raw: String
    if let explicit = block.today ?? screenToday {
        raw = explicit
    } else {
        var cal = Calendar(identifier: .gregorian)
        cal.timeZone = .current
        let c = cal.dateComponents([.year, .month, .day], from: now)
        raw = String(format: "%04d-%02d-%02d", c.year ?? 0, c.month ?? 0, c.day ?? 0)
    }
    guard let d = dayNumber(raw), d >= f, d <= t else { return nil }
    return d
}

internal func anyTrackActions(_ rows: [TimeRow]) -> Bool {
    rows.contains { r in
        !(r.actions ?? []).isEmpty || !(r.flags ?? []).isEmpty || anyTrackActions(r.children ?? [])
    }
}

internal func openParentTrack(_ rows: [TimeRow]) -> String? {
    for r in rows {
        if !(r.children ?? []).isEmpty && r.fold?.open == true { return r.id }
    }
    return nil
}

internal func initialOpenTracks(_ rows: [TimeRow]) -> Set<String> {
    var out = Set<String>()
    for r in rows {
        let kids = r.children ?? []
        if !kids.isEmpty && r.fold?.open == true { out.insert(r.id) }
        out.formUnion(initialOpenTracks(kids))
    }
    return out
}

internal func trackShowsActions(hasActions: Bool, wide: Bool, hovered: Bool, focused: Bool) -> Bool {
    guard hasActions else { return false }
    #if os(iOS)
        return true
    #else
        return !wide || hovered || focused
    #endif
}

private func wrappedRows(_ widths: [CGFloat], in avail: CGFloat, gap: CGFloat) -> Int {
    guard !widths.isEmpty else { return 0 }
    var rows = 1
    var x: CGFloat = 0
    for w in widths {
        if x > 0 && x + gap + w > avail {
            rows += 1
            x = w
        } else {
            x += (x > 0 ? gap : 0) + w
        }
    }
    return rows
}

internal func trackMetaHeight(_ r: TimeRow, wide: Bool, depth: Int = 0) -> CGFloat {
    let flags = r.flags ?? []
    let acts = r.actions ?? []
    if flags.isEmpty && acts.isEmpty { return 0 }
    let hasKids = !(r.children ?? []).isEmpty
    let top: CGFloat = hasKids ? 44 : (r.subtitle != nil ? 38 : 22)
    let padH: CGFloat = !wide ? Scale.pad * 2 : Scale.meta
    let indent = CGFloat(depth) * (Scale.meta + Scale.gap)
    let avail = max(44, (wide ? 264 : 160) - padH * 2 - indent)
    let actWidths: [CGFloat] = acts.map { a in
        if let m = a.menu, !m.isEmpty { return 44 }
        if a.icon != nil { return 44 }
        return max(44, CGFloat(a.label.count) * 8 + 24)
    }
    let actRows = wrappedRows(actWidths, in: avail, gap: Scale.pad)
    let actH = CGFloat(actRows) * 44 + CGFloat(max(0, actRows - 1)) * 4
    let flagH: CGFloat = flags.isEmpty ? 0 : (!wide && flags.count > 1 ? 52 : 26)
    let metaH: CGFloat
    #if os(iOS)
        metaH = flagH + (flagH > 0 && actH > 0 ? 4 : 0) + actH
    #else
        metaH = wide ? max(flagH, actH) : flagH + (flagH > 0 && actH > 0 ? 4 : 0) + actH
    #endif
    return top + 4 + metaH + 16
}

internal struct TimelineTrackTitle: View {
    @Environment(\.look) private var look
    @FocusState private var focused: String?
    internal let item: FlatTrack
    internal let wide: Bool
    internal let hovered: Bool
    internal let toggle: (String, Bool?) -> Void

    private var flags: [Blocks.Label] { item.row.flags ?? [] }
    private var acts: [Act] { item.row.actions ?? [] }

    private var alwaysShowActions: Bool {
        #if os(iOS)
            return true
        #else
            return !wide
        #endif
    }

    internal var body: some View {
        let r = item.row
        let padH: CGFloat = !wide && (!flags.isEmpty || !acts.isEmpty) ? Scale.pad * 2 : Scale.meta
        let indent = CGFloat(item.depth) * (Scale.meta + Scale.gap)
        if !item.hasChildren && flags.isEmpty && acts.isEmpty && item.depth == 0 {
            simpleTitle(r)
        } else {
            VStack(alignment: .leading, spacing: Scale.pad) {
                HStack(spacing: Scale.pad / 2) {
                    if item.hasChildren { caret(r) }
                    VStack(alignment: .leading, spacing: Scale.pad / 2) {
                        Text(r.title).ui(Scale.title, item.hasChildren ? .semibold : .regular, look)
                            .foregroundStyle(look.palette.foreground).lineLimit(1)
                        if let s = r.subtitle {
                            Text(s).ui(Scale.meta, .regular, look).foregroundStyle(look.palette.mute).lineLimit(1)
                        }
                    }
                }
                if !flags.isEmpty || !acts.isEmpty { meta(r) }
            }
            .padding(.leading, padH + indent).padding(.trailing, padH)
            .frame(maxWidth: .infinity, alignment: .leading)
            .contentShape(Rectangle())
        }
    }

    private func simpleTitle(_ r: TimeRow) -> some View {
        VStack(alignment: .leading, spacing: Scale.pad / 2) {
            Text(r.title).ui(Scale.title, .regular, look).foregroundStyle(look.palette.foreground).lineLimit(1)
            if let s = r.subtitle { Text(s).ui(Scale.meta, .regular, look).foregroundStyle(look.palette.mute).lineLimit(1) }
        }
        .padding(.horizontal, Scale.meta).frame(maxWidth: .infinity, alignment: .leading)
    }

    @ViewBuilder
    private func focusKey<V: View>(_ view: V, _ key: String) -> some View {
        if look.still { view } else { view.focused($focused, equals: key) }
    }

    private func caret(_ r: TimeRow) -> some View {
        let button = focusKey(
            Button {
                toggle(r.id, nil)
            } label: {
                Image(systemName: item.open ? "chevron.down" : "chevron.right")
                    .font(.system(size: Scale.count, weight: .bold))
                    .foregroundStyle(look.palette.mute)
                    .frame(minWidth: 44, minHeight: 44)
                    .contentShape(Rectangle())
            }
            .buttonStyle(.plain).pointer()
            .accessibilityLabel(r.title)
            .accessibilityValue(item.open ? "expanded" : "collapsed"),
            "caret"
        )
        #if os(macOS)
            return button
                .onKeyPress(.leftArrow) {
                    guard item.open else { return .ignored }
                    toggle(r.id, false)
                    return .handled
                }
                .onKeyPress(.rightArrow) {
                    guard !item.open else { return .ignored }
                    toggle(r.id, true)
                    return .handled
                }
        #else
            return button
        #endif
    }

    @ViewBuilder
    private func meta(_ r: TimeRow) -> some View {
        if alwaysShowActions {
            VStack(alignment: .leading, spacing: Scale.pad) {
                if !flags.isEmpty { flagRow }
                if !acts.isEmpty { actionRow(r) }
            }
        } else {
            let showActs = trackShowsActions(hasActions: !acts.isEmpty, wide: wide, hovered: hovered, focused: !look.still && focused != nil)
            ZStack(alignment: .leading) {
                if !flags.isEmpty {
                    flagRow.opacity(showActs ? 0 : 1).allowsHitTesting(!showActs)
                }
                if !acts.isEmpty {
                    actionRow(r).opacity(showActs ? 1 : 0).allowsHitTesting(showActs)
                }
            }
        }
    }

    private var flagRow: some View {
        PillRow(gap: Scale.pad) {
            ForEach(Array(flags.enumerated()), id: \.offset) { _, f in Pill(badge: f) }
        }
    }

    private func actionRow(_ r: TimeRow) -> some View {
        PillRow(gap: Scale.pad) {
            ForEach(Array(acts.enumerated()), id: \.offset) { idx, a in
                focusKey(TimelineTrackAction(rowId: r.id, index: idx, act: a), "act-\(idx)")
            }
        }
    }
}

internal struct TimelineTrackAction: View {
    @Environment(\.look) private var look
    internal let rowId: String
    internal let index: Int
    internal let act: Act

    internal var body: some View {
        if let menu = act.menu, !menu.isEmpty {
            MenuButton(name: "\(rowId)-\(index)", said: act.label, acts: menu) {
                More(title: act.label).frame(minWidth: 44, minHeight: 44)
            }
        } else {
            let tint = look.palette.tone(act.tone?.rawValue) ?? look.palette.link
            let label = act.icon.map { icon in blocksIconSymbols[icon].map { Text(Image(systemName: $0)) } ?? Text(icon) }
            ActButton(source: Source(act)) {
                (label ?? Text(act.label)).ui(Scale.meta, .semibold, look)
                    .padding(.horizontal, label == nil ? Scale.gap + Scale.pad : 0)
                    .frame(minWidth: 44, minHeight: Scale.avatar)
                    .tinted(look, tint)
                    .frame(minWidth: 44, minHeight: 44)
                    .contentShape(Rectangle())
            }
            .accessibilityLabel(act.label)
        }
    }
}
