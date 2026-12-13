import Blocks
import SwiftUI

#if os(iOS)
    import UIKit
#endif

/// What a haptic plays: an impact's weight or a notification's kind.
public enum Feedback: Equatable, Sendable {
    case impact(heavy: Bool)
    case notification(success: Bool)
}

/// Plays a haptic where the device has one (iOS); elsewhere, and for a word it does not know, nothing, and never a change of layout.
@MainActor
public enum Haptics {
    /// The feedback a haptic word plays; nil for a word this version does not know.
    public static func feedback(_ haptic: Haptic) -> Feedback? {
        switch haptic {
        case .light: .impact(heavy: false)
        case .heavy: .impact(heavy: true)
        case .success: .notification(success: true)
        case .warning: .notification(success: false)
        default: nil
        }
    }

    /// Plays `haptic`: an act's on its tap, an answer's or a toast's as it lands.
    public static func play(_ haptic: Haptic?) {
        guard let haptic, let feedback = feedback(haptic) else { return }
        #if os(iOS)
            switch feedback {
            case .impact(let heavy): UIImpactFeedbackGenerator(style: heavy ? .heavy : .light).impactOccurred()
            case .notification(let success): UINotificationFeedbackGenerator().notificationOccurred(success ? .success : .warning)
            }
        #endif
    }
}
