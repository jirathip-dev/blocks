import Blocks
import SwiftUI

internal struct Entry {
    let label: String
    let href: String?
    let icon: String?
    let image: String?
    let current: Bool
    let badge: NavBadge?
    let menu: [Act]
    var muted: Muted?
    var parent = false
    var inner = false

    init(_ l: NavLink) {
        (label, href, icon, image, current, badge, menu) = (l.label, l.href, l.icon, l.image, l.current == true, l.badge, [])
        muted = l.muted
    }

    init(_ f: NavFooter) {
        (label, href, icon, image, current, badge, menu) = (f.label, f.href, f.icon, f.image, f.current == true, f.badge, f.menu ?? [])
    }

    init(_ i: NavItem) {
        (label, href, icon, image, current, badge, menu) = (i.label, i.href, i.icon, i.image, i.current == true, i.badge, [])
        muted = i.muted
        (parent, inner) = (i.children != nil, i.children?.contains { $0.current == true } == true)
    }

    var key: String { "\(label)\u{0}\(href ?? "")" }

    var symbol: String? { icon.flatMap { blocksIconSymbols[$0] } }

    var said: String {
        guard let badge else { return label }
        return "\(label) \(badge.count) \(badge.tone == .bad ? "need attention" : "new")"
    }
}

internal struct SidebarBlock: View {
    @Environment(\.look) private var look
    @Environment(\.thai) private var thai
    @Environment(\.folds) private var folds
    @Environment(\.open) private var open
    @Environment(\.openURL) private var openURL
    @AppStorage private var stored: String?
    @State private var flying: String?
    internal let block: Nav

    internal init(block: Nav) {
        self.block = block
        _stored = AppStorage("sidebar:\(block.id ?? "side")")
    }

    private var key: String { "sidebar:\(block.id ?? "side")" }
    private var pinned: Bool { stored.map { $0 == "1" } ?? (block.pinned == true) }

    internal var body: some View {
        ViewThatFits(in: .horizontal) {
            column(labels: pinned, pin: true).frame(width: pinned ? Scale.side : Scale.rail).background(look.palette.card)
                .frame(minWidth: Scale.wide, maxWidth: .infinity, alignment: .leading)
            VStack(alignment: .leading, spacing: 0) {
                if folds.open.contains(key) {
                    let barred = Set(cut.tabs.filter { !$0.parent }.map(\.key))
                    column(labels: true, brand: false, skip: barred, phone: true).background(look.palette.card)
                }
                tabBar
            }
        }
    }

    private var cut: (tabs: [Entry], rest: [Entry]) { Self.cut(block) }

    internal static func cut(_ block: Nav) -> (tabs: [Entry], rest: [Entry]) {
        let all = block.groups.filter { $0.wide != true }.flatMap(\.links).map(Entry.init) + (block.footer ?? []).map(Entry.init)
        let n = all.count <= 5 ? all.count : 4
        return (Array(all.prefix(n)), Array(all.dropFirst(n)))
    }

    private var tabBar: some View {
        let (tabs, rest) = cut
        let open = folds.open.contains(key)
        return HStack(spacing: 0) {
            ForEach(Array(tabs.enumerated()), id: \.offset) { i, e in
                if e.parent {
                    opener(e.label, filled: e.inner || open) { icon(e) }
                } else if !e.menu.isEmpty {
                    MenuButton(name: "foot-\(i)", said: e.said, acts: e.menu) {
                        icon(e).frame(minWidth: 44, minHeight: 44).contentShape(.rect)
                    }
                    .frame(maxWidth: .infinity).foregroundStyle(look.palette.lead).help(e.label)
                } else {
                    tab(e)
                }
            }
            if !rest.isEmpty {
                opener("More", filled: open || rest.contains { $0.current || $0.inner }) {
                    Text("•••").ui(Token.s4, .regular, look).frame(width: Scale.icon, height: Scale.icon).accessibilityHidden(true)
                }
            }
        }
        .padding(Scale.pad).modifier(TabBarGround(look: look))
        .padding(Token.s2)
    }

    private func tab(_ e: Entry) -> some View {
        row(e, labels: false).frame(maxWidth: .infinity, minHeight: 44).background(e.current ? look.palette.background : .clear, in: look.tabShape)
    }

    private func opener(_ name: String, filled: Bool, @ViewBuilder glyph: () -> some View) -> some View {
        Button { folds.flip(key) } label: {
            glyph().frame(maxWidth: .infinity, minHeight: 44).contentShape(.rect)
        }
        .buttonStyle(.plain).foregroundStyle(filled ? look.palette.foreground : look.palette.lead)
        .background(filled ? look.palette.background : .clear, in: look.tabShape)
        .help(name).accessibilityLabel(name).accessibilityAddTraits(filled ? [.isButton, .isSelected] : .isButton)
    }

