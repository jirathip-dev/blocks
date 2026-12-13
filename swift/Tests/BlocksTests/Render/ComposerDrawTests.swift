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

    func testPickedImageDrawsAThumbnailAndAnotherFileDrawsItsNameAboveTheField() throws {
        let png = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAD0lEQVR4nGNg+M8AQhAKABvyA/1tVLjHAAAAAElFTkSuQmCC"
        let imageRow = FileRow(key: "k1", name: "shot.png", size: 64, mime: "image/png", state: .done(FileRef("f-1", name: "shot.png", src: png)))
        let pdfRow = FileRow(key: "k2", name: "notes.pdf", size: 64, mime: "application/pdf", state: .done(FileRef("f-2", name: "notes.pdf")))
        let emptySrcRow = FileRow(key: "k3", name: "blank.pdf", size: 64, mime: "application/pdf", state: .done(FileRef("f-3", name: "blank.pdf", src: "")))
        let green = { (r: UInt8, g: UInt8, b: UInt8, a: UInt8) in a > 200 && g > 200 && r < 40 && b < 40 }
        let ink = try near(Look(still: true).palette.foreground)

        for name in ["composer", "composer-pill"] {
            let b = try fixture(name)
            let bare = BlocksView(b, source: .core)
            let withImage = BlocksView(b, source: .core).fileRows(["files": [imageRow]])
            let withPdf = BlocksView(b, source: .core).fileRows(["files": [pdfRow]])
            let withEmptySrc = BlocksView(b, source: .core).fileRows(["files": [emptySrcRow]])
            let withBoth = BlocksView(b, source: .core).fileRows(["files": [imageRow, pdfRow]])

            XCTAssertEqual(try pixels(bare, green), 0, name)
            XCTAssertGreaterThan(try pixels(withImage, green), 200, "\(name): image thumbnail drawn")
            XCTAssertGreaterThan(height(withImage), height(bare) + 36, "\(name): thumbnail sits above field")

            XCTAssertEqual(try pixels(withPdf, green), 0, "\(name): non-image draws no thumbnail")
            XCTAssertGreaterThan(height(withPdf), height(bare) + 20, "\(name): file name sits above field")
            XCTAssertGreaterThan(try pixels(withPdf, ink), try pixels(bare, ink) + 20, "\(name): file name and × ink drawn")

            XCTAssertEqual(try pixels(withEmptySrc, green), 0, "\(name): empty src draws no thumbnail")
            XCTAssertGreaterThan(try pixels(withEmptySrc, ink), try pixels(bare, ink) + 20, "\(name): empty src falls back to filename")

            XCTAssertGreaterThan(try pixels(withBoth, green), 200, "\(name): image stays visible beside file")
            XCTAssertGreaterThan(try pixels(withBoth, ink), try pixels(withImage, ink) + 10, "\(name): file name and × drawn beside image")
        }

        let host = NSHostingView(
            rootView: BlocksView(try fixture("composer"), source: .core)
                .fileRows(["files": [imageRow]])
                .frame(width: 390)
                .environment(\.look, Look(still: true))
        )
        host.frame.size = host.fittingSize
        host.layout()
        let rep = try XCTUnwrap(host.bitmapImageRepForCachingDisplay(in: host.bounds))
        host.cacheDisplay(in: host.bounds, to: rep)
        let cg = try XCTUnwrap(rep.cgImage)
        let (w, h) = (cg.width, cg.height)
        var data = [UInt8](repeating: 0, count: w * h * 4)
        data.withUnsafeMutableBytes { bytes in
            let ctx = CGContext(
                data: bytes.baseAddress, width: w, height: h, bitsPerComponent: 8, bytesPerRow: w * 4,
                space: CGColorSpaceCreateDeviceRGB(), bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue
            )
            ctx?.draw(cg, in: CGRect(x: 0, y: 0, width: w, height: h))
        }
        var topGreen = 0
        var bottomGreen = 0
        for y in 0..<h {
            for x in 0..<w {
                let i = (y * w + x) * 4
                if green(data[i], data[i + 1], data[i + 2], data[i + 3]) {
                    if y < h / 2 { topGreen += 1 } else { bottomGreen += 1 }
                }
            }
        }
        XCTAssertGreaterThan(topGreen, 200, "thumbnail is drawn in the upper half above the field")
        XCTAssertGreaterThan(topGreen, bottomGreen, "thumbnail sits above the field, not below it")
    }
}
