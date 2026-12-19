import AppKit
import Blocks
@testable import BlocksUI
import SwiftUI
import XCTest

@MainActor
final class SwatchTests: XCTestCase {
    private func pixels(_ view: some View, _ colour: Color) throws -> Int {
        let host = NSHostingView(rootView: view.padding(4).environment(\.look, Look(palette: .defaultDark, still: true)))
        host.frame.size = host.fittingSize
        host.layout()
        let rep = try XCTUnwrap(host.bitmapImageRepForCachingDisplay(in: host.bounds))
        host.cacheDisplay(in: host.bounds, to: rep)
        let want = try XCTUnwrap(NSColor(colour).usingColorSpace(.sRGB))
        let rgb = [want.redComponent, want.greenComponent, want.blueComponent].map { Int($0 * 255) }
        var n = 0
        for x in 0..<rep.pixelsWide {
            for y in 0..<rep.pixelsHigh {
                guard let c = rep.colorAt(x: x, y: y)?.usingColorSpace(.sRGB), c.alphaComponent > 0.8 else { continue }
                let got = [c.redComponent, c.greenComponent, c.blueComponent].map { Int($0 * 255) }
                if zip(got, rgb).allSatisfy({ abs($0 - $1) < 6 }) { n += 1 }
            }
        }
        return n
    }

    func testASwatchIsNamedByItsTokenAndValueOrItsHex() {
        XCTAssertEqual(Swatch(colour: "--bg", value: "#161618").said, "--bg, #161618")
        XCTAssertEqual(Swatch(colour: "--bg").said, "--bg")
        XCTAssertEqual(Swatch(colour: "#c0ffee").said, "#c0ffee")
    }

    func testASwatchFillsItsChipWithItsTokenOrHexAndRingsItInEdge() throws {
        let dark = Palette.defaultDark
        XCTAssertEqual(dark.swatch("--bg"), dark.background)
        XCTAssertEqual(dark.swatch("--edge"), dark.edge)
        XCTAssertNil(dark.swatch("--nope"))
        let hex = SwatchChip(swatch: Swatch(colour: "#c0ffee"))
        let fill = try pixels(hex, Color(red: 0xc0 / 255, green: 1, blue: 0xee / 255))
        XCTAssertGreaterThan(fill, 20 * 20, "the hex fills the 28 pt chip inside its ring")
        XCTAssertGreaterThan(try pixels(hex, dark.edge), 24, "a 1 pt ring in --edge goes round it")
        let bg = try pixels(SwatchChip(swatch: Swatch(colour: "--card")), dark.card)
        XCTAssertGreaterThan(bg, 20 * 20, "a token fills the chip with the palette's colour")
    }
}
