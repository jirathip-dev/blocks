import Blocks
import BlocksUI
import Foundation
import AppKit
import SwiftUI
import XCTest

extension RenderTests {
    func testASidebarDrawsAnImageIconAndAGlyphIconInTheRailAt1440AndInTheDrawerAt390() throws {
        let side = try fixture("sidebar")
        guard case .sidebar(let sample) = side else { return XCTFail("not a sidebar") }
        let image = try XCTUnwrap(sample.groups.first?.links.first?.image)
        let links = { (glyph: String) in
            try self.block(
                ##"{"type": "sidebar", "id": "side", "label": "agents", "groups": [{"links": [{"label": "Scout", "href": "#scout", "image": "\##(image)"}, {"label": "Mira", "href": "#mira", "icon": "\##(glyph)"}]}]}"##)
        }
        let blue = { (r: UInt8, g: UInt8, b: UInt8, a: UInt8) in a > 200 && r < 60 && (90...130).contains(g) && b > 210 }
        let grounds = [0xff, 0xf6, 0x1f, 0x16]
        let ink = { (r: UInt8, g: UInt8, b: UInt8, a: UInt8) in
            a > 200 && !blue(r, g, b, a) && !grounds.contains { n in [r, g, b].allSatisfy { abs(Int($0) - n) < 4 } }
        }
        let rail = { (b: Block) in BlocksView(b, source: .core) }
        let drawer = { (b: Block) in BlocksView(b, source: .core).opened(["sidebar:side"]) }
        let icon = 24 * 24
        let inRail = 0...(64.0 / 1440)

        let shown = try pixels(rail(links("⚑")), width: 1440, blue)
        XCTAssertGreaterThanOrEqual(shown, icon, "the image icon fills the rail's icon box")
        XCTAssertEqual(try pixels(rail(links("⚑")), width: 1440, columns: inRail, blue), shown, "inside the rail")
        XCTAssertGreaterThan(
            try pixels(rail(links("⚑")), width: 1440, columns: inRail, ink),
            try pixels(rail(links(" ")), width: 1440, columns: inRail, ink), "the glyph draws in the rail")

        XCTAssertEqual(try pixels(rail(links("⚑")), blue), 0, "the drawer is shut at 390")
        XCTAssertGreaterThanOrEqual(try pixels(drawer(links("⚑")), blue), icon, "the image icon in the open drawer")
        XCTAssertGreaterThan(try pixels(drawer(links("⚑")), ink), try pixels(drawer(links(" ")), ink), "the glyph in the open drawer")

        XCTAssertGreaterThanOrEqual(try pixels(rail(side), width: 1440, blue), icon, "the sample's image link in the rail")
        XCTAssertGreaterThanOrEqual(try pixels(drawer(side), blue), icon, "the sample's image link in the drawer")
    }

    func testAScreensPinnedSidebarDrawsLabelledAt1440UntilTheUsersOwnPinAndStaysTheBarAt390() throws {
        guard case .sidebar(let plain) = try fixture("sidebar") else { return XCTFail("not a sidebar") }
        var asks = plain
        asks.pinned = true
        let key = "sidebar:side"
        UserDefaults.standard.removeObject(forKey: key)
        defer { UserDefaults.standard.removeObject(forKey: key) }
        let grounds = [0xff, 0xf6, 0x1f, 0x16]
        let ink = { (r: UInt8, g: UInt8, b: UInt8, a: UInt8) in
            a > 200 && !grounds.contains { n in [r, g, b].allSatisfy { abs(Int($0) - n) < 4 } }
        }
        let labels = (64.0 / 1440)...(224.0 / 1440)
        let wide = { (s: Sidebar) in try self.pixels(BlocksView(.sidebar(s), source: .core), width: 1440, columns: labels, ink) }
        let phone = { (s: Sidebar) in try self.pixels(BlocksView(.sidebar(s), source: .core), ink) }

        let rail = try wide(plain)
        let pinned = try wide(asks)
        XCTAssertGreaterThan(pinned, rail + 500, "the screen's pin draws the labels beside the icons")
        XCTAssertEqual(try phone(asks), try phone(plain), "the phone keeps its bar")
        UserDefaults.standard.set("0", forKey: key)
        XCTAssertEqual(try wide(asks), rail, "a stored unpin beats the screen")
        UserDefaults.standard.set("1", forKey: key)
        XCTAssertEqual(try wide(plain), pinned, "a stored pin beats its absence")
    }
}
