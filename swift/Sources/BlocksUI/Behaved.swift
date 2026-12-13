import Blocks
import SwiftUI

/// The local state a screen is drawn in and what it makes of the screen; `set` is the keys a tap set, which every form's field of that name shows until its form edits it.
internal struct Behaved {
    internal var view = Behaviour()
    internal var state: BlockState = [:]
    internal var edited: Set<String> = []
    internal var set: Set<String> = []
    internal var seek: [String: Seek] = [:]
}

private struct SetStateKey: EnvironmentKey {
    fileprivate static var defaultValue: @MainActor (BlockState) -> Void { { _ in } }
}

extension EnvironmentValues {
    /// Sets screen state from a tap: every form's field of that name shows it until the form edits it.
    internal var setState: @MainActor (BlockState) -> Void {
        get { self[SetStateKey.self] }
        set { self[SetStateKey.self] = newValue }
    }
}