    private func column(labels: Bool, pin: Bool = false, brand shows: Bool = true, skip: Set<String> = [], phone: Bool = false) -> some View {
        VStack(alignment: .leading, spacing: 0) {
            (labels ? AnyLayout(HStackLayout(spacing: 0)) : AnyLayout(VStackLayout(alignment: .leading, spacing: 0))) {
                if shows, let brand = block.brand { row(Entry(brand), labels: labels).bold() }
                if pin {
                    Button { stored = pinned ? "0" : "1" } label: {
                        Text(fieldWord(pinned ? "unpin" : "pin", thai: thai)).ui(Token.meta, .regular, look).foregroundStyle(look.palette.lead)
                    }
                    .buttonStyle(.plain).frame(minWidth: 44, minHeight: 44).padding(.horizontal, Token.s2)
                    .accessibilityLabel(fieldWord(pinned ? "unpinSide" : "pinSide", thai: thai))
                    .accessibilityAddTraits(pinned ? .isSelected : [])
                }
            }
            if block.groups.allSatisfy(\.links.isEmpty) {
                Text(block.empty ?? "No pages yet").ui(Token.fs, .regular, look).foregroundStyle(look.palette.mute)
                    .padding(Token.s2)
            }
            ForEach(Array(block.groups.filter { !phone || $0.wide != true }.enumerated()), id: \.offset) { _, group in
                if labels, let t = group.title, !t.isEmpty, group.links.contains(where: { !skip.contains(Entry($0).key) }) {
                    Text(t).ui(Token.meta, .regular, look).foregroundStyle(look.palette.mute).padding(.horizontal, Token.s2)
                }
                ForEach(Array(group.links.enumerated()), id: \.offset) { _, item in
                    if !skip.contains(Entry(item).key) {
                        if !labels, let kids = item.children, !kids.isEmpty { flyout(Entry(item), kids) } else { row(Entry(item), labels: labels) }
                    }
                    if labels, let kids = item.children, item.open == true || kids.contains(where: { $0.current == true }) {
                        ForEach(Array(kids.enumerated()), id: \.offset) { _, kid in
                            row(Entry(kid), labels: true, icon: false).padding(.leading, Scale.icon)
                        }
                    }
                }
            }
            ForEach(Array((block.footer ?? []).enumerated()), id: \.offset) { fi, link in
                let entry = Entry(link)
                if !skip.contains(entry.key) {
                    if !entry.menu.isEmpty {
                        MenuButton(name: "foot-\(fi)", said: entry.said, acts: entry.menu) {
                            line(entry, labels: labels).contentShape(.rect)
                        }
                        .help(entry.label)
                    } else {
                        row(entry, labels: labels)
                    }
                }
            }
        }
        .padding(.vertical, Token.s2)
    }

    @ViewBuilder private func flyout(_ e: Entry, _ kids: [NavLink]) -> some View {
        #if os(watchOS)
            row(e, labels: false)
        #else
            let shown = Binding { flying == e.key } set: { if !$0, flying == e.key { flying = nil } }
            Button { flying = flying == e.key ? nil : e.key } label: { line(e, labels: false).contentShape(.rect) }
                .buttonStyle(.plain).help(e.label).accessibilityLabel(e.said)
                .accessibilityAddTraits(e.inner ? [.isButton, .isSelected] : .isButton)
                .onHover { if $0 { flying = e.key } }
                .popover(isPresented: shown, arrowEdge: .trailing) {
                    VStack(alignment: .leading, spacing: 0) {
                        ForEach(Array(kids.enumerated()), id: \.offset) { _, kid in
                            row(Entry(kid), labels: true, icon: false) { flying = nil }
                        }
                    }
                    .padding(.vertical, Token.s2).frame(minWidth: Scale.side, alignment: .leading)
                    .presentationCompactAdaptation(.popover)
                }
        #endif
    }

    private func line(_ e: Entry, labels: Bool, icon shows: Bool = true) -> some View {
        HStack(spacing: Token.s2) {
            if shows { icon(e) }
            if labels {
                Text(e.label).ui(Token.fs, e.current ? .semibold : .regular, look).lineLimit(2)
                Spacer(minLength: 0)
                if let badge = e.badge {
                    Text(badge.count > 99 ? "99+" : String(badge.count)).ui(Token.meta, .regular, look)
                        .foregroundStyle(look.palette.tone(badge.tone?.rawValue) ?? look.palette.mute)
                }
            }
        }
        .foregroundStyle(e.muted != nil ? look.palette.mute : e.current ? look.palette.foreground : look.palette.lead)
        .padding(.horizontal, Token.s2).frame(minHeight: 44)
        .background(e.current ? look.palette.background : .clear)
    }

    @ViewBuilder private func row(_ e: Entry, labels: Bool, icon shows: Bool = true, then: @escaping () -> Void = {}) -> some View {
        if let muted = e.muted {
            Group {
                if let tap = muted.tap {
                    ActButton(source: Source(tap: tap)) { line(e, labels: labels, icon: shows).contentShape(.rect) }.buttonStyle(.plain)
                } else {
                    line(e, labels: labels, icon: shows)
                }
            }
            .help(e.label).accessibilityLabel(fieldWord("unavailable", ["label": e.label], thai: thai))
        } else {
            link(e, labels: labels, icon: shows, then: then)
        }
    }

    private func link(_ e: Entry, labels: Bool, icon shows: Bool, then: @escaping () -> Void) -> some View {
        Button {
            then()
            if let href = e.href, linkable(href), let url = URL(string: href) {
                Follows.follow(url, open: open, openURL: openURL)
            }
        } label: {
            line(e, labels: labels, icon: shows).contentShape(.rect)
        }
        .buttonStyle(.plain).help(e.label).accessibilityLabel(e.said)
        .accessibilityAddTraits(e.current ? [.isLink, .isSelected] : .isLink)
    }

    @ViewBuilder private func icon(_ e: Entry) -> some View {
        Group {
            if let image = e.image, !image.isEmpty {
                Picture(src: image, alt: nil, fit: true)
            } else if let symbol = e.symbol {
                Image(systemName: symbol).font(.system(size: Token.s4, weight: .light))
            } else {
                Text(e.icon.flatMap { $0.isEmpty ? nil : $0 } ?? e.label.prefix(1).uppercased()).ui(Token.s4, .regular, look)
            }
        }
        .frame(width: Scale.icon, height: Scale.icon).accessibilityHidden(true)
    }
}
