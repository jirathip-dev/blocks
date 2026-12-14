import Blocks
import SwiftUI

internal struct ToolbarBlock: View {
    @Environment(\.look) private var look
    #if os(iOS)
        @Environment(\.horizontalSizeClass) private var size
    #endif
    internal let block: Blocks.Toolbar

    private var compact: Bool {
        #if os(iOS)
            size == .compact
        #else
            false
        #endif
    }

    private func shown(_ items: [Blocks.ToolbarItem]?, fold: Bool) -> [Blocks.ToolbarItem] {
        (items ?? []).filter { !fold || $0.priority != .low }
    }

    private func folded(_ fold: Bool) -> [Act] {
        guard fold else { return [] }
        let low = (block.start ?? []) + (block.center ?? []) + (block.end ?? [])
        return low.filter { $0.priority == .low }.flatMap { $0.group ?? [$0] }.flatMap(\.acts)
    }

    internal var body: some View {
        if block.style == .status {
            status
        } else {
            ViewThatFits(in: .horizontal) {
                bar(fold: compact)
                bar(fold: true)
                ScrollView(.horizontal, showsIndicators: false) { bar(fold: true) }
            }
        }
    }

    private func bar(fold: Bool) -> some View {
        HStack(spacing: Scale.gap) {
            HStack(spacing: Scale.gap) { items(shown(block.start, fold: fold)) }.frame(maxWidth: .infinity, alignment: .leading)
            HStack(spacing: Scale.gap) { items(shown(block.center, fold: fold)) }
            HStack(spacing: Scale.gap) {
                items(shown(block.end, fold: fold))
                MenuButton(name: "overflow", said: "More: \(block.label)", acts: (block.overflow ?? []) + folded(fold)) {
                    More(title: nil)
                }
            }
            .frame(maxWidth: .infinity, alignment: .trailing)
        }
        .padding(.vertical, Scale.pad)
    }

    private func items(_ items: [Blocks.ToolbarItem]) -> some View {
        ForEach(Array(items.enumerated()), id: \.offset) { _, item in ToolbarButton(item: item) }
    }

    private var status: some View {
        let items = [block.start, block.center, block.end].flatMap { shown($0, fold: compact) }
        return HStack(spacing: Scale.gap) {
            ForEach(Array(items.enumerated()), id: \.offset) { at, item in
                if at > 0 { Text("·").accessibilityHidden(true) }
                ToolbarStatus(item: item)
            }
        }
        .ui(Scale.meta, .regular, look).foregroundStyle(look.palette.mute).lineLimit(1)
        .frame(maxWidth: .infinity, alignment: .leading)
    }
}

private struct ToolbarButton: View {
    @Environment(\.look) private var look
    let item: Blocks.ToolbarItem

    var body: some View {
        let primary = item.style == .primary
        let tint = item.style == .destructive ? look.palette.red : nil
        let menu = item.menu ?? []
        let source = Source(
            tap: item.tap, confirm: Confirmation(item.confirm, label: item.label, destructive: item.style == .destructive))
        if let group = item.group, !group.isEmpty {
            JoinedGroup(label: item.label) {
                ForEach(Array(group.enumerated()), id: \.offset) { at, sub in
                    if at > 0 { SplitDivider() }
                    ToolbarButton(item: sub)
                }
            }
        } else if !menu.isEmpty && item.tap == nil {
            MenuButton(name: item.id ?? item.label, said: item.label, acts: menu) { label(primary, tint, chevron: true) }
        } else if !menu.isEmpty {
            JoinedGroup(label: item.label) {
                ActButton(source: source) { label(primary, tint, chevron: false) }
                SplitDivider(primary: primary)
                MenuButton(name: item.id ?? item.label, said: More.said(item.label), acts: menu) {
                    SplitChevron(primary: primary, tint: tint)
                }
            }
        } else {
            ActButton(source: source) { label(primary, tint, chevron: false) }
        }
    }

    private func label(_ primary: Bool, _ tint: Color?, chevron: Bool) -> some View {
        CardButton(
            title: item.label, primary: primary, tint: tint, compact: true, icon: item.icon, pressed: item.pressed,
            chevron: chevron, count: item.value
        )
        .frame(minWidth: 44, minHeight: 44).contentShape(.rect)
    }
}

private struct ToolbarStatus: View {
    @Environment(\.look) private var look
    @Environment(\.behaved) private var behaved
    let item: Blocks.ToolbarItem

    var body: some View {
        if let tap = item.tap {
            ActButton(source: Source(tap: tap, confirm: Confirmation(item.confirm, label: item.label))) { line }
                .buttonStyle(.plain)
                #if os(iOS)
                    .frame(minHeight: 44).contentShape(.rect)
                #endif
        } else {
            line
        }
    }

    private var line: some View {
        HStack(spacing: Scale.pad) {
            if let tone = look.palette.tone(item.tone?.rawValue) {
                Circle().fill(tone).frame(width: Token.s2, height: Token.s2).accessibilityHidden(true)
            }
            Text(item.label)
            if let value = item.value {
                RelativeValue { value.text(at: $0, behaved.view.values) }.monospacedDigit()
            }
        }
        .accessibilityElement(children: .combine)
    }
}

extension Blocks.ToolbarItem {
    fileprivate var acts: [Act] {
        if let menu, tap == nil { return menu }
        let tone = style == .destructive ? Tone.bad : self.tone
        return [Act(confirm: confirm, icon: icon, label: label, pressed: pressed, style: style, tap: tap, tone: tone)]
    }
}
