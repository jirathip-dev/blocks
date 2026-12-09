import Blocks
import BlocksUI
import Foundation
import AppKit
import SwiftUI
import XCTest

extension RenderTests {
    func testATableIsAGridWhenWideAndStackedRowsOnAPhone() throws {
        let table = BlocksView(try fixture("table"), source: .core).environment(\.look, Look(still: true))
        let wide = NSHostingView(rootView: table.frame(width: 1440)).fittingSize.height
        let phone = NSHostingView(rootView: table.frame(width: 390)).fittingSize.height
        XCTAssertGreaterThan(try pixels(BlocksView(try fixture("table"), source: .core)), 0)
        XCTAssertGreaterThan(wide, 6 * 20, "a head, five rows and the totals")
        XCTAssertGreaterThan(phone, wide * 1.4, "each row is a title line and a meta line")
    }

    func testASparkColumnDecodesItsNumbersAndDrawsALineWideAndUnderTheValueOnAPhone() throws {
        let block = try fixture("table-trend")
        guard case .table(let t) = block else { return XCTFail("table-trend is a table") }
        XCTAssertEqual(t.rows.first?.cells["trend"], .list([280, 310, 295, 350, 390, 412]))
        XCTAssertEqual(Column.spark([2, 4, 3]).map { [$0.x, $0.y] }, [[0, 0], [0.5, 1], [1, 0.5]])
        XCTAssertEqual(Column.spark([7, 7]).map(\.y), [0.5, 0.5])
        let view = BlocksView(block, source: .core).environment(\.look, Look(still: true))
        let wide = NSHostingView(rootView: view.frame(width: 1440)).fittingSize.height
        let phone = NSHostingView(rootView: view.frame(width: 390)).fittingSize.height
        XCTAssertGreaterThan(try pixels(BlocksView(block, source: .core)), 0)
        XCTAssertGreaterThan(phone, wide, "each row's spark sits on a line under its value")
    }

    func testACheckColumnDecodesItsTicksAndKeepsEachRowAsShortAsATextRow() throws {
        let block = try fixture("table-requirements")
        guard case .table(let t) = block else { return XCTFail("table-requirements is a table") }
        XCTAssertEqual(t.rows[1].cells["welder"], .bool(false))
        XCTAssertEqual(t.rows[1].cells["rigger"], .bool(true))
        XCTAssertEqual(t.columns[1].parse("true"), .bool(true))
        var plain = t
        plain.columns = t.columns.filter { $0.kind != .check }
        let tall = { (b: Blocks.Table) in
            NSHostingView(rootView: BlocksView(.table(b), source: .core).environment(\.look, Look(still: true)).frame(width: 1440)).fittingSize.height
        }
        XCTAssertGreaterThan(try pixels(BlocksView(block, source: .core)), 0)
        XCTAssertEqual(tall(t), tall(plain), "a tick box is no taller than a line of text")
    }

    func testAPickColumnDrawsItsOptionsLabelsTakesOnlyItsValuesAndACalcReadsTheValue() throws {
        let block = try fixture("table-lines")
        guard case .table(var t) = block else { return XCTFail("table-lines is a table") }
        let unit = t.columns[2]
        XCTAssertEqual(unit.kind, .pick)
        XCTAssertEqual(t.rows[1].cells["unit"], .string("pc"))
        XCTAssertEqual(unit.shown(t.rows[1].cells["unit"], thai: false) { _ in "" }, "piece")
        XCTAssertEqual(t.columns[4].shown(.string("USD"), thai: false) { _ in "" }, "US dollar")
        XCTAssertEqual(unit.parse(" m "), .string("m"))
        XCTAssertNil(unit.parse("metre"))
        XCTAssertNil(unit.parse("kg"))
        XCTAssertTrue(t.editable(unit))
        t.columns.append(Column(id: "code", kind: .text, label: "Code"))
        t.calc = ["code": .cat([.get("qty"), .lit(.string(" ")), .get("unit")])]
        XCTAssertEqual(t.worked(t.rows[1]).cells["code"], .string("4 pc"))
        t.rows[1].cells["unit"] = .string("m")
        XCTAssertEqual(t.worked(t.rows[1]).cells["code"], .string("4 m"))
        XCTAssertGreaterThan(try pixels(BlocksView(block, source: .core), width: 1440), 0)
        XCTAssertGreaterThan(try pixels(BlocksView(block, source: .core)), 0)
    }

    func testAnEditableGridDrawsGroupsHandlesAndFieldsWideAndASheetRowOnAPhone() throws {
        let grid = BlocksView(try fixture("table-grid"), source: .core).environment(\.look, Look(still: true))
        let wide = NSHostingView(rootView: grid.frame(width: 1440)).fittingSize.height
        let phone = NSHostingView(rootView: grid.frame(width: 390)).fittingSize.height
        XCTAssertGreaterThan(try pixels(BlocksView(try fixture("table-grid"), source: .core)), 0)
        XCTAssertGreaterThan(wide, 11 * 20, "a head, three groups, six items and the totals")
        XCTAssertGreaterThan(phone, wide, "each item is a title line and a meta line")
    }

    func testATableWithMoreAsksForItsNextPageOnceAndARefusalLeavesARetry() async throws {
        var sent: [BlockAction] = []
        let view = BlocksView(try fixture("table-ot"), source: .core, acted: { sent.append($0); return false })
        let host = NSHostingView(rootView: view.frame(width: 1440).environment(\.look, Look(still: true)))
        let window = NSWindow(contentRect: CGRect(x: 0, y: 0, width: 1440, height: 900), styleMask: [], backing: .buffered, defer: false)
        window.contentView = host
        host.layout()
        for _ in 0..<20 where sent.isEmpty { await Task.yield() }
        XCTAssertEqual(sent, [BlockAction(action: "ot-more", block: "ot", values: ["cursor": .string("c:2397")])])
        host.layout()
        for _ in 0..<20 { await Task.yield() }
        XCTAssertEqual(sent.count, 1, "a refusal does not send again by itself")
        let done = try fixture("table-ot")
        guard case .table(var t) = done else { return XCTFail("table-ot is a table") }
        t.more = nil
        let plain = NSHostingView(rootView: BlocksView(.table(t), source: .core).frame(width: 1440).environment(\.look, Look(still: true)))
        XCTAssertGreaterThan(host.fittingSize.height, plain.fittingSize.height + 40, "the retry row sits under the last row")
    }
}
