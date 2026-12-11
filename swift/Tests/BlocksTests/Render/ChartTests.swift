import Blocks
import BlocksUI
import Foundation
import AppKit
import SwiftUI
import XCTest

extension RenderTests {
    func testAChartDrawsItsBarsInInkAndItsWarnLineInAmberAndAnEmptyOneNeither() throws {
        let palette = Look(still: true).palette
        let (ink, amber) = (try near(palette.lead), try near(palette.amber))
        let chart = BlocksView(try fixture("chart"), source: .core)
        XCTAssertGreaterThan(try pixels(chart, ink), 2000, "six revenue bars")
        XCTAssertGreaterThan(try pixels(chart, amber), 150, "the target line")
        let empty = try block(
            #"{"type": "chart", "title": "Revenue", "chart": "combo", "x": [], "series": [], "empty": "None yet"}"#)
        XCTAssertLessThan(try pixels(BlocksView(empty, source: .core), ink), 300, "no bars, text only")
        XCTAssertEqual(try pixels(BlocksView(empty, source: .core), amber), 0)
        let donut = try block(
            #"{"type": "chart", "title": "Spend", "chart": "donut", "x": ["a", "b"], "series": [{"name": "s", "values": [3, 1]}]}"#)
        XCTAssertGreaterThan(try pixels(BlocksView(donut, source: .core), ink), 2000, "the biggest slice in ink")
    }

    func testAComboChartWithNegativeLineExtendsItsAxisBelowZero() throws {
        let raw =
            #"{"type":"chart","id":"cash","title":"Monthly cash flow","chart":"combo","x":["2026-01","2026-02","2026-03","2026-04","2026-05","2026-06"],"format":"money","currency":"THB","selected":"2026-04","series":[{"name":"Revenue","values":[820000,740000,620000,680000,880000,940000]},{"name":"Balance","as":"line","tone":"bad","values":[250000,80000,-180000,-320000,-140000,120000]}]}"#
        let named = try JSONDecoder().decode(Named.self, from: Data(raw.utf8))
        let scale = named.axis
        XCTAssertLessThanOrEqual(scale.lo, -320_000)
        XCTAssertLessThan(scale.lo, 0)
        XCTAssertGreaterThanOrEqual(scale.hi, 940_000)
        let palette = Look(still: true).palette
        let red = try near(palette.red)
        XCTAssertGreaterThan(try pixels(BlocksView(try block(raw), source: .core), red), 100, "negative balance line")
    }
}
