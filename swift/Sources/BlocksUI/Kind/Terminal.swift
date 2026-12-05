import Blocks
import SwiftUI

internal struct TerminalBlock: View {
    internal let block: Terminal

    internal var body: some View {
        FallbackRow(fallback: block.fallback)
    }
}
