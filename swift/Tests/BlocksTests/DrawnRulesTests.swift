import Blocks
import BlocksSnapshot
import BlocksUI
import Foundation
import SwiftUI
import XCTest

private struct OneLine: BlockStyle {
    func body(content: Content) -> some View { content.lineLimit(1) }
}

private struct Cap: BlockStyle {
    func body(content: Content) -> some View { content.frame(height: 10, alignment: .top).clipped() }
}

@MainActor
final class DrawnRulesTests: XCTestCase {
    private let fixtures = URL(fileURLWithPath: #filePath).deletingLastPathComponent()
        .appendingPathComponent("../../../fixtures/guard")

    private func seen(_ dir: String, _ rule: String, _ make: (Block, CGSize) -> Snapshot) throws -> [[String]] {
        let out = URL(fileURLWithPath: ProcessInfo.processInfo.environment["DROVER_SCRATCH_TARGET"] ?? NSTemporaryDirectory())
            .appendingPathComponent("drawn-\(dir)-\(UUID().uuidString)")
        let screen = fixtures.appendingPathComponent("\(dir)/render/\(rule).json").path
        let json = #"{"out": "\#(out.path)", "runs": [{"name": "\#(rule)", "screen": "\#(screen)", "size": "390x844", "css": [], "scripts": [], "kinds": [], "steps": [], "probes": true}]}"#
        let found = try Snapshot.plan(try JSONDecoder().decode(Plan.self, from: Data(json.utf8))) { make($1, $2) }
        let saved = try JSONDecoder().decode([Seen].self, from: Data(contentsOf: out.appendingPathComponent("seen.json")))
        XCTAssertEqual(saved, found)
        return found.map { [$0.rule, $0.run ?? "", $0.at] }
    }

    func testATextSwiftUICutsToOneLineIsTruncatedAtItsBlockAndTheFixedOneIsNot() throws {
        XCTAssertEqual(
            try seen("bad", "truncated") { Snapshot($0, size: $1).blockStyle("text", OneLine()) },
            [["render/truncated", "truncated", "screen#s/text#a"]])
        XCTAssertEqual(try seen("fixed", "truncated") { Snapshot($0, size: $1) }, [])
    }

    func testATextSwiftUIClipsToItsBoxIsClippedTextAtItsBlockAndTheFixedOneIsNot() throws {
        XCTAssertEqual(
            try seen("bad", "clipped-text") { Snapshot($0, size: $1).blockStyle("text", Cap()) },
            [["render/clipped-text", "clipped-text", "screen#s/text#a"]])
        XCTAssertEqual(try seen("fixed", "clipped-text") { Snapshot($0, size: $1) }, [])
    }

    func testAButtonUnder44PxIsATapTargetAtItsBlockAndATappedRowIsNot() throws {
        XCTAssertEqual(try seen("bad", "tap-target") { Snapshot($0, size: $1) }, [["render/tap-target", "tap-target", "screen#s/button#go"]])
        XCTAssertEqual(try seen("fixed", "tap-target") { Snapshot($0, size: $1) }, [])
    }

    func testTheDrawnRulesGoToSeenNotToTheCheckFaults() throws {
        let file = fixtures.appendingPathComponent("bad/render/tap-target.json")
        let run = try Snapshot(try JSONDecoder().decode(Block.self, from: Data(contentsOf: file))).run([], name: "tap", check: true)
        XCTAssertEqual(run.seen.map(\.rule), ["render/tap-target"])
        XCTAssertEqual(run.faults, [])
    }
}
