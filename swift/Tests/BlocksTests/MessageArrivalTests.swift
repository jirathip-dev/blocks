import Blocks
@testable import BlocksUI
import Foundation
import XCTest

final class MessageArrivalTests: XCTestCase {
    private func chat(_ ids: [String]) -> JSONValue {
        let said = { (id: String) -> JSONValue in
            .object(["type": .string("message"), "id": .string(id), "role": .string("agent"), "name": .string("Scout")])
        }
        return .object(["type": .string("screen"), "id": .string("s"), "blocks": .array(ids.map(said))])
    }

    func testOnlyAMessageAddedAfterTheFirstDrawArrivesNotTheFirstDrawsNorAScrollBackLoad() {
        let a = Arrivals()
        XCTAssertEqual(Arrivals.messages(chat(["m1", "m2"])), ["m1", "m2"])
        XCTAssertEqual(a.saw(Arrivals.messages(chat(["m1", "m2"]))), [], "the first draw")
        XCTAssertEqual(a.saw(Arrivals.messages(chat(["m1", "m2"]))), [], "a redraw of the same screen")
        XCTAssertEqual(a.saw(Arrivals.messages(chat(["m1", "m2", "m3"]))), ["m3"], "a new message")
        XCTAssertEqual(a.saw(Arrivals.messages(chat(["m0", "m1", "m2", "m3"]))), ["m3"], "a scroll-back load")
        XCTAssertEqual(a.saw(Arrivals.messages(chat(["m0", "m1", "m2"]))), [], "a removed message leaves")
        XCTAssertEqual(a.saw(["m0", "m1", "m2", "m4"], in: "other"), [], "another screen's first draw")
    }

    func testANewMessageRisesFromBelowAndReducedMotionOnlyFadesIt() {
        let moving = MessageMotion(still: false, rise: Tiles.default.rise)
        let still = MessageMotion(still: true, rise: Tiles.default.rise)
        XCTAssertEqual([moving.offset(shown: false), moving.offset(shown: true)], [8, 0])
        XCTAssertEqual([still.offset(shown: false), still.offset(shown: true)], [0, 0])
        XCTAssertEqual([still.opacity(shown: false), still.opacity(shown: true)], [0, 1])
    }
}
