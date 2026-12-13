import Blocks
import BlocksUI
import Foundation
import SwiftUI
import XCTest

extension RenderTests {
    func testTabularFiguresSetEveryDigitOfAStatTileOneWidthAndTheDefaultLeavesThemProportional() throws {
        var tabular = Style.bundled
        tabular.figures = .tabular
        var proportional = Style.bundled
        proportional.figures = .default
        let ink = try near(Look(still: true).palette.foreground)
        func reach(_ value: String, _ style: Style) throws -> Double {
            let json = #"{"type": "stat", "id": "due", "label": "due", "value": "\#(value)"}"#
            let view = BlocksView(try block(json), source: .core).environment(\.look, Look(style: style, still: true))
            var (lo, hi) = (0.0, 1.0)
            for _ in 0..<12 {
                let mid = (lo + hi) / 2
                if try pixels(view, columns: mid...1, ink) > 0 { lo = mid } else { hi = mid }
            }
            return lo * 390
        }
        XCTAssertEqual(try reach("1110", tabular), try reach("0000", tabular), accuracy: 0.5)
        XCTAssertEqual(try reach("1110", .bundled), try reach("0000", .bundled), accuracy: 0.5)
        XCTAssertLessThan(try reach("1110", proportional) + 2, try reach("0000", proportional))
    }
}
