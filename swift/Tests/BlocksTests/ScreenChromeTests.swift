import Blocks
import BlocksSnapshot
import Foundation
import XCTest

@MainActor
final class ScreenChromeTests: XCTestCase {
    private let fixtures = URL(fileURLWithPath: #filePath).deletingLastPathComponent()
        .appendingPathComponent("../../../fixtures/blocks")

    private func fixture(_ name: String) throws -> [String: Any] {
        let data = try Data(contentsOf: fixtures.appendingPathComponent("\(name).json"))
        return try XCTUnwrap(JSONSerialization.jsonObject(with: data) as? [String: Any])
    }

    private func tree(_ json: [String: Any], _ width: CGFloat) throws -> TreeNode {
        let block = try JSONDecoder().decode(Block.self, from: JSONSerialization.data(withJSONObject: json))
        let run = try Snapshot(block, size: CGSize(width: width, height: 844)).run([], name: "s")
        return try XCTUnwrap(run.trees["s"])
    }

    private func rect(_ n: TreeNode, _ id: String) -> [Double]? {
        if n.id == id { return n.rect }
        return n.children.lazy.compactMap { self.rect($0, id) }.first
    }

    func testABarFalseScreenStartsWithItsFirstBlockAndKeepsItsTitleAsItsNameAt390And1440() throws {
        let bare = try fixture("screen-bare")
        var barred = bare
        barred.removeValue(forKey: "bar")
        for width in [390.0, 1440.0] {
            let (off, on) = (try tree(bare, width), try tree(barred, width))
            XCTAssertEqual(off.name, "Home")
            let (yOff, yOn) = (try XCTUnwrap(rect(off, "chats"))[1], try XCTUnwrap(rect(on, "chats"))[1])
            XCTAssertLessThan(yOff + 10, yOn, "at \(width) the list starts at \(yOff) without the bar, \(yOn) under it")
        }
    }

    func testAMediumWidthScreenCentresItsBlocksIn880At1440AndFills390AndItsNavKeepsItsWidth() throws {
        let capped = try fixture("screen-column")
        var plain = capped
        plain.removeValue(forKey: "width")
        for width in [390.0, 1440.0] {
            let (c, p) = (try tree(capped, width), try tree(plain, width))
            XCTAssertEqual(rect(c, "column-nav"), rect(p, "column-nav"), "at \(width)")
            let form = try XCTUnwrap(rect(c, "profile"))
            let wide = try XCTUnwrap(rect(p, "profile"))
            if width > 900 {
                XCTAssertLessThanOrEqual(form[2], 880)
                XCTAssertGreaterThan(wide[2], 1000)
                XCTAssertEqual(form[0] - wide[0], wide[0] + wide[2] - form[0] - form[2], accuracy: 2, "centred")
            } else {
                XCTAssertEqual(form, wide)
            }
        }
    }

    func testAScreenFooterRendersItsSummaryAndButtonsAt390And1440AndRespectsEnabled() throws {
        let foot = try fixture("screen-footer")
        for width in [390.0, 1440.0] {
            let root = try tree(foot, width)
            XCTAssertEqual(root.name, "Timesheet")
            XCTAssertNotNil(rect(root, "timesheet"), "at \(width)")
        }
        let gated: [String: Any] = [
            "type": "screen",
            "id": "g",
            "title": "Timesheet",
            "state": ["dirty": false, "ready": true],
            "blocks": [],
            "footer": [
                "title": "7 people · 77 h",
                "actions": [["label": "Save draft", "action": "save-draft", "enabled": ["get": "dirty"]]],
                "primary": ["label": "Submit", "action": "submit", "enabled": ["get": "ready"]],
            ],
        ]
        let raw = try JSONDecoder().decode(JSONValue.self, from: JSONSerialization.data(withJSONObject: gated))
        let view = Behaviour(raw, state: Behaviour.state(raw))
        XCTAssertTrue(view.acts.contains("save-draft"))
        XCTAssertFalse(view.acts.contains("submit"))
    }
}
