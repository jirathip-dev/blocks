import SwiftUI

#if os(iOS)
    import UIKit
#elseif os(macOS)
    import AppKit
#endif

/// The system pasteboard a copy writes to; a watch has none.
internal enum Clipboard {
    #if os(watchOS)
        static let can = false
    #else
        static let can = true
    #endif

    static func copy(_ text: String) {
        #if os(iOS)
            UIPasteboard.general.string = text
        #elseif os(macOS)
            NSPasteboard.general.clearContents()
            NSPasteboard.general.setString(text, forType: .string)
        #endif
    }
}
