import Blocks
import BlocksSnapshot
import BlocksUI
import Foundation
import XCTest

@MainActor
final class StatTests: XCTestCase {
    private let queue = [
        ("queued", "4"), ("working", "7"), ("review", "12"), ("fixing", "3"),
        ("ready", "1"), ("blocked", "2"), ("merged", "128"), ("needs you", "0"),
    ]

    private func stat(_ items: ArraySlice<(String, String)>) throws -> Block {
        let tiles = items.map { #"{"label": "\#($0.0)", "value": "\#($0.1)"}"# }.joined(separator: ", ")
        return try JSONDecoder().decode(Block.self, from: Data(#"{"type": "stat", "id": "q", "items": [\#(tiles)]}"#.utf8))
    }

    private func drawn(_ items: ArraySlice<(String, String)>, at width: CGFloat) throws -> (height: CGFloat, seen: [Seen]) {
        let run = try Snapshot(try stat(items), size: CGSize(width: width, height: 844)).run([], name: "q", check: true)
        XCTAssertEqual(run.faults, [], "\(width)")
        let rect = try XCTUnwrap(run.trees["q"]?.rect)
        return (CGFloat(rect[3]), run.seen)
    }

    func testEightTilesFlowToAGridOfOneLineTilesAtPhoneWidths() throws {
        let seam = Tiles.default.seam
        for (width, columns) in [(390.0, 4), (320.0, 3)] {
            let tile = try drawn(queue.prefix(1), at: width).height
            let grid = try drawn(queue[...], at: width)
            let rows = CGFloat((queue.count + columns - 1) / columns)
            XCTAssertEqual(grid.height, rows * tile + (rows - 1) * seam, accuracy: 1, "\(width) pt")
            XCTAssertEqual(grid.seen.filter { $0.rule == "render/truncated" }.map(\.at), [], "\(width) pt")
        }
    }

    func testFourTilesThatFitAWideRowStayOnOneRow() throws {
        let tile = try drawn(queue.prefix(1), at: 1440).height
        XCTAssertEqual(try drawn(queue.prefix(4), at: 1440).height, tile, accuracy: 0.5)
    }
}
