import AppKit
import Blocks
@testable import BlocksUI
import Foundation
import SwiftUI
import XCTest

extension RenderTests {
    private func tracker(_ items: [StepsTick], compact: Bool? = nil) -> Block {
        .steps(Steps(compact: compact, items: items, style: .ticks))
    }

    func testATrackerIsAGroupUntilAnItemHasATapThenEachTapIsAFullHeightButton() throws {
        guard case .steps(let uptime) = try fixture("steps-uptime"), case .steps(let runs) = try fixture("steps-gates") else {
            return XCTFail("ticks fixtures")
        }
        XCTAssertFalse(uptime.tappable)
        XCTAssertTrue(runs.tappable)
        let plain = (0..<8).map { StepsTick(label: "Run \($0)", tone: .ok) }
        let tapped = plain.map { StepsTick(label: $0.label, tap: Tap(open: "x"), tone: $0.tone) }
        XCTAssertGreaterThanOrEqual(height(BlocksView(tracker(tapped), source: .core)) - height(BlocksView(tracker(plain), source: .core)), 20)
        XCTAssertEqual(StepsTick(label: "Day 3", meta: "Outage").reading, "Day 3 · Outage")
        XCTAssertEqual(StepsTick(label: "Day 3", meta: "").reading, "Day 3")
    }

    func testATrackerFillsByToneLeavesMuteHollowAndSaysItsEmptyTextUnlessCompact() throws {
        let green = try near(Look(still: true).palette.green)
        let ok = try pixels(BlocksView(tracker([StepsTick(label: "a", tone: .ok)]), source: .core), green)
        let idle = try pixels(BlocksView(tracker([StepsTick(label: "a", tone: .idle)]), source: .core), green)
        XCTAssertGreaterThan(ok, 1000)
        XCTAssertEqual(idle, 0)
        XCTAssertGreaterThan(height(BlocksView(tracker([]), source: .core)), 20, "No status history")
        XCTAssertEqual(height(BlocksView(tracker([], compact: true), source: .core)), 0)
    }
}
