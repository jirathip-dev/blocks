import Blocks
@testable import BlocksUI
import Foundation
import XCTest

final class ComposerTests: XCTestCase {
    @MainActor func testAFailedSendRepeatsItsNonceAndTheNextSendGetsAFreshOne() throws {
        var outbox = Outbox()
        let first = outbox.values("hi", picks: ["model": .string("m1")], q: nil)
        guard case .string(let a) = first["nonce"] else { return XCTFail("a send without a nonce: \(first)") }
        XCTAssertNotNil(UUID(uuidString: a))
        XCTAssertEqual(first.filter { $0.key != "nonce" }, ["model": .string("m1"), "text": .string("hi")])
        outbox.settle(false)
        XCTAssertEqual(outbox.values("hi", picks: ["model": .string("m1")], q: nil)["nonce"], .string(a))
        outbox.settle(true)
        let next = outbox.values("hi", picks: ["model": .string("m1")], q: nil)
        guard case .string(let b) = next["nonce"] else { return XCTFail("a send without a nonce") }
        XCTAssertNotEqual(a, b)
        outbox.settle(false)
        outbox.edited()
        XCTAssertNotEqual(outbox.values("hi!", picks: [:], q: nil)["nonce"], .string(b))
    }

    @MainActor func testAQueueCarriesANonceWithItsQ() throws {
        var outbox = Outbox()
        let queued = outbox.values("later", picks: [:], q: 2)
        XCTAssertEqual(queued["q"], .number(2))
        guard case .string(let c) = queued["nonce"] else { return XCTFail("a queue without a nonce") }
        XCTAssertNotNil(UUID(uuidString: c))
    }

    func testThePillsLastButtonIsCallWhileTheFieldIsEmptyAndSendOnceTextIsTyped() {
        let b = Composer(action: "say", acts: ["call": "ring", "mic": "dictate"], look: .pill)
        let empty = PillGo(b, draft: "  \n")
        XCTAssertEqual([empty.said, empty.action], ["Call", "ring"])
        let typed = PillGo(b, draft: "hi")
        XCTAssertEqual([typed.said, typed.action], ["Send", "say"])
        let none = PillGo(Composer(action: "say", look: .pill), draft: "")
        XCTAssertEqual([none.said, none.action], ["Send", "say"])
    }

    func testStillThePillSwapsCallAndSendAtFullSizeAndOnlyFadesTheMenu() {
        let moving = PillMotion(still: false), still = PillMotion(still: true)
        XCTAssertEqual([moving.shrunk, moving.seed], [0.6, 0.4])
        XCTAssertEqual([still.shrunk, still.seed], [1, 1])
    }

    func testACaretTakesItsThreadsSeriesColourInEachPaletteAndNoneKeepsTheTheme() {
        let teal = Composer(action: "say", caret: .seriesHue(.teal)).caret
        let rose = Composer(action: "say", caret: .int(19)).caret
        XCTAssertNil(Composer(action: "say").caret)
        for p in [Palette.defaultLight, Palette.defaultDark] {
            XCTAssertEqual(teal.flatMap(p.series), p.series(1))
            XCTAssertEqual(rose.flatMap(p.series), p.series(7))
            XCTAssertNotEqual(teal.flatMap(p.series), rose.flatMap(p.series))
        }
        XCTAssertNotEqual(teal.flatMap(Palette.defaultLight.series), teal.flatMap(Palette.defaultDark.series))
    }
}
