import BlocksUI
import SwiftUI

extension Snapshot {
    /// Draws with the host's opt-in `conversation`, as `.environment(\.blocksConversation, _)` does in an app.
    public func conversation(_ conversation: Conversation) -> Self {
        wrapped { AnyView($0.environment(\.blocksConversation, conversation)) }
    }
}
