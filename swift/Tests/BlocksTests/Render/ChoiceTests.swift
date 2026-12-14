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

extension RenderTests {
    private func tall(_ block: Block, _ width: CGFloat) -> CGFloat {
        NSHostingView(rootView: BlocksView(block, source: .core).frame(width: width).environment(\.look, Look(still: true)))
            .fittingSize.height
    }

    private func edited(_ name: String, _ change: (inout [String: Any]) -> Void) throws -> Block {
        var json = try XCTUnwrap(
            JSONSerialization.jsonObject(with: Data(contentsOf: root.appendingPathComponent("fixtures/\(name).json")))
                as? [String: Any])
        change(&json)
        return try JSONDecoder().decode(Block.self, from: JSONSerialization.data(withJSONObject: json))
    }

    func testCardsStackInOneColumnOnAPhoneAndShareARowWide() throws {
        let cards = try fixture("choice-cards")
        XCTAssertGreaterThan(tall(cards, 390), tall(cards, 1440) * 1.5, "three cards stack at 390 and share one row at 1440")
    }

    func testOnlyThePickedCardIsRingedInTheLinkTone() throws {
        let link = try near(Look(still: true).palette.link)
        func ringed(_ selected: String, _ card: Int) throws -> Int {
            let b = try edited("blocks/choice-cards") { $0["selected"] = selected }
            let lo = Double(card) / 3
            return try pixels(BlocksView(b, source: .core), width: 1440, columns: lo...(lo + 1 / 3), link)
        }
        XCTAssertGreaterThan(try ringed("refactor", 1), try ringed("refactor", 0) * 2, "the picked card, second, is ringed")
        XCTAssertGreaterThan(try ringed("patch", 0), try ringed("patch", 1) * 2, "the ring moves with the screen's selected")
    }

    func testFollowUpPromptsWrapUnlessAcrossKeepsThemOnOneLine() throws {
        let wraps = try edited("stress/choice-follow-up-many") { $0["across"] = false }
        let across = try edited("stress/choice-follow-up-many") { $0["across"] = true }
        let one = tall(try fixture("choice-follow-up"), 390)
        XCTAssertGreaterThan(one, 0)
        XCTAssertLessThanOrEqual(tall(across, 390), one + 1, "across keeps 200 prompts on one scrolling line")
        XCTAssertGreaterThan(tall(wraps, 390), one * 4, "without across the prompts wrap onto many lines")
    }
}
