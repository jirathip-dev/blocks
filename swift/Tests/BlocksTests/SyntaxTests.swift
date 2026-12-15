import Blocks
import Foundation
import XCTest

private struct Case: Decodable {
    let lang: String?
    let text: String
    let lines: [[[String?]]]
}

final class SyntaxTests: XCTestCase {
    private let file = URL(fileURLWithPath: #filePath).deletingLastPathComponent()
        .appendingPathComponent("../../../fixtures/syntax/cases.json")

    func testEachCaseReadsIntoTheSameRunsAsTheRustReader() throws {
        let cases = try JSONDecoder().decode([Case].self, from: Data(contentsOf: file))
        XCTAssertGreaterThanOrEqual(cases.count, 12)
        for c in cases {
            let got = codeLines(c.lang, c.text).map { $0.map { [$0.role?.rawValue, $0.text] } }
            XCTAssertEqual(got, c.lines, "\(c.lang ?? "nil") \(c.text)")
        }
    }

    func testAnUnknownLangDrawsPlain() {
        XCTAssertEqual(codeLang(" Rust ")?.names.first, "rust")
        XCTAssertNil(codeLang("brainfuck"))
        XCTAssertEqual(codeLines("brainfuck", "fn x\n1"), [[SyntaxRun(nil, "fn x")], [SyntaxRun(nil, "1")]])
    }
}
