import Blocks
@testable import BlocksUI
import SwiftUI
import XCTest

final class ChipTests: XCTestCase {
    func testAChipsHexFillsItAndTakesLightTextOnADarkFillAndDarkTextOnALightOne() throws {
        let chip = { (color: String?) in Chip(color: color, text: .string("bug")) }
        XCTAssertEqual(chip("#5319e7").fill?.rgb, 0x5319e7)
        XCTAssertEqual(chip("#5319e7").fill?.dark, true)
        XCTAssertEqual(chip("#d73a4a").fill?.dark, true)
        XCTAssertEqual(chip("#C5DEF5").fill?.dark, false)
        XCTAssertEqual(chip("#fbca04").fill?.dark, false)
        XCTAssertEqual(Color.chip(chip("#5319e7")), Color.hex(0x5319e7))
        for bad in [nil, "d73a4a", "#d73a4", "#d73a4aff", "#zzzzzz", "red"] {
            XCTAssertNil(chip(bad).fill, bad ?? "nil")
            XCTAssertNil(Color.chip(chip(bad)), bad ?? "nil")
        }
    }

    func testARowsAndACardsBadgesDecodeAsChipsWithTheirColourAndTap() throws {
        let row = try JSONDecoder().decode(Row.self, from: Data(##"{"title": "Checkout", "badges": [{"text": "bug", "color": "#d73a4a", "tap": {"action": "filter-bug"}}]}"##.utf8))
        XCTAssertEqual(row.badges?.first?.color, "#d73a4a")
        XCTAssertEqual(row.badges?.first?.tap?.action, "filter-bug")
    }

    func testAFieldsOptionalBadgeDecodesAndExposesThroughFieldKind() throws {
        let form = try JSONDecoder().decode(
            Form.self,
            from: Data(##"{"id": "plan", "fields": [{"type": "toggle", "as": "check", "name": "pour", "label": "Pour slab B", "doc": "May 12 – May 14", "badge": {"text": "2 days late", "tone": "bad"}, "value": true}, {"type": "text", "name": "site", "label": "Site", "badge": {"text": "Required", "tone": "warn"}}]}"##.utf8)
        )
        let fields = form.fields ?? []
        XCTAssertEqual(fields.count, 2)
        XCTAssertEqual(fields[0].kind.badge?.text, .string("2 days late"))
        XCTAssertEqual(fields[0].kind.badge?.tone, .bad)
        XCTAssertEqual(fields[1].kind.badge?.text, .string("Required"))
        XCTAssertEqual(fields[1].kind.badge?.tone, .warn)
    }
}
