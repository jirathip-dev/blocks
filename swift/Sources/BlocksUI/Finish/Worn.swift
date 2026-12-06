import Blocks
import SwiftUI

/// The finishes the parts under a view wear, by the kind of the block that holds them, for the harness.
package struct WornFinishes: PreferenceKey {
    package static var defaultValue: [String: Set<String>] { [:] }

    package static func reduce(value: inout [String: Set<String>], nextValue: () -> [String: Set<String>]) {
        value.merge(nextValue()) { $0.union($1) }
    }
}
