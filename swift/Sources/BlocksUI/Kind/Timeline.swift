import Blocks
import SwiftUI

private let zooms: [CGFloat] = [48, 32, 24, 16, 8, 4]
private let weekdays = ["T", "F", "S", "S", "M", "T", "W"]
private let monthNames = [
    "January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December",
]

private struct Axis {
    let f: Int
    let t: Int
    let day: CGFloat
    let today: Int?
    var n: Int { t - f + 1 }
    var level: Int { day >= 24 ? 1 : day >= 12 ? 2 : 3 }
}

private func lanes(_ bars: [TimeBar]) -> (of: [String: Int], n: Int) {
    var ends: [Int] = []
    var of: [String: Int] = [:]
    for x in bars.sorted(by: { (dayNumber($0.start) ?? 0) < (dayNumber($1.start) ?? 0) }) {
        let s = dayNumber(x.start) ?? 0
        let i = ends.firstIndex { $0 < s } ?? ends.count
        if i == ends.count { ends.append(0) }
        ends[i] = dayNumber(x.end) ?? s
        of[x.id] = i
    }
    return (of, max(1, ends.count))
}

private struct Grabbed: ViewModifier {
    let block: Timeline
    let grab: BarGrab
    let gesture: Blocks.Gesture?
    let label: String
    let day: CGFloat
    let show: (DaySpan?) -> Void

    func body(content: Content) -> some View {
        if let gesture {
            content.modifier(
                Gestured(
                    rules: block, grab: grab, gesture: gesture, label: label, reach: { Days(Int(($0.translation.width / day).rounded())) },
                    value: { (try? JSONValue($0)) ?? .null }, show: show))
        } else {
            content.accessibilityElement(children: .ignore).accessibilityLabel(label)
        }
    }
}

private func height(_ subs: Int) -> CGFloat { max(44, 12 + CGFloat(subs) * 32) }

private struct Band: Identifiable {
    let id: String
    let rows: [FlatTrack]
    let detail: [Block]
}

internal struct TimelineBlock: View {
    @Environment(\.look) private var look
    @Environment(\.act) private var act
    @Environment(\.behaved) private var behaved
    @Environment(\.setState) private var setState
    @Environment(\.fixedNow) private var fixedNow
    @Environment(\.today) private var screenToday
    @State private var width: CGFloat = 390
    @State private var zoom: CGFloat?
    @State private var held: [String: DaySpan] = [:]
    @State private var scroll = ScrollPosition(x: 0)
    @State private var localOne: String?
    @State private var hasLocalOne = false
    @State private var opened: Set<String>?
    @State private var hovered: String?
    internal let block: Timeline

    private var hasAside: Bool { block.aside != nil }
    private var hasActions: Bool { anyTrackActions(block.tracks) }
    private var foldOne: Bool { block.fold == .one }
    private func lab(_ wide: Bool) -> CGFloat { hasActions ? (wide ? 264 : 160) : (wide ? 200 : 128) }
    private func asideWidth(_ wide: Bool) -> CGFloat { hasAside && wide ? Scale.strip + Token.s4 : 0 }
    private func leadWidth(_ wide: Bool) -> CGFloat { lab(wide) + (hasAside && wide ? asideWidth(wide) + 1 : 0) }

    private func isOpen(_ id: String, depth: Int) -> Bool {
        if foldOne && depth == 0 {
            if let key = block.id, !key.isEmpty, let lit = behaved.state[key] {
                if case .string(let s) = lit { return s == id }
                return false
            }
            return (hasLocalOne ? localOne : openParentTrack(block.tracks)) == id
        }
        return (opened ?? initialOpenTracks(block.tracks)).contains(id)
    }

    private func toggle(_ id: String, _ want: Bool?, depth: Int) {
        let next = want ?? !isOpen(id, depth: depth)
        if foldOne && depth == 0 {
            hasLocalOne = true
            localOne = next ? id : nil
            if let key = block.id, !key.isEmpty {
                setState([key: next ? .string(id) : .null])
            }
        } else {
            var current = opened ?? initialOpenTracks(block.tracks)
            if next { current.insert(id) } else { current.remove(id) }
            opened = current
        }
    }

