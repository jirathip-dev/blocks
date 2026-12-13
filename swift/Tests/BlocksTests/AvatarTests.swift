import Blocks
@testable import BlocksUI
import XCTest

final class AvatarTests: XCTestCase {
    private func figure(_ names: [String], limit: UInt8? = nil, count: UInt32? = nil) -> Blocks.Figure {
        Blocks.Figure(avatars: names.map { Person(name: $0) }, count: count, limit: limit)
    }

    func testAStackShowsUpToItsLimitThenTwoFacesAndAPlusCircle() {
        XCTAssertEqual(figure(["Ana", "Ben"]).stack.faces.map(\.name), ["Ana", "Ben"])
        XCTAssertNil(figure(["Ana", "Ben", "Chai"]).stack.more)
        let six = figure(["Ana", "Ben", "Chai", "Dao", "Eve", "Fah"]).stack
        XCTAssertEqual(six.faces.map(\.name), ["Ana", "Ben"])
        XCTAssertEqual(six.more, 4)
        XCTAssertEqual(figure(["Ana", "Ben"], count: 240).stack.more, 238)
        XCTAssertEqual(figure(["Ana", "Ben", "Chai"], limit: 1).stack.more, 2, "a limit under 2 is 2")
    }

    func testAStackReadsAsOneNameInEnglishAndThai() {
        XCTAssertEqual(figure(["Ana"]).said(), "Ana")
        XCTAssertEqual(figure(["Ana", "Ben"]).said(), "Ana and Ben")
        XCTAssertEqual(figure(["Ana", "Ben", "Chai"]).said(), "Ana, Ben and Chai")
        XCTAssertEqual(figure(["Ana", "Ben", "Chai", "Dao", "Eve", "Fah"]).said(), "Ana, Ben and 4 more")
        XCTAssertEqual(figure(["Ana", "Ben"]).said(thai: true), "Ana และ Ben")
        XCTAssertEqual(figure(["Ana", "Ben", "Chai", "Dao"]).said(thai: true), "Ana, Ben และอีก 2 คน")
    }

    func testAStacksWidthOverlapsEachFaceByAQuarter() {
        XCTAssertEqual(Faces.width(figure(["Ana"]), 36), 36)
        XCTAssertEqual(Faces.width(figure(["Ana", "Ben", "Chai", "Dao"]), 36), 36 + 2 * 27)
        XCTAssertEqual(Faces.width(figure([]), 36), 0)
    }

    @MainActor
    func testAnArrivalPlaysOnceARedrawNeverReplaysItAndClearingItLetsItPlayAgain() {
        let a = Arrivings()
        XCTAssertTrue(a.waiting("s:n:Nori", arriving: true))
        XCTAssertTrue(a.plays("s:n:Nori", arriving: true), "the state is set")
        XCTAssertFalse(a.waiting("s:n:Nori", arriving: true))
        XCTAssertFalse(a.plays("s:n:Nori", arriving: true), "a redraw")
        XCTAssertFalse(a.plays("s:n:Ana", arriving: false), "a settled face")
        XCTAssertFalse(a.plays("s:n:Nori", arriving: false), "cleared")
        XCTAssertTrue(a.plays("s:n:Nori", arriving: true), "set again")
    }
}
