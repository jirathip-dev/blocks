import Blocks
import SwiftUI

/// The finishes the parts under a view wear, by the kind of the block that holds them, for the harness.
package struct WornFinishes: PreferenceKey {
    package static var defaultValue: [String: Set<String>] { [:] }

    package static func reduce(value: inout [String: Set<String>], nextValue: () -> [String: Set<String>]) {
        value.merge(nextValue()) { $0.union($1) }
    }
}

extension View {
    internal func wears(_ finish: Finish?) -> some View { modifier(Wears(finish: finish)) }
}

internal struct Wears: ViewModifier {
    @Environment(\.reportsBlocks) private var reports
    internal let finish: Finish?

    @ViewBuilder
    internal func body(content: Content) -> some View {
        if reports, let finish {
            content.transformPreference(WornFinishes.self) { $0["", default: []].insert(finish.rawValue) }
        } else {
            content
        }
    }
}
