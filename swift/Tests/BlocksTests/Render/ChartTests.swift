import Blocks
@testable import BlocksUI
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

    func testAChartReadsOutTheHoveredColumnAndATapOnTheSelectionClearsIt() throws {
        let raw = #"{"title":"t","chart":"bar","x":["a","b","c"],"selected":"b","series":[{"name":"s","values":[1,2,3]}]}"#
        var named = try JSONDecoder().decode(Named.self, from: Data(raw.utf8))
        XCTAssertEqual(ChartModel(chart: named).readout, 1, "the selection")
        XCTAssertEqual(ChartModel(chart: named, over: 2).readout, 2, "the hovered column wins")
        XCTAssertNil(ChartModel(chart: named).toggled("b"), "a tap on the selection clears it")
        XCTAssertEqual(ChartModel(chart: named).toggled("a"), "a")
        named.selected = nil
        XCTAssertEqual(ChartModel(chart: named).readout, 2, "else the last")
    }

    func testADonutFindsTheSliceUnderThePointerOnItsRingOnly() {
        let starts = [0, 0.5, 0.7]
        XCTAssertEqual(ChartModel.slice(CGPoint(x: 140, y: 75), in: 150, starts: starts), 0, "right is a quarter turn")
        XCTAssertEqual(ChartModel.slice(CGPoint(x: 75, y: 145), in: 150, starts: starts), 1, "the bottom is half")
        XCTAssertEqual(ChartModel.slice(CGPoint(x: 10, y: 75), in: 150, starts: starts), 2, "left is three quarters")
        XCTAssertNil(ChartModel.slice(CGPoint(x: 75, y: 75), in: 150, starts: starts), "the hole is no slice")
    }
}
