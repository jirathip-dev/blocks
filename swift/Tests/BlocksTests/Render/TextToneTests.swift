import Blocks
import BlocksUI
import SwiftUI
import XCTest

extension RenderTests {
    func testATextBlockDrawsInItsToneAndWithNoToneInThePlainColour() throws {
        let palette = Look(still: true).palette
        let text = { (tone: String) in
            #"{"type": "text", "id": "t", "markdown": "**WARNING MMMM WWWW**"\#(tone)}"#
        }
        let warn = BlocksView(try block(text(#", "tone": "warn""#)), source: .core)
        let bad = BlocksView(try block(text(#", "tone": "bad""#)), source: .core)
        let plain = BlocksView(try block(text("")), source: .core)
        XCTAssertGreaterThan(try pixels(warn, try near(palette.amber)), 0)
        XCTAssertGreaterThan(try pixels(bad, try near(palette.red)), 0)
        XCTAssertEqual(try pixels(plain, try near(palette.amber)), 0)
        XCTAssertGreaterThan(try pixels(plain, try near(palette.foreground)), 0)
    }
}
