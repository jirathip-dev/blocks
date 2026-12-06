import Blocks
import BlocksUI
import Foundation
import SwiftUI
import XCTest

extension RenderTests {
    func testAChoiceWithPicturesIsAGridOfTilesAndOnlyTheSelectedTileIsFilledInTheLinkTone() throws {
        let link = try near(Look(still: true).palette.link)
        func filled(_ selected: String, _ tile: Int) throws -> Int {
            var json = try JSONSerialization.jsonObject(
                with: Data(contentsOf: root.appendingPathComponent("fixtures/blocks/choice-icon.json"))) as? [String: Any]
            json?["selected"] = selected
            let data = try JSONSerialization.data(withJSONObject: json ?? [:])
            let view = BlocksView(try JSONDecoder().decode(Block.self, from: data), source: .core)
            let lo = Double(tile) / 4
            return try pixels(view, columns: lo...(lo + 0.25), link)
        }
        let (dark, first) = (try filled("dark", 1), try filled("dark", 0))
        XCTAssertGreaterThan(dark, first * 2, "the selected tile, second in the row, is filled; the first is not")
        let (moved, left) = (try filled("default", 0), try filled("default", 1))
        XCTAssertGreaterThan(moved, left * 2, "the mark moves with the screen's selected")
    }
}
