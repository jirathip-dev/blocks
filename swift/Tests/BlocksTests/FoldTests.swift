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

    func testSettledLongCodeAutoFoldsAndDefaultDiffHeaderCollapses() throws {
        XCTAssertNil(Part.codeFold(nil, lines: 30, streaming: false))
        XCTAssertEqual(Part.codeFold(nil, lines: 31, streaming: false), 20)
        XCTAssertNil(Part.codeFold(nil, lines: 35, streaming: true))
        XCTAssertNil(Part.codeFold(0, lines: 35, streaming: false))
        XCTAssertEqual(Part.codeFold(5, lines: 10, streaming: false), 5)
        XCTAssertNil(Part.codeFold(5, lines: 5, streaming: false))

        let lines = (1...35).map { "line-\($0)" }.joined(separator: "\\n")
        let settled = try JSONDecoder().decode(
            Block.self,
            from: Data(#"{"type": "prose", "id": "p", "parts": [{"part": "code", "lang": "swift", "text": "\#(lines)"}]}"#.utf8)
        )
        let streaming = try JSONDecoder().decode(
            Block.self,
            from: Data(#"{"type": "prose", "id": "p", "streaming": true, "parts": [{"part": "code", "lang": "swift", "text": "\#(lines)"}]}"#.utf8)
        )
        let optOut = try JSONDecoder().decode(
            Block.self,
            from: Data(#"{"type": "prose", "id": "p", "parts": [{"part": "code", "lang": "swift", "text": "\#(lines)", "fold": 0}]}"#.utf8)
        )
        let h = { (b: Block) throws -> Double in try Snapshot(b).run([], name: "s").trees["s"]?.rect?[3] ?? 0 }
        let settledH = try h(settled)
        let tapProse = try JSONDecoder().decode([Step].self, from: Data(#"[{"tap": {"id": "p"}}, {"shot": {"name": "s"}}]"#.utf8))
        let expandedProse = try Snapshot(settled).run(tapProse)
        XCTAssertEqual(expandedProse.faults, [])
        XCTAssertLessThan(settledH, expandedProse.trees["s"]?.rect?[3] ?? 0)
        XCTAssertLessThan(settledH, try h(streaming))
        XCTAssertLessThan(settledH, try h(optOut))

        let diff = try load(Block.self, "blocks/diff.json")
        let expanded = try Snapshot(diff).run([], name: "d")
        let tapOnce = try JSONDecoder().decode([Step].self, from: Data(#"[{"tap": {"id": "change"}}, {"shot": {"name": "d"}}]"#.utf8))
        let tapTwice = try JSONDecoder().decode(
            [Step].self,
            from: Data(#"[{"tap": {"id": "change"}}, {"tap": {"id": "change"}}, {"shot": {"name": "d"}}]"#.utf8)
        )
        let collapsed = try Snapshot(diff).run(tapOnce)
        let reopened = try Snapshot(diff).run(tapTwice)
        XCTAssertEqual(expanded.faults, [])
        XCTAssertEqual(collapsed.faults, [])
        XCTAssertEqual(reopened.faults, [])
        let expH = expanded.trees["d"]?.rect?[3] ?? 0
        let colH = collapsed.trees["d"]?.rect?[3] ?? 0
        let reopenH = reopened.trees["d"]?.rect?[3] ?? 0
        XCTAssertGreaterThan(expH, colH)
        XCTAssertEqual(reopenH, expH)
    }
}
