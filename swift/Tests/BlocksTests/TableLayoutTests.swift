import Blocks
import BlocksSnapshot
@testable import BlocksUI
import Foundation
import Vision
import XCTest

@MainActor
final class TableLayoutTests: XCTestCase {
    private let root = URL(fileURLWithPath: #filePath).deletingLastPathComponent().appendingPathComponent("../../..")
    private let key = "table:budget"

    private func budget() throws -> Blocks.Table {
        try JSONDecoder().decode(Blocks.Table.self, from: Data(contentsOf: root.appendingPathComponent("fixtures/blocks/table-budget.json")))
    }

    private func read(_ t: Blocks.Table, width: CGFloat) async throws -> String {
        let png = try XCTUnwrap(try Snapshot(.table(t), size: CGSize(width: width, height: 900)).run([], name: "table").pngs["table"])
        var request = RecognizeTextRequest()
        request.usesLanguageCorrection = false
        return try await request.perform(on: png).compactMap { $0.topCandidates(1).first?.string }.joined(separator: "\n")
    }

    override func tearDown() {
        UserDefaults.standard.removeObject(forKey: key)
    }

    func testBandsSpanTheirColumnsAndPinsGoToTheEdges() throws {
        let t = try budget()
        let cols = t.laid(t.layout)
        XCTAssertEqual(cols.first?.id, "line")
        XCTAssertEqual(cols.last?.id, "year")
        XCTAssertEqual(t.banded(cols).map(\.span), [1, 1, 1, 3, 3, 3, 3, 1])
        XCTAssertEqual(t.banded(cols).compactMap(\.label), ["Q1", "Q2", "Q3", "Q4"])
        let p = Pinning(x: 300, over: 500)
        XCTAssertEqual(p.shift(cols[0]), 300)
        XCTAssertEqual(p.shift(cols[cols.count - 1]), -200)
        XCTAssertEqual(p.shift(cols[3]), 0)
    }

    func testAFacetKeepsTheRowsHoldingATickedValue() throws {
        let t = try budget()
        let dept = try XCTUnwrap(t.columns.first { $0.id == "dept" })
        XCTAssertEqual(t.facets(dept, at: .now), ["Admin", "Engineering", "Marketing", "People", "Sales"])
        let kept = t.rows.filter { t.faceted($0, ["dept": ["Engineering"]], at: .now) }
        XCTAssertEqual(kept.map(\.id), ["cloud", "laptops"])
    }

    func testAt1440TheBandsDrawAboveTheColumnsTheySpan() async throws {
        var t = try budget()
        t.columns = t.columns.filter { ["line", "dept", "jan", "feb", "mar", "year"].contains($0.id) }
        let text = try await read(t, width: 1440)
        XCTAssertTrue(text.contains("Q1"), text)
        XCTAssertFalse(text.contains("Q2"), text)
        XCTAssertTrue(text.contains("Department"), text)
    }

    func testAMovedAndHiddenColumnComesBackFromTheStoreOnTheNextDraw() async throws {
        let t = try budget()
        var l = t.moved(t.layout, "status", by: -1)
        l.hidden = ["dept"]
        XCTAssertEqual(t.laid(l).prefix(3).map(\.id), ["line", "status", "jan"])
        let first = try await read(t, width: 390)
        XCTAssertTrue(first.contains("Department Admin"), first)
        UserDefaults.standard.set(l.text, forKey: key)
        let again = try await read(t, width: 390)
        XCTAssertFalse(again.contains("Department Admin"), again)
        XCTAssertTrue(again.contains("Jan 85,000.00"), again)
    }

    func testDensityAndWidthsRoundTripAndClampInColumnLayout() throws {
        let t = try budget()
        XCTAssertEqual(t.rowDensity(t.layout), .`default`)
        let legacy = try XCTUnwrap(ColumnLayout.read(#"{"hidden":["dept"],"order":["line","status"]}"#))
        XCTAssertNil(legacy.density)
        XCTAssertNil(legacy.widths)
        var l = ColumnLayout(hidden: ["dept"], order: ["line", "status"], density: .compact, widths: ["line": 24, "year": 900])
        let decoded = try XCTUnwrap(ColumnLayout.read(l.text))
        XCTAssertEqual(decoded.density, .compact)
        XCTAssertEqual(decoded.widths?["line"], Scale.colMin)
        XCTAssertEqual(decoded.widths?["year"], Scale.colMax)
        XCTAssertEqual(t.rowDensity(decoded), .compact)
        l = t.moved(decoded, "status", by: 1)
        XCTAssertEqual(l.density, .compact)
        XCTAssertEqual(l.widths?["line"], Scale.colMin)
    }

    func testPinEdgesMarkInnermostColumnsAndEnforceFiftyPercentBudget() throws {
        var t = try budget()
        t.columns[1].pin = .start
        let cols = t.laid(t.layout)
        let wide = Pinning(x: 120, over: 400, width: 1440)
        XCTAssertTrue(wide.startScrolled)
        XCTAssertTrue(wide.endScrolled)
        let wideEdges = t.pinEdges(cols, pinning: wide, widths: nil, firstPinned: false)
        XCTAssertEqual(wideEdges.start, "dept")
        XCTAssertEqual(wideEdges.end, "year")
        XCTAssertTrue(wideEdges.released.isEmpty)

        let narrow = Pinning(x: 80, over: 400, width: 390)
        let narrowEdges = t.pinEdges(cols, pinning: narrow, widths: ["line": 120, "dept": 120, "year": 120], firstPinned: false)
        XCTAssertEqual(narrowEdges.start, "line")
        XCTAssertNil(narrowEdges.end)
        XCTAssertTrue(narrowEdges.released.contains("dept"))
        XCTAssertTrue(narrowEdges.released.contains("year"))

        let flushStart = Pinning(x: 0, over: 400, width: 1440)
        XCTAssertFalse(flushStart.startScrolled)
        XCTAssertTrue(flushStart.endScrolled)
        let noOverflow = Pinning(x: 0, over: 0, width: 1440)
        XCTAssertFalse(noOverflow.startScrolled)
        XCTAssertFalse(noOverflow.endScrolled)
    }

    func testToolbarShowsDensityByDefaultAndHidesItWhenSuppressed() async throws {
        var t = try budget()
        t.columns = t.columns.filter { ["line", "dept", "jan", "year"].contains($0.id) }
        let shown = try await read(t, width: 1440)
        XCTAssertTrue(shown.lowercased().contains("density"), shown)
        t.hide = [.density]
        let hidden = try await read(t, width: 1440)
        XCTAssertFalse(hidden.lowercased().contains("density"), hidden)
    }

    func testAMoneyColumnDrawsItsDigitsInCellsAndTotals() {
        let baht = { (digits: UInt8?) in Column(currency: "THB", digits: digits, id: "m", kind: .money, label: "Sold", total: .sum) }
        XCTAssertEqual(baht(0).number(1_560_000), "1,560,000")
        XCTAssertEqual(baht(1).number(1), "1.0")
        XCTAssertEqual(baht(nil).number(1_560_000), "1,560,000.00")
        let rows = [Blocks.TableRow(cells: ["m": .number(1_560_000)], id: "a"), Blocks.TableRow(cells: ["m": .number(40_000)], id: "b")]
        XCTAssertEqual(baht(0).total(rows)?.value, "1,600,000")
    }
}

