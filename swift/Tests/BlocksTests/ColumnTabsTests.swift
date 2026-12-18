import Blocks
import BlocksSnapshot
import Foundation
import XCTest

@MainActor
final class ColumnTabsTests: XCTestCase {
    private let fixtures = URL(fileURLWithPath: #filePath).deletingLastPathComponent()
        .appendingPathComponent("../../../fixtures")

    private func drawn(_ kind: String, width: CGFloat) throws -> [String: TreeDrawn] {
        let screen = try JSONDecoder().decode(Block.self, from: Data(contentsOf: fixtures.appendingPathComponent("blocks/\(kind).json")))
        let run = try Snapshot(screen, size: CGSize(width: width, height: 900)).run([], name: kind)
        var out: [String: TreeDrawn] = [:]
        func walk(_ n: TreeNode) {
            if let id = n.id { out[id] = n.drawn }
            n.children.forEach(walk)
        }
        try walk(XCTUnwrap(run.trees[kind]))
        return out
    }

    func testAPhoneShowsTheFirstColumnUntilTheHostPicksAndAWideScreenDrawsBoth() throws {
        let phone = try drawn("section-tabs", width: 390)
        XCTAssertEqual([phone["tabs-seats"], phone["tabs-needs"]], [.native, .hidden])
        let wide = try drawn("section-tabs", width: 1440)
        XCTAssertEqual([wide["tabs-seats"], wide["tabs-needs"]], [.native, .native])
    }

    func testAModalShowsTheColumnTheHostPicked() throws {
        let phone = try drawn("modal-assign-crew", width: 390)
        XCTAssertEqual([phone["assign-seats"], phone["assign-picker"]], [.hidden, .native])
        let wide = try drawn("modal-assign-crew", width: 1440)
        XCTAssertEqual([wide["assign-seats"], wide["assign-picker"]], [.native, .native])
    }
}
