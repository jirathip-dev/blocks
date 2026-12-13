import Blocks
import BlocksUI
import Foundation
import AppKit
import SwiftUI
import XCTest

extension RenderTests {
    func testSolidFillsARowButtonInItsFullToneWithItsTextInTheBackground() throws {
        let palette = Look(still: true).palette
        func near(_ color: Color) throws -> (UInt8, UInt8, UInt8, UInt8) -> Bool {
            let rgb = try XCTUnwrap(NSColor(color).usingColorSpace(.sRGB))
            let want = [rgb.redComponent, rgb.greenComponent, rgb.blueComponent].map { Int($0 * 255) }
            return { r, g, b, a in a > 200 && zip([r, g, b].map(Int.init), want).allSatisfy { abs($0 - $1) < 6 } }
        }
        var solid = Style.bundled
        solid.fills = .solid
        let row = try block(#"{"type": "row", "title": "Build", "button": {"label": "Ship", "action": "ship", "tone": "ok"}}"#)
        func drawn(_ style: Style) -> some View {
            BlocksView(row, source: .core).environment(\.look, Look(style: style, still: true))
        }
        let green = try near(palette.green)
        let (tinted, filled) = (try pixels(drawn(.bundled), green), try pixels(drawn(solid), green))
        XCTAssertGreaterThan(filled, tinted + 500, "the pill is the full tone")
        let ink = try near(palette.background)
        let label = (try pixels(drawn(.bundled), columns: 0.7...1, ink), try pixels(drawn(solid), columns: 0.7...1, ink))
        XCTAssertGreaterThan(label.1, label.0, "its label is in the background colour")
    }

    func testARowsKeyLeadsItsTitleInMuteAndALongTitleTruncatesBeforeTheKey() throws {
        let mute = try near(Look(still: true).palette.mute)
        func row(_ title: String, key: Bool = true) throws -> some View {
            let keyed = key ? ##", "key": "#686""## : ""
            return BlocksView(try block(#"{"type": "row", "title": "\#(title)"\#(keyed)}"#), source: .core)
        }
        let long = "Build " + String(repeating: "a much longer title that runs past the row ", count: 8)
        let lead = 0.0...0.25
        let short = try pixels(row("Build"), columns: lead, mute)
        XCTAssertGreaterThan(short, 20, "the key is drawn in mute")
        XCTAssertEqual(try pixels(row("Build", key: false), columns: lead, mute), 0, "no key, no mute")
        XCTAssertEqual(try pixels(row(long), columns: lead, mute), short, "a long title leaves the key whole")
        XCTAssertEqual(height(try row(long)), height(try row("Build")), "the long title truncates on the key's line")
    }

    func testARowsFigureAvatarDrawsImagesFromDataOrBundleInitialsOtherwiseAndHonoursFigureHook() throws {
        let red = { (r: UInt8, g: UInt8, b: UInt8, a: UInt8) in r > 200 && g < 40 && b < 40 && a > 200 }
        let green = { (r: UInt8, g: UInt8, b: UInt8, a: UInt8) in g > 180 && r < 40 && b < 40 && a > 200 }
        let url = try XCTUnwrap(Bundle.module.url(forResource: "bundled-red", withExtension: "png"))
        let bytes = try Data(contentsOf: url)
        let encoded = bytes.base64EncodedString()
        let dataUri = "data:image/png;base64," + encoded
        let upperDataUri = "DATA:IMAGE/PNG;base64," + encoded
        func row(_ avatar: String) throws -> Blocks.Block {
            try block(#"{"type": "row", "id": "r", "title": "Nori", "figure": {"avatar": "\#(avatar)"}}"#)
        }
        for src in ["bundled-red", "bundled-red.png", dataUri, upperDataUri] {
            let view = BlocksView(try row(src), source: .core).environment(\.pictureBundle, .module)
            XCTAssertGreaterThan(try pixels(view, red), 200, src)
        }
        let initials = BlocksView(try row("JK"), source: .core).environment(\.pictureBundle, .module)
        XCTAssertEqual(try pixels(initials, red), 0, "initials draw no red image")
        XCTAssertGreaterThan(try pixels(initials, columns: 0.0...0.11), 200, "initials draw the avatar circle and letters")
        let empty = BlocksView(try block(#"{"type": "row", "id": "r", "title": "Nori", "figure": {}}"#), source: .core)
        XCTAssertGreaterThan(
            try pixels(initials, columns: 0.0...0.11), try pixels(empty, columns: 0.0...0.11) + 100,
            "initials fill more of the leading avatar column than the bare state dot")
        let apps = try AppBlocks([:], figure: { _ in
            AnyView(Circle().fill(Color(red: 0, green: 0.9, blue: 0)).frame(width: 28, height: 28))
        })
        let hooked = BlocksView(try row("bundled-red"), source: .core)
            .environment(\.pictureBundle, .module)
            .appBlocks(apps)
        XCTAssertEqual(try pixels(hooked, red), 0, "host figure hook replaces image")
        XCTAssertGreaterThan(try pixels(hooked, green), 200, "host figure hook draws custom view")
    }
}
