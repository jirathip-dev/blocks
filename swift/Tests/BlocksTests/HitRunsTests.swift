import Blocks
import BlocksSnapshot
import Foundation
import XCTest

@MainActor
final class HitRunsTests: XCTestCase {
    private let root = URL(fileURLWithPath: #filePath).deletingLastPathComponent().appendingPathComponent("../../..")

    private func subtitle(_ block: Block) throws -> Blocks.Label {
        guard case .row(let row) = block, case .label(let label) = row.subtitle else { throw XCTSkip("no labelled subtitle") }
        return label
    }

    func testTheSharedFixtureCountsUnicodeCharactersPastAnEmojiAndAMark() throws {
        let block = try JSONDecoder().decode(Block.self, from: Data(contentsOf: root.appendingPathComponent("fixtures/blocks/row-hit.json")))
        let runs = try XCTUnwrap(try subtitle(block).hitRuns)
        XCTAssertEqual(runs.filter(\.hit).map(\.text), ["driveway", "quote", "Somchai"])
        XCTAssertEqual(runs.map(\.text).joined(), "🚗 Cafe\u{301} note: got the driveway quote from Somchai today, it covers the drive, the gate and the drainage along the side path")
        let run = try Snapshot(block, size: CGSize(width: 390, height: 844)).run([], name: "hit", check: true)
        XCTAssertEqual(run.faults, [])
    }

    func testRangesAreSortedMergedWhenTheyTouchAndWidenedToWholeLetters() {
        let label = Blocks.Label(hits: [[7, 9], [6, 7], [4, 5]], text: .string("ab 🚗 e\u{301}xyz"))
        XCTAssertEqual(label.hitRuns, [HitRun(text: "ab 🚗", hit: false), HitRun(text: " e\u{301}xy", hit: true), HitRun(text: "z", hit: false)])
        XCTAssertNil(Blocks.Label(text: .string("plain")).hitRuns)
        XCTAssertNil(Blocks.Label(hits: [[0, 1]], text: .number(3)).hitRuns)
    }
}
