import AppKit
import Blocks
import BlocksSnapshot
@testable import BlocksUI
import Foundation
import SwiftUI
import XCTest

@MainActor
final class TimelineFoldTests: XCTestCase {
    private let fixtures = URL(fileURLWithPath: #filePath).deletingLastPathComponent()
        .appendingPathComponent("../../../fixtures")

    private func load<T: Decodable>(_ type: T.Type, _ path: String) throws -> T {
        try JSONDecoder().decode(type, from: Data(contentsOf: fixtures.appendingPathComponent(path)))
    }

    func testFoldTimelineDecodesRulesAndSeedsFoldOneState() throws {
        let block = try load(Block.self, "blocks/timeline-fold.json")
        guard case .timeline(let timeline) = block else { return XCTFail("expected timeline") }
        XCTAssertEqual(timeline.fold, .one)
        XCTAssertEqual(timeline.tracks.count, 3)
        XCTAssertEqual(timeline.tracks[0].children?.count, 2)
        XCTAssertEqual(timeline.tracks[1].children?.count, 3)
        XCTAssertEqual(timeline.tracks[1].fold?.open, true)
        XCTAssertEqual(timeline.tracks[1].actions?.count, 5)
        XCTAssertEqual(timeline.tracks[1].flags?.count, 2)

        let state = try Behaviour.state(JSONValue(block))
        XCTAssertEqual(state["fold"], .string("j2"))

        var closed = timeline
        closed.tracks[1].fold = nil
        let closedState = try Behaviour.state(JSONValue(Block.timeline(closed)))
        XCTAssertEqual(closedState["fold"], .null)

        XCTAssertEqual(timeline.word(.bar("f21", .body)), .move)
        XCTAssertEqual(timeline.word(.bar("f21", .end)), .stretch)
        XCTAssertEqual(timeline.word(.bar("f23", .body)), .move)
        XCTAssertNil(timeline.word(.bar("f23", .end)))
        XCTAssertEqual(timeline.word(.row("j2-crew")), .draw)
        XCTAssertNil(timeline.word(.row("j2-del")))
        XCTAssertNil(timeline.word(.bar("f20", .body)))
    }

    func testFoldTimelineDrawsCleanlyAtNarrowAndWideInSnapshot() throws {
        let block = try load(Block.self, "blocks/timeline-fold.json")
        let expect = try load(TreeNode.self, "trees/swift/timeline-fold.json")
        for size in [CGSize(width: 390, height: 844), CGSize(width: 1440, height: 900)] {
            let run = try Snapshot(block, size: size).run([], name: "timeline-fold", expect: expect, check: true)
            XCTAssertEqual(run.faults, [], "timeline-fold \(size)")
        }

        guard case .timeline(let timeline) = block else { return XCTFail("expected timeline") }
        var collapsed = timeline
        collapsed.tracks[1].fold = nil
        for width: CGFloat in [1440, 390] {
            let openH = NSHostingView(
                rootView: BlocksView(.timeline(timeline), source: .core).frame(width: width).environment(\.look, Look(still: true))
            ).fittingSize.height
            let closedH = NSHostingView(
                rootView: BlocksView(.timeline(collapsed), source: .core).frame(width: width).environment(\.look, Look(still: true))
            ).fittingSize.height
            XCTAssertGreaterThan(openH, closedH + 80, "open parent with 3 children taller than collapsed at \(width)")
        }
    }

    func testWideActionsHideWithoutHoverOrFocusAndMetaHeightWrapsTextAndChildren() {
        #if !os(iOS)
            XCTAssertFalse(trackShowsActions(hasActions: true, wide: true, hovered: false, focused: false))
            XCTAssertTrue(trackShowsActions(hasActions: true, wide: true, hovered: true, focused: false))
            XCTAssertTrue(trackShowsActions(hasActions: true, wide: true, hovered: false, focused: true))
            XCTAssertTrue(trackShowsActions(hasActions: true, wide: false, hovered: false, focused: false))
            XCTAssertFalse(trackShowsActions(hasActions: false, wide: false, hovered: true, focused: true))
        #endif

        let iconActs = (0..<5).map { i in Act(action: "a\(i)", icon: "user", label: "A\(i)") }
        let textActs = (0..<4).map { i in Act(action: "t\(i)", label: "Assign crew \(i)") }
        let iconRow = TimeRow(actions: iconActs, bars: [], id: "r1", title: "Job")
        let textRow = TimeRow(actions: textActs, bars: [], id: "r2", title: "Job")
        XCTAssertGreaterThan(trackMetaHeight(textRow, wide: true, depth: 0), trackMetaHeight(iconRow, wide: true, depth: 0))
        XCTAssertGreaterThan(trackMetaHeight(iconRow, wide: true, depth: 1), trackMetaHeight(iconRow, wide: true, depth: 0))
    }
}
