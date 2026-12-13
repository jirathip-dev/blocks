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
}
