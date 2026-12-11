import Blocks
@testable import BlocksUI
import Foundation
import AppKit
import SwiftUI
import XCTest

extension RenderTests {
    func testAChipWithAPopoverStillDrawsItsChipAndItsPopoverTicksItsDoneLinesInGreen() throws {
        let palette = Look(still: true).palette
        let (green, amber) = (try near(palette.green), try near(palette.amber))
        guard case .card(let card) = try fixture("card-docs") else { return XCTFail("not a card") }
        let popover = try XCTUnwrap(card.badges?.first?.popover)
        XCTAssertGreaterThan(try pixels(BlocksView(.card(card), source: .core), amber), 0, "the Docs chip in its warn tone")
        XCTAssertGreaterThan(try pixels(PeekLines(popover: popover), green), 0, "the done docs' ticks")
        var none = popover
        none.items = none.items.map { var l = $0; l.tone = .mute; return l }
        XCTAssertEqual(try pixels(PeekLines(popover: none), green), 0, "no done doc, no tick")
    }
}
