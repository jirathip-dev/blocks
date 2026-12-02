import Blocks
import BlocksSnapshot
import Foundation
import XCTest

@MainActor
final class FoldTests: XCTestCase {
    private let fixtures = URL(fileURLWithPath: #filePath).deletingLastPathComponent()
        .appendingPathComponent("../../../fixtures")

    private func load<T: Decodable>(_ type: T.Type, _ path: String) throws -> T {
        try JSONDecoder().decode(type, from: Data(contentsOf: fixtures.appendingPathComponent(path)))
    }

    func testAFoldedCodePartOpensOnATapAndItsTreeIsTheExpectedOneShutAndOpen() throws {
        let prose = try load(Block.self, "blocks/prose.json")
        let expect = try load(TreeNode.self, "trees/swift/prose.json")
        let tap = try JSONDecoder().decode([Step].self, from: Data(#"[{"tap": {"id": "about"}}, {"shot": {"name": "after"}}]"#.utf8))
        let shut = try Snapshot(prose).run([], name: "after", expect: expect, check: true)
        let open = try Snapshot(prose).run(tap, expect: expect, check: true)
        XCTAssertEqual(shut.faults, [])
        XCTAssertEqual(open.faults, [])
        XCTAssertEqual(open.report.dropped, [])
        let height = { (r: SnapshotRun) in r.trees["after"]?.rect?[3] ?? 0 }
        XCTAssertNotEqual(height(open), height(shut), "the tap left the code folded")
    }
}
