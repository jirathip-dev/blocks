import Blocks
import SwiftUI

private struct Entry {
    let label: String
    let href: String?
    let icon: String?
    let image: String?
    let current: Bool
    let badge: SideBadge?

    init(_ l: SideLink) {
        (label, href, icon, image, current, badge) = (l.label, l.href, l.icon, l.image, l.current == true, l.badge)
    }

    init(_ i: SideItem) {
        (label, href, icon, image, current, badge) = (i.label, i.href, i.icon, i.image, i.current == true, i.badge)
    }

    var said: String {
        guard let badge else { return label }
        return "\(label) \(badge.count) \(badge.tone == .bad ? "need attention" : "new")"
    }
}

internal struct SidebarBlock: View {
    @Environment(\.look) private var look
    @Environment(\.folds) private var folds
    @Environment(\.open) private var open
    @Environment(\.openURL) private var openURL
    @AppStorage private var stored: String?
    internal let block: Sidebar

    internal init(block: Sidebar) {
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
                bar
                if folds.open.contains(key) { column(labels: true).background(look.palette.card) }
            }
        }
    }

    private var title: String {
        let pages = block.groups.flatMap(\.links).flatMap { [Entry($0)] + ($0.children ?? []).map(Entry.init) }
        let here = (pages + (block.footer ?? []).map(Entry.init)).first(where: \.current)
        return here?.label ?? block.brand?.label ?? block.label
    }

    private var bar: some View {
        HStack(spacing: Token.s2) {
            Button { folds.flip(key) } label: { Text("≡").ui(Token.s4, .regular, look) }
                .buttonStyle(.plain).frame(minWidth: 44, minHeight: 44).accessibilityLabel("menu")
            Text(title).ui(Token.fs, .regular, look).lineLimit(1)
            Spacer(minLength: 0)
        }
        .padding(.horizontal, Token.s2).background(look.palette.card)
    }

    private func column(labels: Bool, pin: Bool = false) -> some View {
        VStack(alignment: .leading, spacing: 0) {
            (labels ? AnyLayout(HStackLayout(spacing: 0)) : AnyLayout(VStackLayout(alignment: .leading, spacing: 0))) {
                if let brand = block.brand { row(Entry(brand), labels: labels).bold() }
                if pin {
                    Button { stored = pinned ? "0" : "1" } label: {
                        Text(pinned ? "unpin" : "pin").ui(Token.meta, .regular, look).foregroundStyle(look.palette.lead)
                    }
                    .buttonStyle(.plain).frame(minWidth: 44, minHeight: 44).padding(.horizontal, Token.s2)
                    .accessibilityLabel(pinned ? "unpin sidebar" : "pin sidebar")
                    .accessibilityAddTraits(pinned ? .isSelected : [])
                }
            }
            if block.groups.allSatisfy(\.links.isEmpty) {
                Text(block.empty ?? "No pages yet").ui(Token.fs, .regular, look).foregroundStyle(look.palette.mute)
                    .padding(Token.s2)
            }
            ForEach(Array(block.groups.enumerated()), id: \.offset) { _, group in
                if labels, let t = group.title, !t.isEmpty {
                    Text(t).ui(Token.meta, .regular, look).foregroundStyle(look.palette.mute).padding(.horizontal, Token.s2)
                }
                ForEach(Array(group.links.enumerated()), id: \.offset) { _, item in
                    row(Entry(item), labels: labels)
                    if labels, let kids = item.children, item.open == true || kids.contains(where: { $0.current == true }) {
                        ForEach(Array(kids.enumerated()), id: \.offset) { _, kid in
                            row(Entry(kid), labels: true, icon: false).padding(.leading, Scale.icon)
                        }
                    }
                }
            }
            ForEach(Array((block.footer ?? []).enumerated()), id: \.offset) { _, link in row(Entry(link), labels: labels) }
        }
        .padding(.vertical, Token.s2)
    }

    private func row(_ e: Entry, labels: Bool, icon shows: Bool = true) -> some View {
        let line = HStack(spacing: Token.s2) {
            if shows { icon(e) }
            if labels {
                Text(e.label).ui(Token.fs, e.current ? .semibold : .regular, look).lineLimit(1)
                Spacer(minLength: 0)
                if let badge = e.badge {
                    Text(badge.count > 99 ? "99+" : String(badge.count)).ui(Token.meta, .regular, look)
                        .foregroundStyle(badge.tone == .bad ? look.palette.red : look.palette.mute)
                }
            }
        }
        .foregroundStyle(e.current ? look.palette.foreground : look.palette.lead)
        .padding(.horizontal, Token.s2).frame(minHeight: 44)
        .background(e.current ? look.palette.background : .clear)
        return Button {
            if let href = e.href, linkable(href), let url = URL(string: href) {
                Follows.follow(url, open: open, openURL: openURL)
            }
        } label: {
            line.contentShape(.rect)
        }
        .buttonStyle(.plain).help(e.label).accessibilityLabel(e.said)
        .accessibilityAddTraits(e.current ? [.isLink, .isSelected] : .isLink)
    }

    @ViewBuilder private func icon(_ e: Entry) -> some View {
        Group {
            if let image = e.image, !image.isEmpty {
                Picture(src: image, alt: nil, fit: true)
            } else {
                Text(e.icon.flatMap { $0.isEmpty ? nil : $0 } ?? e.label.prefix(1).uppercased()).ui(Token.s4, .regular, look)
            }
        }
        .frame(width: Scale.icon, height: Scale.icon).accessibilityHidden(true)
    }
}
