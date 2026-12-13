import Blocks
import BlocksUI
import Foundation
import AppKit
import SwiftUI
import XCTest

extension RenderTests {
    func testAWorkingComposerShowsItsStopInRed() throws {
        let rgb = try XCTUnwrap(NSColor(Look(still: true).palette.red).usingColorSpace(.sRGB))
        let red = { (r: UInt8, g: UInt8, b: UInt8, a: UInt8) in
            let want = [rgb.redComponent, rgb.greenComponent, rgb.blueComponent].map { Int($0 * 255) }
            return a > 200 && zip([r, g, b].map(Int.init), want).allSatisfy { abs($0 - $1) < 24 }
        }
        let idle = #"{"type": "composer", "action": "say", "acts": {"stop": "halt"}, "queued": []}"#
        let busy = #"{"type": "composer", "action": "say", "acts": {"stop": "halt"}, "working": {"since": "2026-01-01T00:00:00Z"}}"#
        XCTAssertEqual(try pixels(BlocksView(block(idle), source: .core), red), 0)
        XCTAssertGreaterThan(try pixels(BlocksView(block(busy), source: .core), red), 0)
    }

    func testAPillIsOneRowATapTallAndItsTypingFixtureDrawsItsText() throws {
        let empty = try fixture("composer-pill"), typed = try fixture("composer-pill-typing")
        XCTAssertGreaterThanOrEqual(height(BlocksView(empty, source: .core)), 52)
        let fg = try near(Look(still: true).palette.foreground)
        let ink = { (b: Block) in try self.pixels(BlocksView(b, source: .core), fg) }
        XCTAssertGreaterThan(try ink(typed), try ink(empty))
    }

    func testAChipsIconIsDrawnBeforeItsValue() throws {
        let ink = try near(Look(still: true).palette.foreground)
        let chip = { (icon: String) in
            try self.block(#"{"type": "composer", "action": "say", "chips": [{"name": "model", "cur": "fable", "all": ["fable"]\#(icon)}]}"#)
        }
        let (plain, marked) = (try pixels(BlocksView(chip(""), source: .core), ink), try pixels(BlocksView(chip(#", "icon": "◆""#), source: .core), ink))
        XCTAssertGreaterThan(marked, plain + 20, "the glyph in the chip")
    }
}
