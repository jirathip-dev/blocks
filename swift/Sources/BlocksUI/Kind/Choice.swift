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

    @ViewBuilder private var full: some View {
        if block.name != nil, !block.options.contains(where: { $0.src != nil }) {
            ChipsBlock(block: block)
        } else {
            answers
        }
    }

    @ViewBuilder private var answers: some View {
        let palette = look.palette
        VStack(alignment: .leading, spacing: 8) {
            if let question = block.question { Text(question).ui(15, .semibold, look) }
            if block.options.contains(where: { $0.src != nil }) {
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
            .accessibilityAddTraits(option.value == block.picks.first ? .isSelected : [])
    }

    private func marked(_ option: ChoiceOption) -> Bool {
        option.value == (block.picks.first ?? block.recommended)
    }

    private func title(_ option: ChoiceOption) -> String {
        let recommended = option.value == block.recommended && look.mark(true, text: false)
        return recommended ? "\(option.label) · recommended" : option.label
    }

    private func values(_ option: ChoiceOption) -> [String: JSONValue] {
        let tied = block.other?.for
        let text = tied == nil || tied == option.value ? other : ""
        return [block.name ?? "choice": .string(option.value), "other": .string(text)]
    }
}
