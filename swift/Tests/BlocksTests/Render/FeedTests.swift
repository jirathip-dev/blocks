import Blocks
import BlocksSnapshot
@testable import BlocksUI
import Foundation
import AppKit
import SwiftUI
import XCTest

extension RenderTests {
    private func feed(_ name: String = "list-feed") throws -> Blocks.List {
        guard case .list(let l) = try fixture(name) else { throw XCTSkip("the \(name) fixture is no list") }
        return l
    }

    private func shot(_ l: Blocks.List) throws -> TreeNode {
        try XCTUnwrap(Snapshot(.list(l)).run([]).trees["shot"])
    }

    private func details(_ l: Blocks.List) throws -> [String] {
        try shot(l).children.flatMap { $0.children.compactMap(\.id) }
    }

    private func row(_ l: Blocks.List, _ i: Int, _ change: (inout Row) -> Void) -> Blocks.List {
        var l = l
        guard case .row(var r) = l.rows[i] else { return l }
        change(&r)
        l.rows[i] = .row(r)
        return l
    }

    func testListFeedReportsEachRowAndDrawsOnlyItsOpenRowsDetailBlocks() throws {
        var f = try feed()
        XCTAssertEqual(try shot(f).children.map(\.kind), Array(repeating: "row", count: 6))
        XCTAssertEqual(
            try shot(f).children.map(\.name),
            ["Review started", "Pushed 3 commits", "Gate rerun", "Check failed", "Baseline recorded", "Lane parked"])
        XCTAssertEqual(try details(f), ["run-figures"])
        let open = height(BlocksView(.list(f), source: .core))
        for i in f.rows.indices { f = row(f, i) { $0.open = false } }
        XCTAssertEqual(try details(f), [], "a closed detail draws no child")
        XCTAssertLessThan(height(BlocksView(.list(f), source: .core)), open)
        f = row(f, 4) { $0.open = true }
        XCTAssertEqual(try details(f), ["measure-note"])
    }

    func testEachListFeedFixtureDrawsTheSwiftTree() throws {
        for name in ["list-feed", "list-feed-stream"] {
            let expect = try JSONDecoder().decode(
                TreeNode.self, from: Data(contentsOf: root.appendingPathComponent("fixtures/trees/swift/\(name).json")))
            let run = try Snapshot(try fixture(name)).run([], name: name, expect: expect, check: true)
            XCTAssertEqual(run.faults, [], name)
        }
    }

    func testListFeedPaintsEachEntrysToneDot() throws {
        let red = try near(Look(still: true).palette.red)
        let one = { (tone: String) in
            try self.pixels(
                BlocksView(
                    try self.block(#"{"type": "list", "style": "feed", "rows": [{"type": "row", "id": "a", "title": "Run", "tone": "\#(tone)"}]}"#),
                    source: .core), red)
        }
        XCTAssertGreaterThan(try one("bad"), 20)
        XCTAssertEqual(try one("mute"), 0)
        XCTAssertEqual(try one("ok"), 0)
    }

    func testACompactListFeedHidesAvatarsAndMetaAndAnEmptyOneDrawsThePlainList() throws {
        var f = try feed()
        f.rows = f.rows.prefix(2).map { $0 }
        f.more = nil
        let full = height(BlocksView(.list(f), source: .core))
        f.density = .compact
        XCTAssertLessThan(height(BlocksView(.list(f), source: .core)), full)
        let empty = #"{"type": "list", "rows": [], "empty": "No activity yet"}"#
        let plain = height(BlocksView(try block(empty), source: .core))
        let styled = height(BlocksView(try block(empty.replacingOccurrences(of: "{", with: #"{"style": "feed", "#)), source: .core))
        XCTAssertEqual(styled, plain)
        XCTAssertGreaterThan(plain, 0)
    }

    func testListFeedLoadsEarlierWithItsCursorAndItsRowsDetailBlocksAreReachedByAnEdit() throws {
        let f = try feed()
        XCTAssertEqual(f.more?.source().sent(), BlockAction(action: "earlier", values: ["cursor": .string("fd-6")]))
        var b = Block.list(f)
        XCTAssertTrue(try b.edit("measure-note") { $0 = .text(Blocks.Text(text: "edited")) })
        guard case .list(let edited) = b, case .row(let r) = edited.rows[4], case .text(let t)? = r.detail?.first else {
            return XCTFail("\(b)")
        }
        XCTAssertEqual(t.text, "edited")
    }
}
