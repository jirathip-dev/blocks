import AppKit
import Blocks
import BlocksSnapshot
import BlocksUI
import Foundation
import SwiftUI
import XCTest

@MainActor
final class RowWaveTests: XCTestCase {
    private let fixtures = URL(fileURLWithPath: #filePath).deletingLastPathComponent()
        .appendingPathComponent("../../../fixtures")
    private let fold = Step.tap(StepOn(entry: "Add to my sheet", id: "order", menu: "menu"))

    private func screen(_ edit: (inout [String: JSONValue]) -> Void = { _ in }) throws -> Block {
        let json = try JSONDecoder().decode(JSONValue.self, from: Data(contentsOf: fixtures.appendingPathComponent("blocks/row-order.json")))
        guard case .object(var row) = json else { throw CocoaError(.coderReadCorrupt) }
        edit(&row)
        return try JSONValue.object(["type": .string("screen"), "id": .string("s"), "blocks": .array([.object(row)])]).decode(Block.self)
    }

    private func run(_ width: CGFloat, _ steps: [Step] = [], actions: [String], _ edit: (inout [String: JSONValue]) -> Void = { _ in }) throws -> (run: SnapshotRun, height: Double) {
        let ids = DrawnIdList(blocks: ["s", "order"], actions: actions)
        let run = try Snapshot(screen(edit), size: CGSize(width: width, height: 600)).run(steps, ids: ids, check: true)
        XCTAssertEqual(run.faults, [], "at \(width)")
        let row = run.trees["shot"]?.children.first { $0.id == "order" }
        return (run, try XCTUnwrap(row?.rect?[3]))
    }

    func testTheOrderRowsActionsSitAtItsEndWhenWideAndOnTheirOwnLineUnderItsMetaOnAPhone() throws {
        let both = ["sheet-po", "cancel-po"]
        let wide = try run(1440, actions: both)
        let phone = try run(390, actions: both)
        XCTAssertGreaterThanOrEqual(phone.height, wide.height + 44, "a 44 pt line of buttons under the meta lines")
        let bare = try run(390, actions: []) { $0["buttons"] = nil }
        XCTAssertEqual(bare.height, wide.height, "without actions the phone row is the wide row's height")
    }

    func testTheOrderRowsTwoMetaLinesDrawUnderItsSubtitle() throws {
        let plain = try run(1440, actions: []) { $0["buttons"] = nil; $0["meta"] = nil }
        let one = try run(1440, actions: []) { $0["buttons"] = nil; $0["meta"] = .array([.string("Due 14 Dec")]) }
        let two = try run(1440, actions: []) { $0["buttons"] = nil }
        XCTAssertGreaterThan(one.height, plain.height, "the first meta line")
        XCTAssertGreaterThan(two.height, one.height + 10, "the second meta line")
    }

    func testActionsThatDoNotFitAPhoneRowFoldIntoItsMenuAndTheirLineGoes() throws {
        let narrow = try run(240, [fold], actions: [])
        XCTAssertEqual(narrow.run.report.sent.map(\.action), ["sheet-po"], "picked from the ⋯ menu")
        let phone = try run(390, [fold], actions: ["sheet-po", "cancel-po"])
        XCTAssertEqual(phone.run.report.dropped, ["tap order menu menu entry Add to my sheet"], "no menu while they fit")
        XCTAssertLessThanOrEqual(narrow.height + 44, phone.height, "the folded row has no line of buttons")
        let wide = try run(1440, [fold], actions: ["sheet-po", "cancel-po"])
        XCTAssertEqual(wide.run.report.dropped, ["tap order menu menu entry Add to my sheet"])
    }
}

extension RenderTests {
    func testARowWaveUnreadRowDrawsOneAccentDotAtItsTrailingEdge() throws {
        let base = Look(still: true).palette
        let mono = Palette(
            background: base.background, card: base.card, edge: base.edge, line: base.line,
            foreground: base.foreground, mute: base.mute, lead: base.foreground,
            link: Color(red: 0.11, green: 0.31, blue: 0.85),
            green: base.green, amber: base.amber, red: base.red, purple: base.purple, cyan: base.cyan, dark: base.dark
        )
        let accent = Palette(
            background: base.background, card: base.card, edge: base.edge, line: base.line,
            foreground: base.foreground, mute: base.mute, lead: Color(red: 0.13, green: 0.55, blue: 0.25),
            link: Color(red: 0.11, green: 0.31, blue: 0.85),
            green: base.green, amber: base.amber, red: base.red, purple: base.purple, cyan: base.cyan, dark: base.dark
        )
        for palette in [mono, accent] {
            let lead = try near(palette.lead)
            let link = try near(palette.link)
            let dot = { (unread: Bool, match: (UInt8, UInt8, UInt8, UInt8) -> Bool) in
                let view = BlocksView(try self.block(#"{"type": "row", "title": "Inbox", "unread": \#(unread)}"#), source: .core)
                    .environment(\.look, Look(palette: palette, still: true))
                return try self.pixels(view, columns: 0.9...1, match)
            }
            XCTAssertGreaterThan(try dot(true, lead), 20, "the dot in palette.lead")
            XCTAssertEqual(try dot(true, link), 0, "never in palette.link")
            XCTAssertEqual(try dot(false, lead), 0, "a read row draws none")
        }
    }

    func testARowWaveLockedTextAndASetSecretDrawTheirButtonsInsideTheFieldsTrailingEdge() throws {
        let mute = try near(Look(still: true).palette.mute)
        let trailing = { (field: String) in
            try self.pixels(BlocksView(self.block(#"{"type": "form", "id": "f", "fields": [\#(field)]}"#), source: .core), columns: 0.75...1, mute)
        }
        let open = try trailing(#"{"type": "text", "name": "link", "label": "Link", "value": "x"}"#)
        let empty = try trailing(#"{"type": "text", "name": "link", "label": "Link", "enabled": false}"#)
        let locked = try trailing(#"{"type": "text", "name": "link", "label": "Link", "enabled": false, "value": "x"}"#)
        XCTAssertGreaterThan(locked, open + 20, "a locked text field's copy button; an open one has none")
        XCTAssertGreaterThan(locked, empty + 20, "nor an empty locked one")
        let bare = try trailing(#"{"type": "secret", "name": "key", "label": "Key", "set": true, "reveal": true}"#)
        let closed = try trailing(#"{"type": "secret", "name": "key", "label": "Key", "set": true, "value": "sk-test-4f9a2c"}"#)
        let secret = try trailing(#"{"type": "secret", "name": "key", "label": "Key", "set": true, "reveal": true, "value": "sk-test-4f9a2c"}"#)
        XCTAssertGreaterThan(secret, bare + 20, "a set secret's reveal and copy buttons")
        XCTAssertGreaterThan(secret, closed + 20, "without reveal its value is never drawn back")
    }
}
