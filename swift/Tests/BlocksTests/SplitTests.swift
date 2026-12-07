import Blocks
@testable import BlocksUI
import Foundation
import SwiftUI
import XCTest

final class SplitTests: XCTestCase {
    private func nav(home: String?) throws -> LayoutNode<LayoutPlace> {
        let config = home.map { #", "config": {"home": "\#($0)", "thread": "threads"}"# } ?? ""
        let json = #"""
            {"format": 1, "root": {"type": "nav"\#(config), "slots": {
                "side": [{"type": "sidebar", "place": {"wide": "column", "compact": "menu"}}],
                "main": [
                    {"type": "screen", "id": "issues", "source": "core", "path": "/screens/issues"},
                    {"type": "screen", "id": "inbox", "source": "core", "path": "/screens/inbox"},
                    {"type": "screen", "id": "gone", "source": "core", "path": "/screens/gone", "place": "hidden"}],
                "detail": [{"type": "screen", "id": "detail", "source": "core", "path": "/screens/detail",
                    "place": {"wide": "panel", "compact": "push"}}]}}}
            """#
        return try Blocks.Layout(json: Data(json.utf8), contract: cooeeContract).resolved(for: .wide)
    }

    func testNoHashOrANodeNoSlotHoldsIsConfigHomeAndAHashKeepsItsRestQueryAndDetail() throws {
        let n = try nav(home: "inbox")
        XCTAssertEqual(SplitNav<EmptyView>.route("", in: n), Route(node: "inbox"))
        XCTAssertEqual(SplitNav<EmptyView>.route("#nope/x~d", in: n), Route(node: "inbox"))
        XCTAssertEqual(SplitNav<EmptyView>.route("#gone", in: n), Route(node: "inbox"), "a hidden node is no route")
        XCTAssertEqual(
            SplitNav<EmptyView>.route("#issues/open?sort=new~/screens/issue?id=52", in: n),
            Route(node: "issues", rest: "open", query: "sort=new", detail: "/screens/issue?id=52"))
        XCTAssertEqual(SplitNav<EmptyView>.route("issues", in: n), Route(node: "issues"), "a bare node id")
        XCTAssertEqual(SplitNav<EmptyView>.route("", in: try nav(home: nil)), Route(node: "issues"))
    }
}
