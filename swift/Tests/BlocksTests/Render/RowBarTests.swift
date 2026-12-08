import Blocks
import BlocksUI
import Foundation
import AppKit
import SwiftUI
import XCTest

extension RenderTests {
    func testARowBarFillsInkByValueTicksOnlyAToneAboveZeroAndGrowsTheRow() throws {
        let palette = Look(still: true).palette
        func near(_ color: Color) throws -> (UInt8, UInt8, UInt8, UInt8) -> Bool {
            let rgb = try XCTUnwrap(NSColor(color).usingColorSpace(.sRGB))
            let want = [rgb.redComponent, rgb.greenComponent, rgb.blueComponent].map { Int($0 * 255) }
            return { r, g, b, a in a > 200 && zip([r, g, b].map(Int.init), want).allSatisfy { abs($0 - $1) < 6 } }
        }
        let (ink, amber) = (try near(palette.lead), try near(palette.amber))
        func row(_ bar: String) throws -> some View {
            let tail = bar.isEmpty ? "" : #", "bar": \#(bar)"#
            return BlocksView(
                try block(#"{"type": "row", "title": "Epic", "value": "5 / 8"\#(tail)}"#), source: .core)
        }
        func bar(_ value: Int, _ tone: String = "") throws -> some View {
            let toned = tone.isEmpty ? "" : #", "tone": "\#(tone)""#
            return try row(#"{"label": "Epic progress", "value": \#(value)\#(toned)}"#)
        }
        let (empty, half, full) = (try pixels(bar(0), ink), try pixels(bar(50), ink), try pixels(bar(130), ink))
        XCTAssertGreaterThan(half, empty + 300, "half a bar of ink")
        XCTAssertGreaterThan(full, half + 300, "130 fills the whole bar")
        XCTAssertEqual(try pixels(bar(62), amber), 0, "no tone, no tick")
        XCTAssertGreaterThan(try pixels(bar(62, "warn"), amber), 0, "the tone's tick")
        XCTAssertEqual(try pixels(bar(0, "warn"), amber), 0, "no tick at 0")
        XCTAssertGreaterThanOrEqual(height(try bar(50)), height(try row("")), "the bar sits inside the row")
        XCTAssertEqual(try pixels(row("")), try pixels(row("")))
    }
}
