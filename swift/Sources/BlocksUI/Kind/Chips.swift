import Blocks
import SwiftUI

internal struct ChipsBlock: View {
    @Environment(\.look) private var look
    @Environment(\.act) private var act
    @State private var picked: [String]?
    internal let block: Choice

    internal var body: some View {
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
    }

    private func tint(_ option: ChoiceOption) -> Color {
        ChartModel.colour(option.tone, 0, look.palette)
    }

    private func fill(_ option: ChoiceOption, selected: Bool) -> Color {
        selected ? tint(option) : look.palette.edge.opacity(0.35)
    }

    private func chip(_ option: ChoiceOption, selected: Bool) -> some View {
        Text(option.label).ui(13, .semibold, look).foregroundStyle(
            selected ? look.palette.background : look.palette.foreground
        )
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
