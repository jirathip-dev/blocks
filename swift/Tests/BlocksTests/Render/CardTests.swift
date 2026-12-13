import Blocks
import BlocksSnapshot
import BlocksUI
import Foundation
import AppKit
import SwiftUI
import XCTest

extension RenderTests {
    func testAFoldedCardDrawsItsLineInItsFleetColour() throws {
        let rgb = try XCTUnwrap(NSColor(Look(still: true).palette.amber).usingColorSpace(.sRGB))
        let amber = { (r: UInt8, g: UInt8, b: UInt8, a: UInt8) in
            let want = [rgb.redComponent, rgb.greenComponent, rgb.blueComponent].map { Int($0 * 255) }
            return a > 200 && zip([r, g, b].map(Int.init), want).allSatisfy { abs($0 - $1) < 24 }
        }
        let card = { (color: String) in
            #"{"type": "card", "id": "c", "title": "Deploy", "color": "\#(color)", "fold": {"line": "paused: waiting on the owner"}}"#
        }
        XCTAssertEqual(try pixels(BlocksView(block(card("x")), source: .core), amber), 0)
        XCTAssertGreaterThan(try pixels(BlocksView(block(card("a")), source: .core), amber), 0)
    }
}

extension RenderTests {
    func testAnOpenCardTintsItsAccentWithItsFleetColourUnlessItsKindWins() throws {
        let palette = Look(still: true).palette
        let (purple, amber) = (try near(palette.purple), try near(palette.amber))
        let card = { (color: String, kind: String) in
            #"{"type": "card", "id": "c", "title": "Deploy", "meta": "paused", "color": "\#(color)"\#(kind)}"#
        }
        let p = BlocksView(try block(card("p", "")), source: .core)
        let a = BlocksView(try block(card("a", "")), source: .core)
        XCTAssertGreaterThan(try pixels(p, purple), 0)
        XCTAssertEqual(try pixels(p, amber), 0)
        XCTAssertGreaterThan(try pixels(a, amber), 0)
        XCTAssertEqual(try pixels(a, purple), 0)
        let asked = BlocksView(try block(card("a", #", "kind": "ask""#)), source: .core)
        XCTAssertGreaterThan(try pixels(asked, try near(palette.red)), 0)
        XCTAssertEqual(try pixels(asked, amber), 0)
    }

    func testACardDrawsItsPhaseDotAvatarsWrappingBadgesAndBadToneBorderAndWash() throws {
        let palette = Look(still: true).palette
        let green = try near(palette.green)
        let red = try near(palette.red)
        let washed = { (r: UInt8, g: UInt8, b: UInt8, a: UInt8) in
            a > 200 && Int(r) - Int(g) >= 6 && Int(r) - Int(b) >= 6
        }
        let plain = BlocksView(
            try block(#"{"type": "card", "id": "p", "title": "Deal"}"#),
            source: .core
        )
        let bad = BlocksView(
            try block(#"{"type": "card", "id": "b", "title": "Deal", "tone": "bad"}"#),
            source: .core
        )
        let rich = BlocksView(
            try block(
                #"""
                {
                  "type": "card",
                  "id": "r",
                  "dot": "ok",
                  "title": "ACME",
                  "avatars": ["JK", "AL"],
                  "badges": [
                    {"text": "Quoted", "tone": "info"},
                    {"text": "CR-2611-09", "mono": true},
                    {"text": "SC", "tone": "ok", "glyph": "✓"},
                    {"text": "QU", "tone": "warn", "glyph": "⏳"},
                    {"text": "JO", "tone": "bad", "glyph": "✕"},
                    {"text": "Costing", "glyph": "📄"},
                    {"text": "Technical", "glyph": "🔧"}
                  ]
                }
                """#
            ),
            source: .core
        )
        XCTAssertEqual(try pixels(plain, columns: 0.0...0.15, green), 0)
        XCTAssertGreaterThan(try pixels(rich, columns: 0.0...0.15, green), 15, "dot draws in ok green before title")
        XCTAssertGreaterThan(height(rich), height(plain) + 30, "badges row wraps beneath the title")
        XCTAssertEqual(try pixels(plain, red), 0, "plain card has no red border")
        XCTAssertGreaterThan(try pixels(bad, red), 120, "bad card draws a red border")
        XCTAssertEqual(try pixels(plain, columns: 0.2...0.8, washed), 0, "plain card has no interior danger wash")
        XCTAssertGreaterThan(try pixels(bad, columns: 0.2...0.8, washed), 500, "bad card washes the interior surface")
    }
}

@MainActor
final class CardButtonsAtTests: XCTestCase {
    private func screen(_ buttonsAt: String?) throws -> Block {
        var card: [String: JSONValue] = [
            "type": .string("card"),
            "id": .string("crew"),
            "title": .string("Crew"),
            "buttons": .array([
                .object(["type": .string("button"), "id": .string("planner"), "label": .string("Planner crew"), "action": .string("crew.planner")]),
                .object(["type": .string("button"), "id": .string("team"), "label": .string("Team"), "action": .string("crew.team")]),
                .object(["type": .string("button"), "id": .string("pick"), "label": .string("Pick people"), "action": .string("crew.pick")]),
            ]),
            "blocks": .array([
                .object(["type": .string("row"), "id": .string("m1"), "title": .string("Somchai"), "value": .string("Lead")]),
            ]),
        ]
        if let buttonsAt { card["buttons_at"] = .string(buttonsAt) }
        return try JSONValue.object(["type": .string("screen"), "id": .string("s"), "blocks": .array([.object(card)])]).decode(Block.self)
    }

    private func rect(_ node: TreeNode?, _ id: String) -> [Double]? {
        guard let node else { return nil }
        if node.id == id { return node.rect }
        for child in node.children {
            if let found = rect(child, id) { return found }
        }
        return nil
    }

    func testACardWithButtonsAtHeaderDrawsThemBesideTheTitleWhenWideAndWrapsUnderItAt44PtAt390WhileDefaultStaysInFooter() throws {
        let ids = DrawnIdList(blocks: ["s", "crew", "planner", "team", "pick", "m1"], actions: ["crew.planner", "crew.team", "crew.pick"])
        let tap = Step.tap(StepOn(id: "pick"))

        let wide = try Snapshot(screen("header"), size: CGSize(width: 1440, height: 600)).run([tap], ids: ids, check: true)
        XCTAssertEqual(wide.faults, [])
        XCTAssertEqual(wide.report.sent.map(\.action), ["crew.pick"])
        let wCard = try XCTUnwrap(rect(wide.trees["shot"], "crew"))
        let wPlanner = try XCTUnwrap(rect(wide.trees["shot"], "planner"))
        let wTeam = try XCTUnwrap(rect(wide.trees["shot"], "team"))
        let wPick = try XCTUnwrap(rect(wide.trees["shot"], "pick"))
        let wRow = try XCTUnwrap(rect(wide.trees["shot"], "m1"))
        XCTAssertGreaterThan(wPlanner[0], wCard[0] + wCard[2] * 0.4, "header buttons sit at trailing side at 1440")
        XCTAssertLessThanOrEqual(wPlanner[0] + wPlanner[2], wTeam[0] + 1)
        XCTAssertLessThanOrEqual(wTeam[0] + wTeam[2], wPick[0] + 1)
        XCTAssertLessThanOrEqual(wPlanner[1] + wPlanner[3], wRow[1] + 1, "header buttons sit above blocks at 1440")

        let phone = try Snapshot(screen("header"), size: CGSize(width: 390, height: 600)).run([tap], ids: ids, check: true)
        XCTAssertEqual(phone.faults, [])
        XCTAssertEqual(phone.report.sent.map(\.action), ["crew.pick"])
        let pCard = try XCTUnwrap(rect(phone.trees["shot"], "crew"))
        let pRow = try XCTUnwrap(rect(phone.trees["shot"], "m1"))
        for id in ["planner", "team", "pick"] {
            let b = try XCTUnwrap(rect(phone.trees["shot"], id))
            XCTAssertGreaterThan(b[1], pCard[1] + 24, "\(id) wraps under the title row at 390")
            XCTAssertLessThanOrEqual(b[1] + b[3], pRow[1] + 1, "\(id) sits above blocks at 390")
            XCTAssertGreaterThanOrEqual(b[2], 44, "\(id) width >= 44 at 390")
            XCTAssertGreaterThanOrEqual(b[3], 44, "\(id) height >= 44 at 390")
        }

        let footIds = DrawnIdList(blocks: ["s", "crew", "m1", "planner", "team", "pick"], actions: ["crew.planner", "crew.team", "crew.pick"])
        let footer = try Snapshot(screen(nil), size: CGSize(width: 1440, height: 600)).run([tap], ids: footIds, check: true)
        XCTAssertEqual(footer.faults, [])
        let fRow = try XCTUnwrap(rect(footer.trees["shot"], "m1"))
        let fPlanner = try XCTUnwrap(rect(footer.trees["shot"], "planner"))
        XCTAssertGreaterThanOrEqual(fPlanner[1], fRow[1] + fRow[3] - 1, "default buttons sit in footer below blocks")

        let longCard: JSONValue = .object([
            "type": .string("screen"),
            "id": .string("s"),
            "blocks": .array([
                .object([
                    "type": .string("card"),
                    "id": .string("long"),
                    "title": .string("Crew"),
                    "buttons_at": .string("header"),
                    "buttons": .array([
                        .object([
                            "type": .string("button"),
                            "id": .string("wide-btn"),
                            "label": .string("Reassign entire night shift installation crew across all zones"),
                            "action": .string("crew.reassign"),
                        ]),
                    ]),
                ]),
            ]),
        ])
        let clipped = try Snapshot(try longCard.decode(Block.self), size: CGSize(width: 390, height: 400)).run([], check: true)
        let lCard = try XCTUnwrap(rect(clipped.trees["shot"], "long"))
        let lBtn = try XCTUnwrap(rect(clipped.trees["shot"], "wide-btn"))
        XCTAssertLessThanOrEqual(lBtn[0] + lBtn[2], lCard[0] + lCard[2] + 1, "long header button stays within card bounds at 390")
    }
}
