import Blocks
import BlocksSnapshot
import Foundation
import XCTest

@MainActor
final class RowPairedTests: XCTestCase {
    private let fixtures = URL(fileURLWithPath: #filePath).deletingLastPathComponent()
        .appendingPathComponent("../../../fixtures")

    private func screen() throws -> Block {
        let list = try JSONDecoder().decode(JSONValue.self, from: Data(contentsOf: fixtures.appendingPathComponent("blocks/list-paired.json")))
        return try JSONValue.object(["type": .string("screen"), "id": .string("s"), "blocks": .array([list])]).decode(Block.self)
    }

    private func cellRects(_ width: CGFloat) throws -> (req: [Double], rep: [Double]) {
        let ids = DrawnIdList(
            blocks: ["s", "paired", "d-12", "d-12-req", "d-12-rep", "d-13", "d-13-req", "d-13-rep"],
            actions: ["open-req-12", "open-rep-12", "review-rep-12", "open-req-13", "approve-req-13", "file-rep-13"]
        )
        let run = try Snapshot(screen(), size: CGSize(width: width, height: 600)).run([], ids: ids, check: true)
        XCTAssertEqual(run.faults, [], "at \(width)")
        let list = try XCTUnwrap(run.trees["shot"]?.children.first { $0.id == "paired" })
        let day = try XCTUnwrap(list.children.first { $0.id == "d-12" })
        XCTAssertEqual(day.role, "group")
        let req = try XCTUnwrap(day.children.first { $0.id == "d-12-req" })
        let rep = try XCTUnwrap(day.children.first { $0.id == "d-12-rep" })
        XCTAssertEqual(req.role, "button")
        XCTAssertEqual(rep.role, "button")
        return (try XCTUnwrap(req.rect), try XCTUnwrap(rep.rect))
    }

    func testPairedRowLaysOutSideBySideAtWideWidthsAndStacksOnAPhone() throws {
        let wide = try cellRects(1024)
        XCTAssertLessThanOrEqual(wide.req[0] + wide.req[2], wide.rep[0] + 2, "side by side at wide width")
        XCTAssertLessThan(abs(wide.req[1] - wide.rep[1]), 4, "same y at wide width")

        let phone = try cellRects(390)
        XCTAssertLessThanOrEqual(phone.req[1] + phone.req[3], phone.rep[1] + 2, "stacked on a phone")
        XCTAssertLessThan(abs(phone.req[0] - phone.rep[0]), 4, "aligned x on a phone")
    }

    func testApplyUpdatesPairedRowCellsAndSaidIndexesRailAndCells() throws {
        var block = try screen()
        let ops = try JSONDecoder().decode(
            [Op].self,
            from: Data(#"[{"op": "merge", "id": "d-12", "fields": {"cells": [{"type": "row", "id": "d-12-req", "title": "Request"}, {"type": "row", "id": "d-12-rep", "title": "Report", "subtitle": "Updated"}]}}]"#.utf8)
        )
        try block.apply(ops)
        let json = try JSONValue(block)
        let row = json["blocks"]?.items.first?["rows"]?.items.first
        XCTAssertEqual(row?["cells"]?.items.last?["subtitle"]?.string, "Updated")
        let text = said(row ?? .null)
        XCTAssertTrue(text.contains("12") && text.contains("Thu") && text.contains("Updated"), text)
    }

    func testSnapshotTapStepResolvesCellInsidePairedRow() throws {
        let doc = JSONValue.object([
            "type": .string("screen"),
            "id": .string("s"),
            "blocks": .array([
                .object([
                    "type": .string("list"),
                    "id": .string("days"),
                    "rows": .array([
                        .object([
                            "type": .string("row"),
                            "id": .string("d-12"),
                            "title": .string("12 Thu"),
                            "rail": .object(["label": .string("12"), "sub": .string("Thu")]),
                            "cells": .array([
                                .object([
                                    "type": .string("row"),
                                    "id": .string("d-12-req"),
                                    "title": .string("Request"),
                                    "tap": .object([
                                        "set": .array([.object(["key": .string("picked"), "to": .string("req")])]),
                                    ]),
                                ]),
                            ]),
                        ]),
                    ]),
                ]),
                .object([
                    "type": .string("text"),
                    "id": .string("picked-note"),
                    "markdown": .string("Picked request"),
                    "show": .object(["eq": .array([.string("picked"), .string("req")])]),
                ]),
            ]),
        ])
        let blk = try doc.decode(Block.self)
        let steps = try JSONDecoder().decode([Step].self, from: Data(#"[{"tap": {"id": "d-12-req"}}]"#.utf8))
        let run = try Snapshot(blk, size: CGSize(width: 900, height: 600)).run(steps, name: "after")
        XCTAssertEqual(run.report.dropped, [])
        let after = try XCTUnwrap(run.trees["after"])
        XCTAssertTrue(after.children.contains { $0.id == "picked-note" }, "expected picked-note after tapping paired cell")
    }
}
