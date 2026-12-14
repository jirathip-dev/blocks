import AppKit
import Blocks
@testable import BlocksUI
import Foundation
import SwiftUI
import XCTest

extension RenderTests {
    private func trail(_ n: Int, most: UInt8? = nil, taps: Bool = true) -> Nav {
        let items = (0..<n).map { NavCrumb(label: "L\($0)", tap: taps ? Tap(open: "l\($0)") : nil) }
        return Nav(groups: [], items: items, label: "Trail", max_visible: most, variant: .trail)
    }

    func testATrailPastMaxVisibleKeepsTheRootAndTheLastTwoAndFoldsTheMiddle() {
        XCTAssertEqual(trail(4).folds.shown, [0, 1, 2, 3])
        XCTAssertEqual(trail(4).folds.folded, [])
        XCTAssertEqual(trail(10).folds.shown, [0, nil, 8, 9])
        XCTAssertEqual(trail(10).folds.folded, Array(1...7))
        XCTAssertEqual(trail(10, most: 2).folds.shown, [0, nil, 9], "max 2 keeps only the last")
        XCTAssertEqual(trail(10, most: 2).folds.folded, Array(1...8))
        XCTAssertEqual(trail(6, most: 6).folds.folded, [])
    }

    func testTheBackButtonGoesToTheNearestTappableAncestor() throws {
        var t = trail(4)
        t.items?[2].tap = nil
        XCTAssertEqual(t.back?.label, "L1")
        XCTAssertNil(trail(1).back)
        XCTAssertNil(trail(3, taps: false).back)
    }

    func testAPhoneDrawsTheBackLinkAndAOneLevelTrailDrawsNoLink() throws {
        var palette = Look(still: true).palette
        palette.link = palette.purple
        let look = Look(palette: palette, still: true)
        let link = try near(palette.link)
        let view = { (b: Nav) in BlocksView(.nav(b), source: .core).environment(\.look, look) }
        let drawn = { (b: Nav) in try self.pixels(view(b), link) }
        let (back, one) = (try drawn(trail(6)), try drawn(trail(1)))
        XCTAssertGreaterThan(back, 0, "‹ L4")
        XCTAssertEqual(one, 0, "a one-level trail is the current level only")
        let wide = try pixels(view(trail(10)), width: 1440, link)
        let shortWide = try pixels(view(trail(10, most: 2)), width: 1440, link)
        XCTAssertGreaterThan(wide, shortWide, "max 2 folds the parent link too")
    }
}
