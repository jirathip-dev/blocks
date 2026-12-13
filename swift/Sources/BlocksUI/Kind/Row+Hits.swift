import Blocks
import SwiftUI

extension SwiftUI.Text {
    /// A subtitle as one text, its hits in semibold and `ink`, so a screen reader reads the plain sentence.
    internal init(_ runs: [HitRun], ink: Color) {
        self = runs.reduce(SwiftUI.Text("")) { all, run in
            let part = run.hit ? SwiftUI.Text(run.text).fontWeight(.semibold).foregroundStyle(ink) : SwiftUI.Text(run.text)
            return SwiftUI.Text("\(all)\(part)")
        }
    }
}