    private func flatten(_ rows: [TimeRow], depth: Int, _ out: inout [FlatTrack]) {
        for r in rows {
            let kids = r.children ?? []
            let open = !kids.isEmpty && isOpen(r.id, depth: depth)
            out.append(FlatTrack(row: r, depth: depth, hasChildren: !kids.isEmpty, open: open, lanes: lanes(r.bars)))
            if open { flatten(kids, depth: depth + 1, &out) }
        }
    }

    internal var body: some View {
        Group {
            if hasAside || hasActions {
                ViewThatFits(in: .horizontal) {
                    card(wide: true).frame(minWidth: Scale.wide, idealWidth: Scale.wide, maxWidth: .infinity)
                    card(wide: false)
                }
            } else {
                card(wide: width >= Scale.wide)
            }
        }
        .onGeometryChange(for: CGFloat.self) { $0.size.width } action: { width = $0 }
        .accessibilityElement(children: .contain)
        .accessibilityLabel(block.title ?? "Timeline")
    }

    private func card(wide: Bool) -> some View {
        let span = wide ? max(width, Scale.wide) : width
        return VStack(alignment: .leading, spacing: 0) {
            header
            Rectangle().fill(look.palette.line).frame(height: 1)
            if let f = dayNumber(block.from), let t = dayNumber(block.to), t >= f, !block.tracks.isEmpty {
                let td = timelineToday(block, screenToday: screenToday, now: fixedNow.orNow)
                grid(Axis(f: f, t: t, day: zoom ?? min(48, max(24, (span - leadWidth(wide)) / CGFloat(t - f + 1))), today: td), wide: wide)
            } else {
                Text(block.empty ?? "Nothing scheduled").ui(15, .regular, look).foregroundStyle(look.palette.mute)
                    .padding(16).frame(maxWidth: .infinity, alignment: .leading)
            }
        }
        .background(look.palette.card)
        .overlay(Rectangle().strokeBorder(look.palette.edge, lineWidth: 1))
    }

    private var header: some View {
        HStack(spacing: 4) {
            Text(block.title ?? "").ui(15, .semibold, look).foregroundStyle(look.palette.foreground)
            Spacer()
            zoomButton("−", "zoom out", disabled: zoom == 4) { zooms.first { $0 < (zoom ?? 24) } ?? 4 }
            zoomButton("fit", "fit to width", disabled: zoom == nil) { nil }
            zoomButton("+", "zoom in", disabled: zoom == 48) { zooms.reversed().first { $0 > (zoom ?? 24) } ?? 48 }
        }
        .padding(.horizontal, 12).frame(minHeight: 44)
    }

    private func zoomButton(_ text: String, _ name: String, disabled: Bool, to: @escaping () -> CGFloat?) -> some View {
        Button(text) { zoom = to() }.buttonStyle(.plain).frame(minWidth: 44, minHeight: 44).disabled(disabled)
            .accessibilityLabel(name)
    }

    private func bands() -> [Band] {
        var flat: [FlatTrack] = []
        flatten(block.tracks, depth: 0, &flat)
        var out: [Band] = []
        var cur: [FlatTrack] = []
        for item in flat {
            cur.append(item)
            let detail = hasAside && item.row.fold?.open == true ? (item.row.detail ?? []) : []
            if !detail.isEmpty {
                out.append(Band(id: cur[0].row.id, rows: cur, detail: detail))
                cur = []
            }
        }
        if !cur.isEmpty { out.append(Band(id: cur[0].row.id, rows: cur, detail: [])) }
        return out
    }

    private func setHover(_ id: String, _ on: Bool) {
        hovered = on ? id : (hovered == id ? nil : hovered)
    }

    private func rowHeight(_ item: FlatTrack, wide: Bool) -> CGFloat {
        let base = max(height(item.lanes.n), trackMetaHeight(item.row, wide: wide, depth: item.depth))
        return hasAside && !wide && item.row.aside != nil ? max(base, Scale.strip + Token.s2) : base
    }

    private func headHeight(_ ax: Axis) -> CGFloat { ax.level == 3 ? 24 : 56 }

    private func bandHeight(_ band: Band, index: Int, ax: Axis, wide: Bool) -> CGFloat {
        (index == 0 ? headHeight(ax) : 0) + band.rows.reduce(0) { $0 + rowHeight($1, wide: wide) }
    }

