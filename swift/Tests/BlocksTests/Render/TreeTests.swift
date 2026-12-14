import Blocks
@testable import BlocksUI
import Foundation
import AppKit
import SwiftUI
import XCTest

extension RenderTests {
    private func tree() throws -> Blocks.Tree {
        guard case .tree(let t) = try fixture("tree") else { throw XCTSkip("the tree fixture is no tree") }
        return t
    }

    private func node(_ nodes: [TreeItem], _ id: String) -> TreeItem? {
        nodes.lazy.compactMap { $0.id == id ? $0 : self.node($0.children ?? [], id) }.first
    }

    func testTreeToggleSendsItsIdAndStateOnlyWithAToggleActionAndOpeningAnEmptyBranchAsksItsFirstPage() throws {
        var t = try tree()
        let desktop = try XCTUnwrap(node(t.nodes, "desktop"))
        XCTAssertEqual(t.toggled(desktop, open: true), [BlockAction(action: "toggle", values: ["id": .string("desktop"), "open": .bool(true)])])
        XCTAssertEqual(t.toggled(desktop, open: false), [BlockAction(action: "toggle", values: ["id": .string("desktop"), "open": .bool(false)])])
        t.toggle = nil
        XCTAssertEqual(t.toggled(desktop, open: true), [], "no toggle: it opens locally and sends nothing")
        let lazy = TreeItem(id: "site", label: "site", more: .page(Page(action: "load", cursor: "c1")))
        XCTAssertEqual(t.toggled(lazy, open: true), [BlockAction(action: "load", values: ["cursor": .string("c1"), "parent": .string("site")])])
        XCTAssertEqual(t.toggled(lazy, open: false), [])
        let kind = try XCTUnwrap(node(t.nodes, "kind"))
        XCTAssertEqual(kind.more?.source(["parent": .string("kind")]).sent(), BlockAction(action: "load", values: ["cursor": .string("kind-2"), "parent": .string("kind")]))
    }

    func testTreeLinesFollowEachBranchsStateAndASearchKeepsOnlyHitsAndTheirAncestors() throws {
        var t = try tree()
        let stored = { (n: TreeItem) in n.expanded ?? false }
        let all = ["crates", "blocks", "src", "kind", "tree-rs", "feed-rs", "list-rs", "kind/more", "lib-rs", "desktop", "workflows", "ci", "release", "readme"]
        XCTAssertEqual(t.lines(stored).map(\.key), all)
        XCTAssertEqual(t.lines { $0.id == "desktop" || stored($0) }.map(\.key), all.prefix(10) + ["desk-lib"] + all.suffix(4))
        XCTAssertEqual(t.lines(stored, q: "feed").map(\.key), ["crates", "blocks", "src", "kind", "feed-rs"])
        XCTAssertEqual(t.lines(stored, q: "LIB").map(\.key), ["crates", "blocks", "src", "lib-rs", "desktop", "desk-lib"], "a collapsed ancestor opens")
        XCTAssertEqual(t.lines(stored, q: "failing").map(\.key), ["workflows", "ci"], "a toned subtitle is searched")
        XCTAssertEqual(t.lines(stored, q: "zzz"), [])
        XCTAssertNil(t.searched("ci"), "no search action: it only filters")
        t.search?.action = "find"
        XCTAssertEqual(t.searched("ci"), BlockAction(action: "find", values: ["q": .string("ci")]))
    }

    func testTreeDrawsItsEmptyTextWhenNothingIsShownAndFillsTheSelectedRow() throws {
        var t = try tree()
        let full = height(BlocksView(.tree(t), source: .core))
        t.search?.value = "zzz"
        let none = height(BlocksView(.tree(t), source: .core))
        XCTAssertGreaterThan(none, 0)
        XCTAssertLessThan(none * 3, full, "only the title, the search and the empty text")
        t.search?.value = nil
        let edge = try near(Look(still: true).palette.edge)
        let picked = try pixels(BlocksView(.tree(t), source: .core), edge)
        t.nodes[0].children?[0].children?[0].children?[0].children?[0].selected = false
        XCTAssertGreaterThan(picked - (try pixels(BlocksView(.tree(t), source: .core), edge)), 1000)
    }
}
