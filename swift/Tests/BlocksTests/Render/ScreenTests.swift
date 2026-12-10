import Blocks
import BlocksUI
import Foundation
import AppKit
import SwiftUI
import XCTest

extension RenderTests {
    func testAScreensMarkTrailAndAsideDrawMutedAroundTheTitleAndItsStatusLightsInItsTone() throws {
        let palette = Look(still: true).palette
        let bare = try block(#"{"type": "screen", "title": "Run 14"}"#)
        let crumbs = try block(#"{"type": "screen", "title": "Run 14", "mark": "HB", "trail": ["Harbour", "Runs"], "aside": "today"}"#)
        let lit = try block(#"{"type": "screen", "title": "Run 14", "status": {"text": "online", "tone": "ok"}}"#)
        let (mute, edge, green) = (try near(palette.mute), try near(palette.edge), try near(palette.green))
        XCTAssertGreaterThan(
            try pixels(BlocksView(crumbs, source: .core), mute), try pixels(BlocksView(bare, source: .core), mute) + 50,
            "the crumbs, slashes and aside in the muted colour")
        XCTAssertGreaterThan(
            try pixels(BlocksView(crumbs, source: .core), edge), try pixels(BlocksView(bare, source: .core), edge),
            "the mark's stroke")
        XCTAssertEqual(try pixels(BlocksView(bare, source: .core), green), 0)
        XCTAssertGreaterThan(try pixels(BlocksView(lit, source: .core), columns: 0.5...1, green), 0, "the ok dot at the bar's end")
    }

    func testTheCurrentRowIsDrawnOnTheSelectedFill() throws {
        let line = try near(Look(still: true).palette.line)
        let row = { (current: Bool) in try self.block(#"{"type": "row", "title": "Run 14", "current": \#(current)}"#) }
        let (on, off) = (try pixels(BlocksView(row(true), source: .core), line), try pixels(BlocksView(row(false), source: .core), line))
        XCTAssertGreaterThan(on, off + 1000, "the whole row is filled")
    }
}
