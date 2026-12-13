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
}
