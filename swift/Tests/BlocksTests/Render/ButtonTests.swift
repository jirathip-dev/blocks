import Blocks
import BlocksUI
import Foundation
import SwiftUI
import XCTest

extension RenderTests {
    func testFilledButtonsFillThePrimaryInTheLinkToneAndLeaveAPlainButtonUnfilled() throws {
        var filled = Style.bundled
        filled.buttons = .filled
        var plainStyle = Style.bundled
        plainStyle.buttons = .plain
        func drawn(_ json: String, _ style: Style) throws -> some View {
            BlocksView(try block(json), source: .core).environment(\.look, Look(style: style, still: true))
        }
        let plain = #"{"type": "button", "id": "pause", "label": "Pause", "action": "pause"}"#
        let primary = #"{"type": "button", "id": "go", "label": "Drive now", "action": "go", "style": "primary"}"#
        let (ghost, bundled, tinted) = (
            try pixels(drawn(plain, filled)),
            try pixels(drawn(plain, .bundled)),
            try pixels(drawn(plain, plainStyle))
        )
        XCTAssertEqual(bundled, ghost, "omitted buttons defaults to filled (ghost secondary)")
        XCTAssertLessThan(ghost * 3, tinted, "a filled secondary button is a ghost: no fill behind its label")
        let link = try near(Look(still: true).palette.link)
        XCTAssertGreaterThan(try pixels(drawn(primary, filled), link), 5000, "the primary is filled in the link tone")
        XCTAssertGreaterThan(try pixels(drawn(primary, .bundled), link), 5000, "the default primary is filled in the link tone")
    }

    func testReadableSizesAreTheDefaultAndExplicitFitShrinksControlsAndStatTiles() throws {
        var readable = Style.bundled
        readable.sizes = .readable
        var fit = Style.bundled
        fit.sizes = .fit
        func measure(_ json: String, _ style: Style) throws -> CGFloat {
            height(BlocksView(try block(json), source: .core).environment(\.look, Look(style: style, still: true)))
        }
        let button = #"{"type": "button", "id": "go", "label": "Start Rollout", "action": "go", "style": "primary"}"#
        let stat = #"{"type": "stat", "id": "due", "label": "active rollouts", "value": "12"}"#
        XCTAssertEqual(try measure(button, .bundled), try measure(button, readable), accuracy: 0.5)
        XCTAssertGreaterThan(try measure(button, .bundled), try measure(button, fit) + 4)
        XCTAssertEqual(try measure(stat, .bundled), try measure(stat, readable), accuracy: 0.5)
        XCTAssertGreaterThan(try measure(stat, .bundled), try measure(stat, fit) + 6)
    }
}
