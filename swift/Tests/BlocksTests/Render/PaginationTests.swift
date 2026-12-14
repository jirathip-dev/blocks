import AppKit
import Blocks
@testable import BlocksUI
import Foundation
import SwiftUI
import XCTest

extension RenderTests {
    private func shape(_ page: Int, _ pages: Int) -> String {
        pageWindow(page, pages).map { if case .page(let p) = $0 { "\(p)" } else { "…" } }.joined(separator: " ")
    }

    private func pager(_ json: String) throws -> Pagination {
        guard case .pagination(let p) = try block(json) else { throw XCTSkip("not a pager") }
        return p
    }

    func testThePagerWindowIsTheCratesSevenSlotsAt1And5And20Of20() {
        XCTAssertEqual(shape(1, 5), "1 2 3 4 5")
        XCTAssertEqual(shape(1, 20), "1 2 3 4 5 … 20")
        XCTAssertEqual(shape(4, 20), "1 2 3 4 5 … 20")
        XCTAssertEqual(shape(5, 20), "1 … 4 5 6 … 20")
        XCTAssertEqual(shape(17, 20), "1 … 16 17 18 19 20")
        XCTAssertEqual(shape(20, 20), "1 … 16 17 18 19 20")
        XCTAssertEqual(shape(4, 8), "1 2 3 4 5 … 8")
        XCTAssertEqual(shape(5, 8), "1 … 4 5 6 7 8")
        XCTAssertEqual(shape(9, 0), "1")
        for n in 8..<40 { for p in 1...n { XCTAssertEqual(pageWindow(p, n).count, 7, "\(p) of \(n)") } }
    }

    func testAPagerCountsItsPagesFromTotalAndPostsPageAndPerPageWithItsValues() throws {
        guard case .pagination(let issues) = try fixture("pagination") else { return XCTFail("pagination") }
        XCTAssertEqual(issues.count, 20)
        XCTAssertEqual(issues.range, "81–100 of 384")
        XCTAssertEqual(issues.moved(6).posted, ["page": .number(6), "per_page": .number(20)])
        let resized = issues.moved(1, perPage: 50)
        XCTAssertEqual(resized.posted, ["page": .number(1), "per_page": .number(50)], "a size pick starts at page 1")
        XCTAssertEqual(resized.count, 8)
        let kept = try pager(#"{"type": "pagination", "page": 2, "pages": 9, "action": "go", "values": {"q": "bug"}}"#)
        XCTAssertEqual(kept.moved(3).posted, ["q": .string("bug"), "page": .number(3)], "no per_page without one")
        XCTAssertEqual(kept.moved(40).posted["page"], .number(9), "past the end is the last page")
        XCTAssertEqual(kept.range, "Page 2 of 9")
    }

    func testAPagersTapFillsPageAndPerPage() throws {
        let p = try pager(
            #"{"type": "pagination", "page": 1, "pages": 9, "per_page": 50, "tap": {"url": "/i?page={page}&n={per_page}", "values": {"at": "{page}", "of": ["{per_page}"]}}}"#
        )
        let tap = p.moved(4).filled(try XCTUnwrap(p.tap))
        XCTAssertEqual(tap.url, "/i?page=4&n=50")
        XCTAssertEqual(tap.values, ["at": .string("4"), "of": .array([.string("50")])])
    }

    func testPrevIsOffOnPage1AndTheWideRowLightsTheCurrentPage() throws {
        var palette = Look(still: true).palette
        (palette.foreground, palette.lead) = (palette.red, palette.purple)
        let look = Look(palette: palette, still: true)
        let at = { (page: Int) in
            BlocksView(try self.block(#"{"type": "pagination", "page": \#(page), "pages": 20, "name": "p"}"#), source: .core)
                .environment(\.look, look)
        }
        let ink = try near(palette.foreground)
        XCTAssertEqual(try pixels(at(1), columns: 0...0.15, ink), 0, "prev on page 1 is drawn off")
        XCTAssertGreaterThan(try pixels(at(2), columns: 0...0.15, ink), 0, "prev on page 2 is drawn on")
        let lead = try near(palette.lead)
        XCTAssertGreaterThan(try pixels(at(5), width: 1440, lead), 1000, "the current page's fill")
        XCTAssertEqual(try pixels(at(5), lead), 0, "a phone says Page N of M, no numbers")
    }
}
