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

extension RenderTests {
    func testAToneFillsAPickedChipAndRingsAnUnpickedOneAndAnUntonedChipDrawsNoTone() throws {
        let palette = Look(still: true).palette
        let phases = BlocksView(try fixture("choice-phases"), source: .core)
        let (green, red) = (try pixels(phases, width: 1440, try near(palette.green)), try pixels(phases, width: 1440, try near(palette.red)))
        XCTAssertGreaterThan(red, 0, "Lost, not picked, is ringed in its tone")
        XCTAssertGreaterThan(green, red * 3, "Job, picked, is filled in its tone")
        XCTAssertEqual(try pixels(BlocksView(try fixture("choice-chips"), source: .core), width: 1440, try near(palette.green)), 0)
    }

    func testATabWithActsIsA44PointTargetRowAndAPlainChipRowIsNot() throws {
        XCTAssertGreaterThanOrEqual(height(BlocksView(try fixture("choice-tabs"), source: .core)), 44)
        XCTAssertLessThan(height(BlocksView(try fixture("choice-chips"), source: .core)), 44)
    }
}
