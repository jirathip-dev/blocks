import Blocks
import BlocksSnapshot
import Foundation
import Vision
import XCTest

@MainActor
final class BoardTests: XCTestCase {
    private let root = URL(fileURLWithPath: #filePath).deletingLastPathComponent().appendingPathComponent("../../..")

    private func read(_ kind: String) async throws -> String {
        let block = try JSONDecoder().decode(Block.self, from: Data(contentsOf: root.appendingPathComponent("fixtures/blocks/\(kind).json")))
        let png = try XCTUnwrap(try Snapshot(block).run([], name: kind).pngs[kind])
        var request = RecognizeTextRequest()
        request.usesLanguageCorrection = false
        return try await request.perform(on: png).compactMap { $0.topCandidates(1).first?.string }.joined(separator: "\n")
    }

    func testTheBoardDrawsEachLaneUnderItsHeaderWithItsCardsOrItsEmptyLine() async throws {
        let lines = try await read("section-board").split(separator: "\n").map { $0.lowercased().trimmingCharacters(in: .whitespaces) }
        let want = ["deals", "to do", "quote for siam steel", "call back ann", "doing", "site survey", "done", "no cards"]
        XCTAssertEqual(lines.filter(want.contains), want)
    }

    func testAWideBoardDrawsItsLanesSideBySideAndANarrowOneStacksThem() throws {
        let block = try JSONDecoder().decode(Block.self, from: Data(contentsOf: root.appendingPathComponent("fixtures/blocks/section-board.json")))
        for (width, side) in [(1024.0, true), (390.0, false)] {
            let run = try Snapshot(block, size: CGSize(width: width, height: 844)).run([], name: "board", check: true)
            XCTAssertEqual(run.faults, [], "\(width)")
            let lanes = try XCTUnwrap(run.trees["board"]).children.map { $0.rect ?? [] }
            XCTAssertEqual(lanes.count, 3)
            for (a, b) in zip(lanes, lanes.dropFirst()) {
                XCTAssertEqual(b[0] > a[0] + a[2] - 1 && b[1] == a[1], side, "\(width): \(lanes)")
            }
        }
    }

    func testAnAutosaveFormShowsItsSavedState() async throws {
        let text = try await read("form-contact")
        XCTAssertTrue(text.contains("Saved"), text)
        XCTAssertFalse(text.contains("Unsaved"), text)
    }
}
