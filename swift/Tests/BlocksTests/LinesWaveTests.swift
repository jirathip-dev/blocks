import Blocks
import BlocksSnapshot
@testable import BlocksUI
import Foundation
import Vision
import XCTest

@MainActor
final class LinesWaveTests: XCTestCase {
    private let root = URL(fileURLWithPath: #filePath).deletingLastPathComponent().appendingPathComponent("../../..")

    private func quote(_ edit: (inout Lines) -> Void = { _ in }) throws -> Lines {
        let url = root.appendingPathComponent("fixtures/blocks/lines-quotation.json")
        var lines = try JSONDecoder().decode(Lines.self, from: Data(contentsOf: url))
        edit(&lines)
        return lines
    }

    private func read(_ lines: Lines) async throws -> String {
        let png = try XCTUnwrap(try Snapshot(.lines(lines)).run([], name: "lines").pngs["lines"])
        var request = RecognizeTextRequest()
        request.usesLanguageCorrection = false
        return try await request.perform(on: png).compactMap { $0.topCandidates(1).first?.string }.joined(separator: "\n")
    }

    func testANoteRowDrawsItsTextWithATagAndIsLeftOutOfTheSum() async throws {
        let text = try await read(try quote {
            $0.items[2].values["qty"] = .string("5")
            $0.items[2].values["price"] = .string("100")
        })
        XCTAssertTrue(text.contains("Note"), text)
        XCTAssertTrue(text.contains("820.00"), text)
        XCTAssertFalse(text.contains("1,320.00") || text.contains("500.00"), text)
    }

    func testAnOpenRowFoldsOutItsDetailFieldsAndAClosedOneDoesNot() async throws {
        let open = try await read(try quote())
        XCTAssertTrue(open.contains("Specification"), open)
        let shut = try await read(try quote { $0.items[0].open = false })
        XCTAssertFalse(shut.contains("Specification"), shut)
    }

    func testAWarnMarkWithNoMessageAddsNoLineAndHoldsNoSubmit() async throws {
        let held = try quote { $0.submit = Submit(action: "send", label: "send quote") }
        let text = try await read(held)
        XCTAssertFalse(text.contains("fix"), text)
        let bad = try quote {
            $0.submit = Submit(action: "send", label: "send quote")
            $0.errors = [RowError(message: "price too low", name: "price", row: "q1")]
        }
        let said = try await read(bad)
        XCTAssertTrue(said.contains("price too low"), said)
        XCTAssertTrue(said.replacingOccurrences(of: "\n", with: " ").contains("fix 1 line"), said)
    }

    func testRemovingARowRemovesTheRowsUnderIt() throws {
        let rows = try quote().items
        XCTAssertEqual(LinesBlock.drop(rows, "q1").map(\.id), ["q2"])
        XCTAssertEqual(LinesBlock.drop(rows, "q1a").map(\.id), ["q1", "q2"])
    }
}
