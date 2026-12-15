import Blocks
import BlocksSnapshot
import Foundation
import XCTest

@MainActor
final class ScreenTabsTests: XCTestCase {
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

    func testAPhoneShowsTheMainTabAndHidesTheSideSectionsAWideScreenDrawsThemBeside() throws {
        let phone = try drawn("screen-side", width: 390)
        XCTAssertEqual([phone["lines"], phone["trip"], phone["customer"]], [.native, .hidden, .hidden])
        let wide = try drawn("screen-side", width: 1440)
        XCTAssertEqual([wide["lines"], wide["trip"], wide["customer"]], [.native, .native, .native])
    }

    func testSideStackKeepsAPhonesSideSectionsStackedUnderTheMainBlocks() throws {
        let phone = try drawn("screen-rail", width: 390)
        XCTAssertEqual([phone["rail-lines"], phone["rail-trip"]], [.native, .native])
    }
}
