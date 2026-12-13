import AppKit
import Blocks
@testable import BlocksUI
import Foundation
import SwiftUI
import XCTest

@MainActor
final class ChatWaveTests: XCTestCase {
    private let root = URL(fileURLWithPath: #filePath).deletingLastPathComponent().appendingPathComponent("../../..")

    private func fixture(_ name: String) throws -> Block {
        try JSONDecoder().decode(Block.self, from: Data(contentsOf: root.appendingPathComponent("fixtures/blocks/\(name).json")))
    }

    private func message(_ name: String) throws -> Blocks.Message {
        guard case .message(let m) = try fixture(name) else { throw XCTSkip("not a message") }
        return m
    }

    private func tokens() throws -> Tokens {
        guard case .tokens(let t) = try fixture("tokens") else { throw XCTSkip("not tokens") }
        return t
    }

    private func height(_ view: some View, width: CGFloat = 390) -> CGFloat {
        NSHostingView(rootView: view.frame(width: width).environment(\.look, Look(still: true))).fittingSize.height
    }

    private func pixels(_ view: some View, _ colour: Color) throws -> Int {
        let host = NSHostingView(rootView: view.frame(width: 390).environment(\.look, Look(still: true)))
        host.frame.size = host.fittingSize
        host.layout()
        let rep = try XCTUnwrap(host.bitmapImageRepForCachingDisplay(in: host.bounds))
        host.cacheDisplay(in: host.bounds, to: rep)
        let want = try XCTUnwrap(NSColor(colour).usingColorSpace(.sRGB))
        let rgb = [want.redComponent, want.greenComponent, want.blueComponent].map { Int($0 * 255) }
        var n = 0
        for x in 0..<rep.pixelsWide {
            for y in 0..<rep.pixelsHigh {
                guard let c = rep.colorAt(x: x, y: y)?.usingColorSpace(.sRGB), c.alphaComponent > 0.8 else { continue }
                let got = [c.redComponent, c.greenComponent, c.blueComponent].map { Int($0 * 255) }
                if zip(got, rgb).allSatisfy({ abs($0 - $1) < 12 }) { n += 1 }
            }
        }
        return n
    }

    func testTheHueIsTheCratesSlotUnlessColorIsSet() {
        XCTAssertEqual(Hue.slot("Mira"), 9)
        XCTAssertEqual(Hue.slot("Kit"), 8)
        XCTAssertEqual(Hue.slot("Zoë"), 4)
        XCTAssertEqual(Hue.slot("🙂"), 10)
        XCTAssertEqual(Hue.slot(""), 0)
        let p = Palette.defaultLight
        XCTAssertEqual(Hue.of("Mira", nil, p), p.series(9))
        XCTAssertEqual(Hue.of("Mira", .int(2), p), p.series(2))
        XCTAssertEqual(Hue.of("Mira", .seriesHue(.teal), p), p.series(1))
    }

    func testAChipTapFlipsMineAndMovesTheCountAndAPickOfMineSendsNothing() throws {
        var r = Reacting(all: try message("message-reactions").reactions ?? [])
        XCTAssertEqual(r.tap("👍"), ["emoji": .string("👍"), "on": .bool(false)])
        XCTAssertEqual(r.shown.first, Reaction(count: 2, emoji: "👍", mine: false))
        XCTAssertEqual(r.tap("👀"), ["emoji": .string("👀"), "on": .bool(true)])
        XCTAssertEqual(r.tap("👀"), ["emoji": .string("👀"), "on": .bool(false)])
        XCTAssertEqual(r.shown.first { $0.emoji == "👀" }, Reaction(count: 1, emoji: "👀", mine: false))
        XCTAssertEqual(r.pick("🔥"), ["emoji": .string("🔥"), "on": .bool(true)])
        XCTAssertEqual(r.tap("🔥"), ["emoji": .string("🔥"), "on": .bool(false)])
        XCTAssertNil(r.shown.first { $0.emoji == "🔥" }, "a chip at 0 goes")
        XCTAssertEqual(r.pick("🙏"), ["emoji": .string("🙏"), "on": .bool(true)])
        XCTAssertEqual(r.shown.last, Reaction(count: 1, emoji: "🙏", mine: true))
        XCTAssertNil(r.pick("🙏"))
        XCTAssertEqual(r.shown.last?.count, 1)
    }

    func testAChipIsNamedByItsEmojiNameCountAndMineAndCountsShorten() {
        XCTAssertEqual(Reacting.said(Reaction(count: 3, emoji: "👍", mine: true)), "👍 thumbs up, 3, you reacted")
        XCTAssertEqual(Reacting.said(Reaction(count: 2, emoji: "🎉")), "🎉 party popper, 2")
        XCTAssertEqual(Emoji.name("🦀"), "crab")
        XCTAssertEqual(
            [999, 1000, 1234, 9999, 12345].map { Reacting.counted($0) }, ["999", "1k", "1.2k", "9.9k", "12k"])
        XCTAssertEqual(Emoji.found("heart").flatMap { $0.emoji.map(\.emoji) }.first, "🥰")
        XCTAssertEqual(Emoji.groups.first?.name, "Smileys & people")
        XCTAssertTrue(Emoji.found("zzzz").isEmpty)
    }

    func testChipsDrawUnderTheBubbleAndAMessageWithNoneIsShorter() throws {
        let with = try message("message-reactions")
        var without = with
        without.reactions = nil
        without.react = nil
        XCTAssertGreaterThan(height(BlocksView(.message(with), source: .core)), height(BlocksView(.message(without), source: .core)) + 30)
    }

    func testTheGroupLookDrawsTheNameInItsSenderColour() throws {
        let group = try message("message-group")
        let tint = Palette.defaultDark.series(7)
        XCTAssertGreaterThan(try pixels(BlocksView(.message(group), source: .core), tint), 20)
        var plain = group
        plain.look = nil
        XCTAssertEqual(try pixels(BlocksView(.message(plain), source: .core), tint), 0)
    }

    func testADividerIsOneLineWithHairlinesAndItsMenuAddsNoHeight() throws {
        let divider = try message("message-divider")
        var bare = divider
        (bare.menu, bare.tap) = (nil, nil)
        let line = Palette.defaultDark.line
        XCTAssertGreaterThan(try pixels(BlocksView(.message(bare), source: .core), line), 100)
        XCTAssertLessThan(height(BlocksView(.message(bare), source: .core)), 40)
        XCTAssertLessThanOrEqual(height(BlocksView(.message(divider), source: .core)), 60)
    }

    func testActivitySheenSweepsByDefaultAndStopsWhenShimmerIsFalse() throws {
        guard let activity = try message("message-working").activity else { return XCTFail("no activity") }
        XCTAssertFalse(Shimmer(activity: activity).still)
        XCTAssertFalse(Doing(name: "Scout", activity: activity).still)
        var omitted = activity
        omitted.shimmer = nil
        XCTAssertFalse(Shimmer(activity: omitted).still)
        XCTAssertFalse(Doing(name: "Scout", activity: omitted).still)
        var off = activity
        off.shimmer = false
        XCTAssertTrue(Shimmer(activity: off).still)
        XCTAssertTrue(Doing(name: "Scout", activity: off).still)
    }

    func testTheBarFiltersRowsByTextAndLeavesOutThePicked() throws {
        let t = try tokens()
        var bar = ToBar(tokens: t.tokens, query: t.query ?? "", rows: t.rows)
        XCTAssertEqual(bar.shown.map(ToBar.id), ["kit", "kira", "kiko"])
        bar.query = "REVIEW"
        XCTAssertEqual(bar.shown.map(ToBar.id), ["kira"])
        bar.query = "zz"
        XCTAssertEqual(bar.shown.map(ToBar.id), [])
        bar.query = "ki"
        let kira = try XCTUnwrap(bar.shown.dropFirst().first)
        XCTAssertEqual(
            bar.pick(kira),
            ["tokens": .array(["mira", "scout", "kira"].map(JSONValue.string)), "picked": .string("kira")])
        XCTAssertEqual(bar.query, "")
        XCTAssertEqual(bar.shown.map(ToBar.id), ["kit", "kiko"])
    }

    func testXRemovesItsTokenAndBackspaceTheLast() throws {
        let t = try tokens()
        var bar = ToBar(tokens: t.tokens, query: "", rows: t.rows)
        let x = try XCTUnwrap(bar.remove("mira"))
        XCTAssertEqual(x.name, "Mira")
        XCTAssertEqual(x.values, ["tokens": .array([.string("scout")]), "removed": .string("mira")])
        XCTAssertEqual(bar.remove()?.values, ["tokens": .array([]), "removed": .string("scout")])
        XCTAssertNil(bar.remove())
    }

    func testTheListOpensUnderTheBarWhileThereIsText() throws {
        let t = try tokens()
        var closed = t
        closed.query = nil
        XCTAssertGreaterThan(height(BlocksView(.tokens(t), source: .core)), height(BlocksView(.tokens(closed), source: .core)) + 100)
        var none = t
        none.query = "zz"
        XCTAssertGreaterThan(height(BlocksView(.tokens(none), source: .core)), height(BlocksView(.tokens(closed), source: .core)) + 30)
    }
}
