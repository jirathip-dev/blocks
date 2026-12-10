import Blocks
import BlocksUI
import Foundation
import AppKit
import SwiftUI
import XCTest

extension RenderTests {
    func testAFoldedCardDrawsItsLineInItsFleetColour() throws {
        let rgb = try XCTUnwrap(NSColor(Look(still: true).palette.amber).usingColorSpace(.sRGB))
        let amber = { (r: UInt8, g: UInt8, b: UInt8, a: UInt8) in
            let want = [rgb.redComponent, rgb.greenComponent, rgb.blueComponent].map { Int($0 * 255) }
            return a > 200 && zip([r, g, b].map(Int.init), want).allSatisfy { abs($0 - $1) < 24 }
        }
        let card = { (color: String) in
            #"{"type": "card", "id": "c", "title": "Deploy", "color": "\#(color)", "fold": {"line": "paused: waiting on the owner"}}"#
        }
        XCTAssertEqual(try pixels(BlocksView(block(card("x")), source: .core), amber), 0)
        XCTAssertGreaterThan(try pixels(BlocksView(block(card("a")), source: .core), amber), 0)
    }
}

extension RenderTests {
    func testAnOpenCardTintsItsAccentWithItsFleetColourUnlessItsKindWins() throws {
        let palette = Look(still: true).palette
        let (purple, amber) = (try near(palette.purple), try near(palette.amber))
        let card = { (color: String, kind: String) in
            #"{"type": "card", "id": "c", "title": "Deploy", "meta": "paused", "color": "\#(color)"\#(kind)}"#
        }
        let p = BlocksView(try block(card("p", "")), source: .core)
        let a = BlocksView(try block(card("a", "")), source: .core)
        XCTAssertGreaterThan(try pixels(p, purple), 0)
        XCTAssertEqual(try pixels(p, amber), 0)
        XCTAssertGreaterThan(try pixels(a, amber), 0)
        XCTAssertEqual(try pixels(a, purple), 0)
        let asked = BlocksView(try block(card("a", #", "kind": "ask""#)), source: .core)
        XCTAssertGreaterThan(try pixels(asked, try near(palette.red)), 0)
        XCTAssertEqual(try pixels(asked, amber), 0)
    }

    func testACardDrawsItsPhaseDotAvatarsWrappingBadgesAndBadToneBorderAndWash() throws {
        let palette = Look(still: true).palette
        let green = try near(palette.green)
        let red = try near(palette.red)
        let washed = { (r: UInt8, g: UInt8, b: UInt8, a: UInt8) in
            a > 200 && Int(r) - Int(g) >= 6 && Int(r) - Int(b) >= 6
        }
        let plain = BlocksView(
            try block(#"{"type": "card", "id": "p", "title": "Deal"}"#),
            source: .core
        )
        let bad = BlocksView(
            try block(#"{"type": "card", "id": "b", "title": "Deal", "tone": "bad"}"#),
            source: .core
        )
        let rich = BlocksView(
            try block(
                #"""
                {
                  "type": "card",
                  "id": "r",
                  "dot": "ok",
                  "title": "ACME",
                  "avatars": ["JK", "AL"],
                  "badges": [
                    {"text": "Quoted", "tone": "info"},
                    {"text": "CR-2611-09", "mono": true},
                    {"text": "SC", "tone": "ok", "glyph": "✓"},
                    {"text": "QU", "tone": "warn", "glyph": "⏳"},
                    {"text": "JO", "tone": "bad", "glyph": "✕"},
                    {"text": "Costing", "glyph": "📄"},
                    {"text": "Technical", "glyph": "🔧"}
                  ]
                }
                """#
            ),
            source: .core
        )
        XCTAssertEqual(try pixels(plain, columns: 0.0...0.15, green), 0)
        XCTAssertGreaterThan(try pixels(rich, columns: 0.0...0.15, green), 15, "dot draws in ok green before title")
        XCTAssertGreaterThan(height(rich), height(plain) + 30, "badges row wraps beneath the title")
        XCTAssertEqual(try pixels(plain, red), 0, "plain card has no red border")
        XCTAssertGreaterThan(try pixels(bad, red), 200, "bad card draws a red border")
        XCTAssertEqual(try pixels(plain, columns: 0.2...0.8, washed), 0, "plain card has no interior danger wash")
        XCTAssertGreaterThan(try pixels(bad, columns: 0.2...0.8, washed), 500, "bad card washes the interior surface")
    }
}
