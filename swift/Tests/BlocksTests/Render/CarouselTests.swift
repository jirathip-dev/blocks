import Blocks
import BlocksSnapshot
@testable import BlocksUI
import Foundation
import AppKit
import SwiftUI
import XCTest

extension RenderTests {
    private func carousel(_ name: String = "carousel") throws -> Carousel {
        guard case .carousel(let c) = try fixture(name) else { throw XCTSkip("the \(name) fixture is no carousel") }
        return c
    }

    private func cited() throws -> Blocks.Message {
        guard case .message(let m) = try fixture("message-cited") else { throw XCTSkip("message-cited is no message") }
        return m
    }

    private func sources() throws -> Blocks.List {
        for case .section(let s) in try cited().blocks ?? [] {
            for case .list(let l) in s.blocks ?? [] { return l }
        }
        throw XCTSkip("message-cited holds no sources list")
    }

    private func answer() throws -> Blocks.Text {
        for case .text(let t) in try cited().blocks ?? [] { return t }
        throw XCTSkip("message-cited holds no text")
    }

    func testEachCarouselFixtureDrawsTheSwiftTreeWithItsLabelAndEverySlide() throws {
        let expect = try JSONDecoder().decode(
            TreeNode.self, from: Data(contentsOf: root.appendingPathComponent("fixtures/trees/swift/carousel.json")))
        let run = try Snapshot(try fixture("carousel")).run([], name: "carousel", expect: expect, check: true)
        XCTAssertEqual(run.faults, [])
        let tree = try XCTUnwrap(run.trees["carousel"])
        XCTAssertEqual(tree.kind, "carousel")
        XCTAssertEqual(tree.name, "Regional deployments")
        XCTAssertEqual(tree.children.compactMap(\.id), ["eu-west", "us-east", "ap-south", "carousel-note"], "off-screen slides are drawn too")
        var c = try carousel()
        c.label = nil
        XCTAssertEqual(try XCTUnwrap(Snapshot(.carousel(c)).run([]).trees["shot"]).name, "regions", "no label: its id")
        c.id = nil
        XCTAssertEqual(try XCTUnwrap(Snapshot(.carousel(c)).run([]).trees["shot"]).name, "carousel", "no label, no id: its kind")
    }

    func testACarouselShowsNoIndicatorUnderTwoSlidesDotsUpToEightAndACounterPast() throws {
        var c = try carousel()
        let slide = c.blocks[0]
        c.indicators = nil
        c.blocks = [slide]
        XCTAssertEqual(c.indicator, .none)
        c.blocks = Array(repeating: slide, count: 3)
        XCTAssertEqual(c.indicator, .dots)
        let dots = height(BlocksView(.carousel(c), source: .core))
        c.blocks = Array(repeating: slide, count: 9)
        XCTAssertEqual(c.indicator, .counter)
        c.indicators = .counter
        c.blocks = [slide, slide]
        XCTAssertEqual(c.indicator, .counter)
        c.indicators = CarouselIndicator.none
        XCTAssertEqual(c.indicator, .none)
        c.blocks = Array(repeating: slide, count: 3)
        XCTAssertLessThan(height(BlocksView(.carousel(c), source: .core)), dots, "no indicator row")
    }

    func testAnEmptyCarouselDrawsItsEmptyTextElseNoItems() throws {
        var c = try carousel()
        c.blocks = []
        c.label = nil
        c.empty = "No regions yet"
        let one = height(BlocksView(.carousel(c), source: .core))
        XCTAssertGreaterThan(one, 0)
        c.empty = String(repeating: "No regions are deployed yet ", count: 6)
        XCTAssertGreaterThan(height(BlocksView(.carousel(c), source: .core)), one, "its own empty text wraps")
        c.empty = nil
        let fallback = height(BlocksView(.carousel(c), source: .core))
        c.empty = "No items"
        XCTAssertEqual(height(BlocksView(.carousel(c), source: .core)), fallback)
    }

    func testASourcesListReportsEachRowAsALinkAndDrawsItsOwnLayout() throws {
        let l = try sources()
        let tree = try XCTUnwrap(Snapshot(.list(l)).run([]).trees["shot"])
        XCTAssertEqual(tree.children.map(\.name), ["Prose rhythm", "Line-box-neutral caret", "Trace source steps"])
        XCTAssertEqual(tree.children.map(\.role), ["link", "link", "link"])
        var plain = l
        plain.style = nil
        XCTAssertNotEqual(height(BlocksView(.list(l), source: .core)), height(BlocksView(.list(plain), source: .core)))
        var bare = l
        bare.rows = l.rows.map { guard case .row(var r) = $0 else { return $0 }; r.subtitle = nil; return .row(r) }
        XCTAssertGreaterThan(height(BlocksView(.list(l), source: .core)), height(BlocksView(.list(bare), source: .core)), "each subtitle is drawn")
    }

    func testACitePillIsSpokenAsItsSourceDrawsABadgeAndKeepsTheLineHeight() throws {
        let t = try answer()
        var bare = t
        bare.parts = t.parts?.map { part in
            guard case .para(var p) = part else { return part }
            p.spans = p.spans.map { var s = $0; s.cite = nil; return s }
            return .para(p)
        }
        let edge = try near(Look(still: true).palette.edge)
        XCTAssertGreaterThan(
            try pixels(BlocksView(.text(t), source: .core), edge), try pixels(BlocksView(.text(bare), source: .core), edge) + 20)
        XCTAssertEqual(height(BlocksView(.text(t), source: .core)), height(BlocksView(.text(bare), source: .core)))
        XCTAssertEqual(CitePills.label(3), "Source 3")
        XCTAssertEqual(CitePills.link(2, sources: t.sources)?.absoluteString, "#cited-sources-2")
        XCTAssertNil(CitePills.link(2, sources: nil), "no sources list: the pill is unlinked")
    }
}
