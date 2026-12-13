import Blocks
import SwiftUI

/// What an act sends: its action, tap and values, and the confirmation it asks first.
public struct Source {
    internal var action: String?
    internal var tap: Tap?
    internal var values: [String: JSONValue]?
    internal var confirm: Confirmation?
    internal var haptic: Haptic?
    internal var form: String?

    public init(action: String? = nil, tap: Tap? = nil, values: [String: JSONValue]? = nil) {
        (self.action, self.tap, self.values) = (action, tap, values)
    }

    internal init(
        action: String? = nil, tap: Tap? = nil, values: [String: JSONValue]? = nil,
        confirm: Confirmation?, form: String? = nil
    ) {
        (self.action, self.tap, self.values, self.confirm, self.form) = (action, tap, values, confirm, form)
    }

    internal func sent(_ action: String? = nil, values: [String: JSONValue] = [:]) -> BlockAction? {
        guard let name = action ?? self.action ?? tap?.action else { return nil }
        let own = tap?.values?.merging(self.values ?? [:]) { $1 } ?? self.values ?? [:]
        return BlockAction(action: name, values: own.merging(values) { $1 })
    }
}

extension Source {
    /// An act's source; a `bad` tone or a `confirm` asks first.
    public init(_ act: Act) {
        self.init(
            action: act.action, tap: act.tap, values: act.values,
            confirm: Confirmation(act.confirm, label: act.label, destructive: act.tone?.rawValue == "bad"),
            form: act.form)
        haptic = act.haptic
    }
}
