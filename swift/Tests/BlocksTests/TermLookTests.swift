import Blocks
@testable import BlocksUI
import Foundation
import SwiftUI
import XCTest

final class TermLookTests: XCTestCase {
    func testCtrlLatchesForTheNextKeyOnlyAndASecondCtrlLetsGo() {
        var latch = KeyLatch()
        XCTAssertNil(latch.tap("ctrl"))
        XCTAssertTrue(latch.ctrl)
        XCTAssertEqual(latch.tap("left"), ["key": .string("left"), "ctrl": .bool(true)])
        XCTAssertFalse(latch.ctrl)
        XCTAssertEqual(latch.tap("tab"), ["key": .string("tab"), "ctrl": .bool(false)])
        XCTAssertNil(latch.tap("ctrl"))
        XCTAssertNil(latch.tap("ctrl"))
        XCTAssertEqual(latch.tap("~"), ["key": .string("~"), "ctrl": .bool(false)])
        XCTAssertEqual(KeyLatch.keys.map(\.label), ["esc", "tab", "ctrl", "←", "↑", "↓", "→", "/", "|", "~", "-"])
    }

    func testEachFaceHasItsLoopsAndANamePicksTheSameFaceTheWebDoes() {
        XCTAssertEqual(Mask.all.map { $0.frames("idle").first }, ["(°v°)", "|owo|", "<0_0>", "/o-o\\", "[o_o]", "d·_·b", "{•.•}", "=o.o="])
        XCTAssertEqual(Mask.of(nil, seed: "runner").frames("working").count, 8)
        XCTAssertEqual(Mask.of("zap", seed: "anyone").name, "zap")
        XCTAssertEqual(Mask.loop("merged"), "done")
        XCTAssertEqual(Mask.loop("asleep"), "idle")
        XCTAssertEqual(["caret", "runner", "Scout"].map { Mask.of(nil, seed: $0).name }, ["kook", "tin", "dj"])
    }

    func testALoopPlaysEachFrameForItsHoldAndAPhaseShiftsIt() {
        XCTAssertEqual([0, 0.115, 0.125, 0.5].map { Looped<EmptyView>.frame([110, 10], at: $0, 0) }, [0, 1, 0, 0])
        XCTAssertEqual(Looped<EmptyView>.frame([500, 500], at: 0, 0.5), 1)
    }
}