    private func grid(_ ax: Axis, wide: Bool) -> some View {
        let off = Set((block.off ?? []).compactMap(dayNumber))
        let groups = bands()
        return VStack(alignment: .leading, spacing: 0) {
            ForEach(Array(groups.enumerated()), id: \.element.id) { index, band in
                let h = bandHeight(band, index: index, ax: ax, wide: wide)
                HStack(alignment: .top, spacing: 0) {
                    VStack(alignment: .leading, spacing: 0) {
                        if index == 0 { leadHead(ax, wide: wide) }
                        ForEach(band.rows, id: \.row.id) { item in
                            rowLead(item, height: rowHeight(item, wide: wide), wide: wide)
                        }
                    }
                    .frame(width: leadWidth(wide))
                    Rectangle().fill(look.palette.line).frame(width: 1, height: h)
                    ScrollView(.horizontal) {
                        VStack(alignment: .leading, spacing: 0) {
                            if index == 0 { axis(ax, off) }
                            ForEach(band.rows, id: \.row.id) { item in
                                lane(item.row, item.lanes, ax, off, h: rowHeight(item, wide: wide))
                            }
                        }
                        .frame(width: CGFloat(ax.n) * ax.day)
                    }
                    .frame(height: h)
                    .scrollPosition($scroll)
                }
                .frame(height: h)
                if !band.detail.isEmpty {
                    VStack(alignment: .leading, spacing: Token.s2) {
                        BlockStack(blocks: band.detail)
                    }
                    .padding(Token.s2)
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .background(look.palette.background)
                    .overlay(alignment: .bottom) { Rectangle().fill(look.palette.line).frame(height: 1) }
                }
            }
        }
    }

    private func leadHead(_ ax: Axis, wide: Bool) -> some View {
        let h = headHeight(ax)
        return HStack(alignment: .bottom, spacing: 0) {
            Color.clear.frame(width: lab(wide), height: h)
            if hasAside && wide, let col = block.aside?.label {
                Rectangle().fill(look.palette.line).frame(width: 1, height: h)
                Text(col).ui(Scale.meta, .semibold, look).foregroundStyle(look.palette.mute).lineLimit(1)
                    .padding(.vertical, Scale.pad).padding(.horizontal, Token.s2)
                    .frame(width: asideWidth(wide), height: h, alignment: .bottom)
            }
        }
    }

    private func rowLead(_ item: FlatTrack, height h: CGFloat, wide: Bool) -> some View {
        let r = item.row
        let label = TimelineTrackTitle(item: item, wide: wide, hovered: hovered == r.id) {
            toggle($0, $1, depth: item.depth)
        }
        let view = Group {
            if hasAside && wide {
                HStack(spacing: 0) {
                    label.frame(width: lab(wide), height: h)
                    Rectangle().fill(look.palette.line).frame(width: 1, height: h)
                    asideCell(r, wide: true).frame(width: asideWidth(wide), height: h)
                }
            } else if hasAside {
                VStack(alignment: .leading, spacing: 0) {
                    label
                    if r.aside != nil {
                        asideCell(r, wide: false).padding(.horizontal, Token.s2)
                    }
                }
                .frame(width: lab(wide), height: h, alignment: .leading)
            } else {
                label.frame(height: h)
            }
        }
        .overlay(alignment: .bottom) { Rectangle().fill(look.palette.line).frame(height: 1) }
        #if !os(iOS)
            return view.onHover { setHover(r.id, $0) }
        #else
            return view
        #endif
    }

    @ViewBuilder
    private func asideCell(_ r: TimeRow, wide: Bool) -> some View {
        if let badge = r.aside {
            let detail = r.detail ?? []
            if detail.isEmpty {
                Pill(badge: badge)
                    .frame(maxWidth: .infinity, alignment: wide ? .center : .leading)
            } else {
                let open = r.fold?.open == true
                let col = block.aside?.label ?? ""
                let text = badge.text.text(at: fixedNow.orNow, behaved.view.values)
                let name = text.isEmpty ? "\(r.title), \(col)" : "\(r.title), \(col), \(text)"
                Button {
                    act(BlockAction(action: "fold", block: block.id, values: ["row": .string(r.id), "open": .bool(!open)]))
                } label: {
                    Pill(badge: Blocks.Label(glyph: badge.glyph, mono: badge.mono, text: badge.text, tone: badge.tone))
                        .frame(minWidth: 44, minHeight: 44, alignment: wide ? .center : .leading)
                        .contentShape(.rect)
                }
                .buttonStyle(.plain)
                .accessibilityLabel(name)
                .accessibilityValue(open ? "expanded" : "collapsed")
                .modifier(Identified(id: "fold", action: true))
            }
        } else {
            Color.clear
        }
    }

