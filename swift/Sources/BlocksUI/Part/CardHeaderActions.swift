import Blocks
import SwiftUI

internal struct CardHeaderActions<Lead: View>: View {
    internal let hasLead: Bool
    internal let avatars: [String]
    internal let buttons: [Block]
    @ViewBuilder internal let lead: () -> Lead

    internal var body: some View {
        ViewThatFits(in: .horizontal) {
            HStack(spacing: Scale.gap) {
                lead().fixedSize(horizontal: true, vertical: false)
                Spacer(minLength: Scale.pad)
                if !avatars.isEmpty { AvatarRow(avatars: avatars) }
                HStack(spacing: Token.s2) { nodes }.fixedSize()
            }
            .frame(minWidth: Scale.wide, idealWidth: Scale.wide, maxWidth: .infinity)
            VStack(alignment: .leading, spacing: Token.s2) {
                if hasLead || !avatars.isEmpty {
                    HStack(spacing: Scale.gap) {
                        lead()
                        if !avatars.isEmpty { Spacer(minLength: Scale.pad); AvatarRow(avatars: avatars) }
                    }
                }
                PillRow(gap: Token.s2) { nodes }
            }
        }
    }

    private var nodes: some View {
        ForEach(ChildKey.keyed(buttons, \.id), id: \.key) {
            BlockNode(block: $0.item).environment(\.headerButton, true)
        }
    }
}
