import Blocks
import BlocksUI
import Foundation
import AppKit
import SwiftUI
import XCTest

extension RenderTests {
    func testASideDrawerIsATrailingPanelAt1440AndTheWholeWidthAt390WithItsFooterStatusInItsTone() throws {
        let palette = Look(still: true).palette
        let crew = try fixture("modal-workers")
        guard case .modal(var plain) = crew else { return XCTFail("not a modal") }
        plain.status = nil
        let (card, amber) = (try near(palette.card), try near(palette.amber))
        let drawn = { (b: Block, width: CGFloat, columns: ClosedRange<Double>, match: @escaping (UInt8, UInt8, UInt8, UInt8) -> Bool) in
            try self.pixels(BlocksView(b, source: .core), width: width, columns: columns, match)
        }
        XCTAssertEqual(try drawn(crew, 1440, 0...0.45, card), 0, "nothing of the drawer in the leading half at 1440")
        XCTAssertGreaterThan(try drawn(crew, 1440, 0.55...1, card), 720 * 100, "the 720 px panel at the trailing edge")
        XCTAssertGreaterThan(try drawn(crew, 390, 0...0.1, card), 0, "the whole width at 390")
        XCTAssertGreaterThan(try drawn(crew, 390, 0.9...1, card), 0, "the whole width at 390")
        XCTAssertGreaterThan(try drawn(crew, 1440, 0.5...1, amber), 0, "the status dot in its warn tone")
        XCTAssertEqual(try drawn(.modal(plain), 1440, 0.5...1, amber), 0, "no status, no dot")
    }

    func testAWideModalIs860CentredAt1440AndFullWidthAt390AndSizeFullFillsBoth() throws {
        let palette = Look(still: true).palette
        let viewer = try fixture("modal-viewer")
        guard case .modal(var full) = viewer else { return XCTFail("not a modal") }
        full.size = .modalScale(.full)
        var fullWithWide = full
        fullWithWide.variant = .full
        fullWithWide.size = .modalScale(.wide)
        var unknownWithWide = full
        unknownWithWide.variant = ModalVariant(rawValue: "future")
        unknownWithWide.size = .modalScale(.wide)
        let card = try near(palette.card)
        let drawn = { (b: Block, width: CGFloat, columns: ClosedRange<Double>) in
            try self.pixels(BlocksView(b, source: .core), width: width, columns: columns, card)
        }
        XCTAssertEqual(try drawn(viewer, 1440, 0...0.15), 0, "empty leading margin around 860 pt wide modal at 1440")
        XCTAssertEqual(try drawn(viewer, 1440, 0.85...1), 0, "empty trailing margin around 860 pt wide modal at 1440")
        XCTAssertGreaterThan(try drawn(viewer, 1440, 0.25...0.75), 0, "wide modal card centred at 1440")
        XCTAssertGreaterThan(try drawn(viewer, 390, 0...0.1), 0, "wide modal fills leading edge at 390")
        XCTAssertGreaterThan(try drawn(viewer, 390, 0.9...1), 0, "wide modal fills trailing edge at 390")
        XCTAssertGreaterThan(try drawn(.modal(full), 1440, 0...0.1), 0, "size full fills leading edge at 1440")
        XCTAssertGreaterThan(try drawn(.modal(full), 1440, 0.9...1), 0, "size full fills trailing edge at 1440")
        XCTAssertGreaterThan(try drawn(.modal(full), 390, 0...0.1), 0, "size full fills leading edge at 390")
        XCTAssertGreaterThan(try drawn(.modal(full), 390, 0.9...1), 0, "size full fills trailing edge at 390")
        XCTAssertGreaterThan(try drawn(.modal(fullWithWide), 1440, 0...0.1), 0, "variant full with size wide stays full-width at 1440")
        XCTAssertGreaterThan(try drawn(.modal(fullWithWide), 1440, 0.9...1), 0, "variant full with size wide fills trailing edge at 1440")
        XCTAssertEqual(try drawn(.modal(unknownWithWide), 1440, 0...0.15), 0, "unknown variant falls back to wide dialog margins at 1440")
        XCTAssertEqual(try drawn(.modal(unknownWithWide), 1440, 0.85...1), 0, "unknown variant falls back to wide dialog trailing margin at 1440")
        XCTAssertGreaterThan(try drawn(.modal(unknownWithWide), 1440, 0.25...0.75), 0, "unknown variant wide dialog draws centred at 1440")
    }

    func testAModalsDoneIsMutedWhileOffOrWhileAFieldCheckInsideFails() throws {
        let link = try near(Look(still: true).palette.link)
        let modal = { (off: Bool, value: String) in
            try self.block(
                #"{"type": "modal", "id": "new", "title": "New routine", "done": {"label": "save", "action": "save", "off": \#(off)}, "blocks": [{"type": "form", "id": "f", "fields": [{"type": "text", "name": "title", "label": "Title", "value": "\#(value)", "checks": [{"ok": {"is": {"value": {"get": "title"}, "pattern": "filled"}}, "say": "Enter a title"}]}]}]}"#
            )
        }
        let done = { (b: Block) in try self.pixels(BlocksView(b, source: .core), columns: 0.75...1, link) }
        XCTAssertGreaterThan(try done(modal(false, "Nightly")), try done(modal(true, "Nightly")), "done.off: the done muted")
        XCTAssertLessThan(try done(modal(false, "")), try done(modal(false, "Nightly")), "a failing check inside: the done muted")
        XCTAssertEqual(try done(modal(false, "")), try done(modal(true, "")), "a failing check inside draws as done.off")
    }
}