    private func axis(_ ax: Axis, _ off: Set<Int>) -> some View {
        var months: [(Int, Int)] = []
        var d = ax.f
        while d <= ax.t {
            let m = civil(d).month
            let k = (d...ax.t).prefix { civil($0).month == m }.count
            months.append((d, k))
            d += k
        }
        return VStack(alignment: .leading, spacing: 0) {
            HStack(spacing: 0) {
                ForEach(months, id: \.0) { start, k in
                    let name = monthNames[civil(start).month - 1]
                    Text("\(ax.level == 3 && CGFloat(k) * ax.day < 90 ? String(name.prefix(3)) : name) \(String(civil(start).year))")
                        .ui(12, .semibold, look).lineLimit(1).padding(.leading, 8)
                        .frame(width: CGFloat(k) * ax.day, height: 24, alignment: .leading)
                }
            }
            if ax.level < 3 {
                HStack(spacing: 0) {
                    ForEach(ax.f...ax.t, id: \.self) { d in
                        let wd = weekdays[((d % 7) + 7) % 7]
                        let isToday = ax.today == d
                        VStack(spacing: 0) {
                            if ax.level == 1 || wd == "M" || d == ax.f {
                                Text(String(civil(d).day)).ui(12, .semibold, look)
                                    .foregroundStyle(isToday ? look.palette.lead : off.contains(d) ? look.palette.mute : look.palette.foreground)
                            }
                            if ax.level == 1 { Text(wd).ui(12, .regular, look).foregroundStyle(isToday ? look.palette.lead : look.palette.mute) }
                        }
                        .frame(width: ax.day, height: 32)
                        .background(off.contains(d) ? look.palette.background : .clear)
                    }
                }
            }
        }
        .foregroundStyle(look.palette.foreground)
        .accessibilityHidden(true)
    }

    private func lane(_ r: TimeRow, _ l: (of: [String: Int], n: Int), _ ax: Axis, _ off: Set<Int>, h: CGFloat) -> some View {
        let content = ZStack(alignment: .topLeading) {
            ForEach(Array(off.filter { $0 >= ax.f && $0 <= ax.t }).sorted(), id: \.self) { d in
                Rectangle().fill(look.palette.background).frame(width: ax.day)
                    .offset(x: CGFloat(d - ax.f) * ax.day).accessibilityHidden(true)
            }
            drawing(r, ax)
            ForEach(r.bars.filter { visible($0, ax) }, id: \.id) { x in bar(r, x, CGFloat(l.of[x.id] ?? 0), ax) }
            if let td = ax.today {
                Rectangle().fill(look.palette.lead).frame(width: Token.ring)
                    .offset(x: CGFloat(td - ax.f) * ax.day).allowsHitTesting(false).accessibilityHidden(true)
            }
        }
        .frame(width: CGFloat(ax.n) * ax.day, height: h, alignment: .topLeading)
        .clipped()
        .overlay(alignment: .bottom) { Rectangle().fill(look.palette.line).frame(height: 1) }
        .accessibilityElement(children: .contain)
        .accessibilityLabel(r.title)
        #if !os(iOS)
            return content.onHover { setHover(r.id, $0) }
        #else
            return content
        #endif
    }

    private func visible(_ x: TimeBar, _ ax: Axis) -> Bool {
        guard let s = dayNumber(x.start), let e = dayNumber(x.end) else { return false }
        return e >= ax.f && s <= ax.t
    }

    @ViewBuilder
    private func drawing(_ r: TimeRow, _ ax: Axis) -> some View {
        let key = "row:\(r.id)"
        let target = Color.clear.contentShape(Rectangle())
        if let draw = r.draw ?? block.draw {
            ZStack(alignment: .topLeading) {
                target.modifier(
                    Grabbed(block: block, grab: .row(r.id), gesture: draw, label: "\(r.title), Add a bar", day: ax.day) {
                        held[key] = $0
                    })
                if let s = held[key], let a = dayNumber(s.start), let b = dayNumber(s.end) {
                    Rectangle().strokeBorder(look.palette.lead, style: StrokeStyle(lineWidth: 1, dash: [3]))
                        .frame(width: CGFloat(b - a + 1) * ax.day, height: 28)
                        .offset(x: CGFloat(a - ax.f) * ax.day, y: 8).allowsHitTesting(false)
                }
            }
        } else {
            target
        }
    }

