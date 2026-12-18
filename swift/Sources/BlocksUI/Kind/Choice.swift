import Blocks
import SwiftUI

internal struct ChoiceBlock: View {
    @Environment(\.look) private var look
    @State private var other = ""
    internal let block: Choice

    private var options: [ChoiceOption] {
        let recommended = block.recommended
        return block.options.filter { $0.value == recommended } + block.options.filter { $0.value != recommended }
    }

    internal var body: some View {
        SettledBlock(settled: block.settled) { full }
    }

    private var tiled: Bool { block.layout != .chips && block.options.contains { $0.src != nil } }

    private var carded: Bool {
        block.layout != .chips && !tiled && (block.layout == .cards || block.options.contains { $0.icon != nil || $0.subtitle != nil || $0.badge != nil })
    }

    @ViewBuilder private var full: some View {
        if block.style == .followUp {
            FollowUpBlock(block: block)
        } else if block.name != nil, !tiled, !carded {
            ChipsBlock(block: block)
        } else {
            answers
        }
    }

    @ViewBuilder private var answers: some View {
        let palette = look.palette
        VStack(alignment: .leading, spacing: 8) {
            if let question = block.question { Text(question).ui(15, .semibold, look) }
            if carded {
                ViewThatFits(in: .horizontal) {
                    cards(min(3, max(block.options.count, 1)))
                    cards(2)
                    cards(1)
                }
            } else if tiled {
                LazyVGrid(columns: [GridItem(.adaptive(minimum: 88))]) {
                    ForEach(Array(options.enumerated()), id: \.offset) { _, option in
                        pick(option) {
                            VStack {
                                Color.clear.aspectRatio(1, contentMode: .fit)
                                    .overlay { Picture(src: option.src ?? "", alt: nil) }
                                    .clipShape(.rect(cornerRadius: look.radius(12)))
                                    .accessibilityHidden(true)
                                CardButton(title: title(option), primary: marked(option))
                            }
                        }
                    }
                }
            } else {
                ForEach(Array(options.enumerated()), id: \.offset) { index, option in
                    pick(option) {
                        CardButton(
                            title: title(option),
                            primary: marked(option),
                            tint: index == options.count - 1 && options.count > 1 ? palette.red : nil
                        )
                    }
                }
            }
            if let box = block.other {
                SwiftUI.TextField(box.placeholder ?? "", text: $other).ui(14, .regular, look)
                    .padding(.horizontal, 12).frame(height: 38)
                    .background(palette.background.opacity(0.5), in: .rect(cornerRadius: look.radius(10)))
            }
            if let fallback = block.default {
                RelativeText(template: fallback.label ?? "", until: fallback.until.date)
                    .ui(12, .regular, look).foregroundStyle(palette.amber)
            }
        }
    }

    private func pick<L: View>(_ option: ChoiceOption, @ViewBuilder label: () -> L) -> some View {
        let confirm = Confirmation(option.confirm, label: option.label)
        let own = option.tap == nil
        let source = own ? Source(values: option.values, confirm: confirm) : Source(tap: option.tap, confirm: nil)
        return ActButton(action: own ? block.action : nil, source: source, values: own ? values(option) : [:], label: label)
            .accessibilityAddTraits(block.picks.contains(option.value) ? .isSelected : [])
    }

    private func cards(_ columns: Int) -> some View {
        let column = GridItem(.flexible(minimum: Scale.side), spacing: Token.s2)
        return LazyVGrid(columns: Array(repeating: column, count: columns), spacing: Token.s2) {
            ForEach(block.options, id: \.value) { option in
                pick(option) { card(option) }.buttonStyle(.plain)
            }
        }
    }

    private func card(_ option: ChoiceOption) -> some View {
        let palette = look.palette
        let on = block.picks.contains(option.value)
        let tint = option.tone.map { _ in ChartModel.colour(option.tone, 0, palette) }
        let shape = RoundedRectangle(cornerRadius: look.radius(Token.s3))
        return VStack(alignment: .leading, spacing: Scale.pad) {
            HStack(spacing: Token.s2) {
                OptionIcon(icon: option.icon, tint: tint)
                Text(option.label).ui(Token.fs, .semibold, look).frame(maxWidth: .infinity, alignment: .leading)
                if option.value == block.recommended { Pill(badge: Blocks.Label(text: .string("Recommended"))) }
                if let badge = option.badge { Pill(badge: badge) }
            }
            if let subtitle = option.subtitle {
                Text(subtitle).ui(Token.meta, .regular, look).foregroundStyle(palette.mute).lineLimit(2)
            }
        }
        .padding(Token.s3)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(on ? palette.link.opacity(Token.wash) : palette.card, in: shape)
        .overlay { shape.stroke(on ? palette.link : tint ?? palette.edge, lineWidth: on ? Token.ring : 1) }
        .contentShape(shape)
    }

    private func marked(_ option: ChoiceOption) -> Bool {
        option.value == (block.picks.first ?? block.recommended)
    }

    private func title(_ option: ChoiceOption) -> String {
        let recommended = option.value == block.recommended && look.mark(true, text: false)
        return recommended ? "\(option.label) · recommended" : option.label
    }

    private func values(_ option: ChoiceOption) -> [String: JSONValue] {
        if block.multi == true {
            let picks = block.picks
            let next = picks.contains(option.value) ? picks.filter { $0 != option.value } : picks + [option.value]
            return [block.name ?? "choice": .array(next.map(JSONValue.string))]
        }
        let tied = block.other?.for
        let text = tied == nil || tied == option.value ? other : ""
        return [block.name ?? "choice": .string(option.value), "other": .string(text)]
    }
}
