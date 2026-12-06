import Blocks
import SwiftUI

internal struct RelativeText: View {
    internal let template: String
    internal let until: Date?

    internal var body: some View {
        Clocked { now in
            Text(Relative.filled(template, until: until, at: now))
        }
    }
}
