import Blocks
import SwiftUI

extension Nav {
    internal var crumbs: [NavCrumb] { self.items ?? [] }

    internal var most: Int { max(Int(self.max_visible ?? 4), 2) }

    /// The levels drawn (nil is the folded `…`) and the middle levels folded into it, as the crate's `trail`.
    internal var folds: (shown: [Int?], folded: [Int]) {
        let n = crumbs.count
        guard n > most else { return (Array(0..<n), []) }
        let tail = most > 2 ? 2 : 1
        return ([0, nil] + (n - tail..<n).map(Optional.some), Array(1..<n - tail))
    }

    /// The nearest level before the last with a tap: where the compact back button goes.
    internal var back: NavCrumb? { crumbs.dropLast().last { $0.tap != nil } }
}

internal struct TrailBlock: View {
    @Environment(\.look) private var look
    private let fire = Fire()
    internal let block: Nav

    internal var body: some View {
        ViewThatFits(in: .horizontal) {
            wide.frame(minWidth: Scale.wide, alignment: .leading)
            narrow
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .accessibilityElement(children: .contain)
        .accessibilityLabel(block.label)
    }

    private var wide: some View {
        let trail = block.folds
        return HStack(spacing: Scale.gap) {
            ForEach(Array(trail.shown.enumerated()), id: \.offset) { at, level in
                if at > 0 {
                    Text("›").ui(Scale.cell, .regular, look).foregroundStyle(look.palette.mute).accessibilityHidden(true)
                }
                if let level {
                    crumb(level)
                } else {
                    more(trail.folded)
                }
            }
        }
        .frame(minHeight: 44)
    }

    private var narrow: some View {
        let items = block.crumbs
        return HStack(spacing: Scale.gap) {
            if let back = block.back, let tap = back.tap {
                ActButton(source: Source(tap: tap)) {
                    Text("‹ \(back.label)").ui(Scale.cell, .regular, look).foregroundStyle(look.palette.link).lineLimit(1)
                        .frame(minWidth: 44, minHeight: 44).contentShape(.rect)
                }
                .buttonStyle(.plain).pointer().accessibilityLabel("Back to \(back.label)")
            }
            if items.count >= 3 { more(Array(items.indices.dropLast())) }
            if let last = items.last { current(last) }
        }
        .frame(minHeight: 44)
    }

    @ViewBuilder private func crumb(_ at: Int) -> some View {
        let item = block.crumbs[at]
        if at == block.crumbs.count - 1 {
            current(item)
        } else if let tap = item.tap {
            ActButton(source: Source(tap: tap)) {
                named(item).foregroundStyle(look.palette.link).frame(minHeight: 44).contentShape(.rect)
            }
            .buttonStyle(.plain).pointer().accessibilityLabel(item.label)
        } else {
            named(item).foregroundStyle(look.palette.mute)
        }
    }

    private func current(_ item: NavCrumb) -> some View {
        named(item, .semibold).foregroundStyle(look.palette.foreground)
            .accessibilityElement(children: .ignore).accessibilityLabel(item.label)
            .accessibilityValue("Current page").accessibilityAddTraits(.isSelected)
    }

    private func named(_ item: NavCrumb, _ weight: Font.Weight = .regular) -> some View {
        HStack(spacing: Scale.pad) {
            if let symbol = item.icon.flatMap({ blocksIconSymbols[$0] }) {
                Image(systemName: symbol).font(.system(size: Scale.cell)).accessibilityHidden(true)
            }
            Text(item.label).ui(Scale.cell, weight, look).lineLimit(1).truncationMode(.tail)
        }
    }

    private func more(_ folded: [Int]) -> some View {
        let choices = folded.map { at in
            let item = block.crumbs[at]
            return MenuChoice(item.label, off: item.tap == nil) { if let tap = item.tap { fire(Source(tap: tap)) } }
        }
        return MenuButton(name: "more", said: "\(folded.count) more levels", choices: choices) {
            Text("…").ui(Scale.cell, .semibold, look).foregroundStyle(look.palette.link)
                .frame(minWidth: 44, minHeight: 44).contentShape(.rect)
        }
    }
}
