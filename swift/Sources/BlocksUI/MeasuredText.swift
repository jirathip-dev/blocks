import SwiftUI

/// A text drawn in a block: the box it drew in and the box it needs with no line limit, for the harness.
package struct DrawnText {
    package let box: Anchor<CGRect>
    package let full: Anchor<CGRect>
}

/// The blocks drawn under a view, and the texts drawn under it outside any of them.
package struct DrawnLayer {
    package var blocks: [DrawnBlock] = []
    package var texts: [DrawnText] = []
    fileprivate var full: Anchor<CGRect>?
}

package struct DrawnBlocks: PreferenceKey {
    package static var defaultValue: DrawnLayer { DrawnLayer() }

    package static func reduce(value: inout DrawnLayer, nextValue: () -> DrawnLayer) {
        let next = nextValue()
        value.blocks += next.blocks
        value.texts += next.texts
        value.full = value.full ?? next.full
    }
}

internal struct MeasuredText: ViewModifier {
    @Environment(\.reportsBlocks) private var reports
    internal let text: SwiftUI.Text

    @ViewBuilder
    internal func body(content: Content) -> some View {
        if reports {
            content.background(alignment: .topLeading) {
                text.lineLimit(nil).fixedSize(horizontal: false, vertical: true).hidden()
                    .anchorPreference(key: DrawnBlocks.self, value: .bounds) { DrawnLayer(full: $0) }
            }
            .transformAnchorPreference(key: DrawnBlocks.self, value: .bounds) { drawn, box in
                guard let full = drawn.full else { return }
                drawn.texts.append(DrawnText(box: box, full: full))
                drawn.full = nil
            }
        } else {
            content
        }
    }
}
