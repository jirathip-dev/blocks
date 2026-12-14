import Blocks
@testable import BlocksUI
import Foundation
import XCTest

@MainActor
final class PinnedTerminalTests: XCTestCase {
    private let root = URL(fileURLWithPath: #filePath).deletingLastPathComponent().appendingPathComponent("../../..")

    func testLookPinnedOnTerminalDrawsMonoSquarePlainBracketedLowerCaseInTheSiteColours() throws {
        let json = try Data(contentsOf: root.appendingPathComponent("fixtures/theme-repo/gen/terminal.json"))
        let looks = try XCTUnwrap(
            JSONSerialization.jsonObject(with: Data(contentsOf: root.appendingPathComponent("site/looks.json")))
                as? [String: Any])
        let site = try XCTUnwrap((looks["terminal"] as? [String: Any])?["schemes"] as? [String: [String: Any]])
        for dark in [false, true] {
            let look = try Look(pinned: json, dark: dark)
            let tokens = try XCTUnwrap(site[dark ? "dark" : "light"]?["tokens"] as? [String: String])
            XCTAssertEqual(look.palette, Palette(tokens: tokens, dark: dark))
            XCTAssertEqual(look.type, .mono)
            XCTAssertNil(look.family)
            XCTAssertEqual(look.style.radius, 0)
            XCTAssertEqual(look.tiles?.radius, 0)
            XCTAssertEqual(look.style.page, .plain)
            XCTAssertEqual(look.label(.button, "Save Draft"), "[ save draft ]")
            XCTAssertEqual(look.label(.header, "Active Runs"), "// active runs")
        }
    }
}
