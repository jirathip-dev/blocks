import Blocks
import SwiftUI

internal struct NavBlock: View {
    @Environment(\.look) private var look
    internal let block: Nav

    internal var body: some View {
        if block.variant == .trail { TrailBlock(block: block) } else if block.variant == .bar { bar } else { SidebarBlock(block: block) }
    }

    private var bar: some View {
        HStack(spacing: Token.s4) {
            if let brand = block.brand { link(brand.label, href: brand.href).ui(Token.s4, .bold, look) }
            Spacer(minLength: Token.s2)
            ViewThatFits(in: .horizontal) {
                links
                ScrollView(.horizontal) { links }.scrollIndicators(.hidden)
            }
        }
        .foregroundStyle(look.palette.foreground).padding(.horizontal, Token.s4).frame(minHeight: 44)
    }

    private var items: [NavItem] {
        block.groups.flatMap(\.links)
            + (block.footer ?? []).map {
                NavItem(badge: $0.badge, current: $0.current, href: $0.href, icon: $0.icon, image: $0.image, label: $0.label)
            }
    }

    private var links: some View {
        HStack(spacing: Token.s4) {
            ForEach(Array(items.enumerated()), id: \.offset) { _, item in
                let current = item.current == true
                HStack(spacing: Scale.pad) {
                    if let symbol = item.icon.flatMap({ blocksIconSymbols[$0] }) {
                        Image(systemName: symbol).font(.system(size: Token.s4, weight: .light)).accessibilityHidden(true)
                    } else if let icon = item.icon, !icon.isEmpty { Text(icon).accessibilityHidden(true) }
                    link(item.label, href: item.href).underline(current)
                    if let badge = item.badge {
                        Text(badge.count > 99 ? "99+" : String(badge.count)).ui(Token.meta, .regular, look)
                            .foregroundStyle(look.palette.tone(badge.tone?.rawValue) ?? look.palette.mute)
                    }
                }
                .ui(Token.fs, .regular, look)
                .foregroundStyle(current ? look.palette.foreground : look.palette.mute)
            }
        }
    }

    private func link(_ label: String, href: String?) -> some View {
        Text(label).modifier(Linked(href: href))
    }
}

private struct Linked: ViewModifier {
    @Environment(\.open) private var open
    @Environment(\.openURL) private var openURL
    fileprivate let href: String?

    fileprivate func body(content: Content) -> some View {
        if let href, linkable(href), let url = URL(string: href) {
            Button {
                Follows.follow(url, open: open, openURL: openURL)
            } label: {
                content
            }
            .buttonStyle(.plain)
        } else {
            content
        }
    }
}
