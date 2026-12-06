import Blocks
import SwiftUI

extension Look {
    internal func label(_ role: LabelRole, _ text: String) -> String { style.labels[role.rawValue]?.apply(text) ?? text }
}

internal struct LookText: View {
    @Environment(\.look) private var look
    internal let role: LabelRole
    internal let text: String
    internal let size: CGFloat
    internal let weight: Font.Weight

    internal init(_ role: LabelRole, _ text: String, _ size: CGFloat, _ weight: Font.Weight = .regular) {
        (self.role, self.text, self.size, self.weight) = (role, text, size, weight)
    }

    internal var body: some View {
        let shown = look.label(role, text)
        Text(shown).finished(.lettered(Finish(rawValue: "\(role.rawValue)-label"), shown, size, weight)) { $0 }
            .ui(size, weight, look)
    }
}