    private func tone(_ x: TimeBar) -> Color {
        let p = look.palette
        switch x.tone?.rawValue {
        case "ok": return p.green
        case "warn": return p.amber
        case "bad": return p.red
        case "info": return p.cyan
        case "accent": return p.purple
        case "mute": return p.edge
        case let other?: return p.tones[other] ?? .clear
        default: return .clear
        }
    }

    private func seriesColors(_ x: TimeBar) -> [Color] {
        switch x.series {
        case .seriesColour(let c): return look.palette.series(c).map { [$0] } ?? []
        case .list(let cs): return cs.compactMap(look.palette.series)
        case nil: return []
        }
    }

    @ViewBuilder
    private func barFill(_ x: TimeBar, _ cats: [Color]) -> some View {
        if cats.count > 1 {
            VStack(spacing: 0) {
                ForEach(Array(cats.enumerated()), id: \.offset) { _, c in
                    ZStack(alignment: .leading) {
                        look.palette.card.overlay(c.opacity(Token.wash))
                        Rectangle().fill(c).frame(width: Token.rule)
                    }
                }
            }
        } else if let c = cats.first {
            look.palette.card.overlay(c.opacity(Token.wash))
            Rectangle().fill(c).frame(width: Token.rule)
        } else {
            Rectangle().fill(look.palette.card)
            Rectangle().fill(tone(x)).frame(width: Token.rule)
        }
    }

    private func bar(_ r: TimeRow, _ x: TimeBar, _ y: CGFloat, _ ax: Axis) -> some View {
        let (s, e) = (dayNumber(held[x.id]?.start ?? x.start) ?? ax.f, dayNumber(held[x.id]?.end ?? x.end) ?? ax.f)
        let (a, b) = (max(s, ax.f), min(e, ax.t))
        let name =
            "\(x.label ?? "Bar"), \(dayWords(x.start, x.end))\(x.progress.map { ", \($0) % done" } ?? "")\(x.fixed == true ? ", fixed" : "")"
        let fixed = x.fixed == true
        let cats = seriesColors(x)
        let accent = cats.count == 1 ? cats[0] : look.palette.lead
        let move = r.move ?? block.move
        let stretch = r.stretch ?? block.stretch
        let grips = !fixed && stretch != nil && ax.level == 1
        return ZStack(alignment: .leading) {
            barFill(x, cats)
            if let p = x.progress {
                Rectangle().fill(fixed ? look.palette.mute : accent).frame(height: 2)
                    .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .bottomLeading)
                    .scaleEffect(x: CGFloat(p) / 100, anchor: .leading)
            }
            Text(x.label ?? "").ui(13, .regular, look).lineLimit(1).truncationMode(.tail).padding(.leading, 11)
                .padding(.trailing, 8).foregroundStyle(fixed ? look.palette.mute : look.palette.foreground)
        }
        .overlay(Rectangle().strokeBorder(fixed ? look.palette.edge : accent, lineWidth: 1))
        .frame(width: max(ax.day, CGFloat(b - a + 1) * ax.day), height: 28)
        .modifier(Grabbed(block: block, grab: .bar(x.id, .body), gesture: move, label: name, day: ax.day) { held[x.id] = $0 })
        .overlay(alignment: .leading) { if grips && s >= ax.f { grip(x, .start, stretch, ax) } }
        .overlay(alignment: .trailing) { if grips && e <= ax.t { grip(x, .end, stretch, ax) } }
        .offset(x: CGFloat(a - ax.f) * ax.day, y: 8 + y * 32)
    }

    private func grip(_ x: TimeBar, _ part: BarGrab.Part, _ stretch: Blocks.Gesture?, _ ax: Axis) -> some View {
        Rectangle().fill(look.palette.mute).frame(width: 2, height: 12).frame(width: 22, height: 44)
            .contentShape(Rectangle())
            .modifier(
                Grabbed(
                    block: block, grab: .bar(x.id, part), gesture: stretch,
                    label: "\(part == .start ? "Start" : "End") of \(x.label ?? "bar")", day: ax.day
                ) { held[x.id] = $0 })
    }
}

extension Palette {
    internal func series(_ c: SeriesColour) -> Color? {
        switch c {
        case .int(let i): series(Int(i))
        case .seriesHue(let h): SeriesHue.all.firstIndex(of: h).map(series)
        }
    }
}
