import Blocks
import SwiftUI

internal struct CardSides<Back: View>: View {
    @Environment(\.look) private var look
    @Environment(\.locale) private var locale
    @Environment(\.thai) private var screenThai
    @Environment(\.accessibilityReduceMotion) private var reduce
    @State private var turned = false
    internal let front: Block
    @ViewBuilder internal let back: () -> Back

    internal var body: some View {
        let flat = reduce || look.still
        BlockStack(blocks: [front])
            .overlay(alignment: .bottomTrailing) { turn("turnEdit", to: true).padding(Scale.gap) }
            .opacity(turned ? 0 : 1).accessibilityHidden(turned).allowsHitTesting(!turned)
            .rotation3DEffect(.degrees(flat || !turned ? 0 : -180), axis: (x: 0, y: 1, z: 0))
            .overlay {
                ScrollView {
                    VStack(alignment: .leading, spacing: Scale.card.gap) {
                        back()
                        HStack { Spacer(minLength: 0); turn("turnDone", to: false) }
                    }
                    .padding(Scale.card.inset)
                }
                .opacity(turned ? 1 : 0).environment(\.veiled, !turned).allowsHitTesting(turned)
                .rotation3DEffect(.degrees(flat || turned ? 0 : 180), axis: (x: 0, y: 1, z: 0))
            }
    }

    private func turn(_ word: String, to back: Bool) -> some View {
        let thai = screenThai || locale.language.languageCode == .thai
        let title = fieldWords[word].map { thai ? $0.th : $0.en } ?? word
        return Button {
            withAnimation(look.motion == 0 ? nil : eased(look.easing, (look.tiles ?? .default).enter * 2 * look.motion)) { turned = back }
        } label: {
            CardButton(title: title, primary: !back).fixedSize()
        }
        .buttonStyle(.plain).pointer()
    }
}
