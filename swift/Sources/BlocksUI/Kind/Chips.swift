import Blocks
import SwiftUI

internal struct ChipsBlock: View {
    @Environment(\.look) private var look
    @Environment(\.act) private var act
    @Environment(\.thai) private var thai
    @State private var picked: [String]?
    internal let block: Choice

    internal var body: some View {
        if let question = block.question {
            let label = Text(question).ui(Scale.title, .semibold, look)
            ViewThatFits(in: .horizontal) {
                HStack(spacing: Scale.gap) { label; row.fixedSize(horizontal: true, vertical: false) }
                VStack(alignment: .leading, spacing: Scale.gap) { label; row }
            }
        } else {
            row
        }
    }

    @ViewBuilder private var row: some View {
        let selected = picked ?? block.picks
        if block.across == true {
            ScrollView(.horizontal) {
                HStack(spacing: Scale.gap) { items(selected: selected) }
            }
            .scrollIndicators(.hidden)
            .modifier(ScrollEdgeFade(axis: .horizontal))
        } else {
            PillRow(gap: Scale.gap) { items(selected: selected) }
        }
    }

    @ViewBuilder private func items(selected: [String]) -> some View {
        ForEach(block.options, id: \.value) { option in
            if let muted = option.muted {
                mutedChip(option, tap: muted.tap)
            } else {
                pickable(option, selected: selected)
            }
        }
    }

    private func mutedChip(_ option: ChoiceOption, tap: Tap?) -> some View {
        Group {
            if let tap {
                ActButton(source: Source(tap: tap)) { chip(option, selected: false) }.buttonStyle(.plain).pointer()
            } else {
                chip(option, selected: false)
            }
        }
        .foregroundStyle(look.palette.mute)
        .background(look.palette.edge.opacity(0.35), in: look.pill)
        .accessibilityLabel(fieldWord("unavailable", ["label": option.label], thai: thai))
    }

    private func pickable(_ option: ChoiceOption, selected: [String]) -> some View {
        HStack(spacing: 0) {
            Button {
                pick(option.value, from: selected)
            } label: {
                chip(option, selected: selected.contains(option.value))
            }
            .buttonStyle(.plain).pointer()
            ForEach(Array((option.acts ?? []).enumerated()), id: \.offset) { _, item in
                ActButton(source: Source(item)) { glyph(item) }
                    .buttonStyle(.plain)
                    .accessibilityLabel(item.label)
            }
        }
        .background(fill(option, selected: selected.contains(option.value)), in: look.pill)
        .overlay {
            if option.tone != nil, !selected.contains(option.value) {
                look.pill.stroke(tint(option), lineWidth: 1)
            }
        }
    }

    private func tint(_ option: ChoiceOption) -> Color {
        ChartModel.colour(option.tone, 0, look.palette)
    }

    private func fill(_ option: ChoiceOption, selected: Bool) -> Color {
        selected ? tint(option) : look.palette.edge.opacity(0.35)
    }

    private func chip(_ option: ChoiceOption, selected: Bool) -> some View {
        let ink = option.muted != nil ? look.palette.mute : selected ? look.palette.background : look.palette.foreground
        return HStack(spacing: Scale.gap) {
            if let image = option.image {
                Picture(src: image, alt: nil).frame(width: Scale.glyph, height: Scale.glyph).clipped().accessibilityHidden(true)
            } else {
                OptionIcon(icon: option.icon, tint: ink)
            }
            Text(option.label).ui(13, .semibold, look)
        }.foregroundStyle(ink)
        .padding(.horizontal, 12).frame(height: 30)
    }

    private func glyph(_ item: Act) -> some View {
        let icon = item.icon.flatMap { $0.allSatisfy { $0.isLetter || $0.isNumber || $0 == "-" || $0 == "_" } ? nil : $0 }
        return Text(icon ?? item.label).ui(Token.fs, .regular, look).foregroundStyle(look.palette.mute)
            .frame(minWidth: 44, minHeight: 44).contentShape(Rectangle())
    }

    private func pick(_ value: String, from selected: [String]) {
        let multi = block.multi == true
        let next = multi ? (selected.contains(value) ? selected.filter { $0 != value } : selected + [value]) : [value]
        picked = next
        let chosen: JSONValue = multi ? .array(next.map(JSONValue.string)) : .string(value)
        let own = block.options.first { $0.value == value }?.values ?? [:]
        if let action = block.action {
            let values = (block.values ?? [:]).merging(own) { $1 }.merging([block.name ?? "choice": chosen]) { $1 }
            act(BlockAction(action: action, values: values))
        }
    }
}

extension Choice {
    internal var picks: [String] {
        switch self.selected {
        case .string(let one): [one]
        case .list(let all): all
        case nil: []
        }
    }
}

extension Notification.Name {
    internal static let blocksFill = Notification.Name("blocks-fill")
}

internal struct OptionIcon: View {
    @Environment(\.look) private var look
    internal let icon: String?
    internal let tint: Color?

    internal var body: some View {
        if let icon {
            Group {
                if let symbol = blocksIconSymbols[icon] { Image(systemName: symbol) } else { Text(icon) }
            }
            .foregroundStyle(tint ?? look.palette.mute)
            .accessibilityHidden(true)
        }
    }
}

internal struct FollowUpBlock: View {
    @Environment(\.look) private var look
    @Environment(\.act) private var act
    @Environment(\.screenId) private var screen
    internal let block: Choice

    internal var body: some View {
        if block.across == true {
            ScrollView(.horizontal) {
                HStack(spacing: Scale.gap) { pills }
            }
            .scrollIndicators(.hidden)
            .modifier(ScrollEdgeFade(axis: .horizontal))
        } else {
            PillRow(gap: Scale.gap) { pills }
        }
    }

    @ViewBuilder private var pills: some View {
        ForEach(block.options, id: \.value) { option in
            Button { go(option) } label: { pill(option) }
                .buttonStyle(.plain).pointer()
                .accessibilityLabel(option.label)
        }
    }

    private func pill(_ option: ChoiceOption) -> some View {
        let tint = option.tone.map { _ in ChartModel.colour(option.tone, 0, look.palette) }
        return HStack(spacing: Scale.pad) {
            OptionIcon(icon: option.icon, tint: tint)
            Text(option.label)
        }
        .ui(Token.meta, .medium, look)
        .foregroundStyle(look.palette.foreground)
        .padding(.horizontal, Token.s3).frame(minHeight: look.controlHeight)
        .background((tint ?? look.palette.card).opacity(tint == nil ? 1 : Token.wash), in: look.pill)
        .overlay { look.pill.stroke(tint ?? look.palette.edge, lineWidth: 1) }
    }

    private func go(_ option: ChoiceOption) {
        if block.mode == .fill {
            NotificationCenter.default.post(name: .blocksFill, object: screen, userInfo: ["text": option.value])
            return
        }
        guard let action = block.action else { return }
        let own = (block.values ?? [:]).merging(option.values ?? [:]) { $1 }
        act(BlockAction(action: action, values: own.merging([block.name ?? "choice": .string(option.value)]) { $1 }))
    }
}
