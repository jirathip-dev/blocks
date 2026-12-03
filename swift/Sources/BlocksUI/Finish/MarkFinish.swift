import Blocks
import SwiftUI

extension Look {
    internal func mark<T>(_ symbol: T, text: T) -> T { style.marks == .text ? text : symbol }
}

internal struct Mark<Symbol: View>: View {
    @Environment(\.look) private var look
    internal let text: String
    internal var size: CGFloat = 13
    internal var weight: Font.Weight = .bold
    @ViewBuilder internal let symbol: Symbol

    internal var body: some View {
        Group { if look.style.marks == .text { Text(text).ui(size, weight, look) } else { symbol } }.wears(.mark)
    }
}
