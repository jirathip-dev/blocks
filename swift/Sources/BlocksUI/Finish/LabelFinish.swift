import Blocks
import SwiftUI

extension Look {
    internal func label(_ role: LabelRole, _ text: String) -> String { style.labels[role.rawValue]?.apply(text) ?? text }
}

internal struct LookText: View {
    @Environment(\.look) private var look
    internal let role: LabelRole
    internal let text: String

    internal init(_ role: LabelRole, _ text: String) {
        self.role = role
        self.text = text
    }

    internal var body: some View {
        let finish = Finish(rawValue: "\(role.rawValue)-label")
        Text(look.label(role, text)).wears(finish)
    }
}
