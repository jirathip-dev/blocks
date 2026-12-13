import Blocks
import BlocksUI
import Foundation
import AppKit
import SwiftUI
import XCTest

extension RenderTests {
    func testMediaAndHeroKeepTheMediaBoxBeforeThePictureLoads() throws {
        XCTAssertGreaterThanOrEqual(height(BlocksView(try fixture("media"), source: .core)), 390 * 360 / 640)
        XCTAssertGreaterThan(height(BlocksView(try fixture("hero"), source: .core)), 390 * 360 / 640 + 60)
    }

    func testNarrowMediaCentresInAWiderColumnAndScalesDownInANarrowerOne() throws {
        let red = { (r: UInt8, g: UInt8, b: UInt8, a: UInt8) in r > 200 && g < 40 && b < 40 && a > 200 }
        let card = try block(#"{"type": "media", "id": "c", "src": "bundled-red", "alt": "Name card", "width": 240, "height": 320, "caption": "Front"}"#)
        let view = BlocksView(card, source: .core).environment(\.pictureBundle, .module)
        XCTAssertEqual(try pixels(view, width: 640, columns: 0...0.25, red), 0)
        XCTAssertEqual(try pixels(view, width: 640, columns: 0.75...1.0, red), 0)
        XCTAssertGreaterThan(try pixels(view, width: 640, columns: 0.35...0.65, red), 10_000)

        XCTAssertGreaterThan(try pixels(view, width: 200, columns: 0...0.2, red), 1_000)
        XCTAssertGreaterThan(try pixels(view, width: 200, columns: 0.8...1.0, red), 1_000)
        let tightHeight = NSHostingView(rootView: view.frame(width: 200).environment(\.look, Look(still: true))).fittingSize.height
        XCTAssertLessThan(tightHeight, 310)

        let hero = try block(#"{"type": "hero", "id": "h", "title": "Hi", "media": {"src": "bundled-red", "alt": "Chart", "width": 240, "height": 160}}"#)
        let heroView = BlocksView(hero, source: .core).environment(\.pictureBundle, .module)
        XCTAssertGreaterThan(try pixels(heroView, width: 640, columns: 0...0.25, red), 1_000)
        XCTAssertEqual(try pixels(heroView, width: 640, columns: 0.75...1.0, red), 0)
    }
}
