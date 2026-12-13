import AppKit
import Blocks
import BlocksSnapshot
@testable import BlocksUI
import Foundation
import SwiftUI
import XCTest

@MainActor
final class PickerSearchTests: XCTestCase {
    private let fixtures = URL(fileURLWithPath: #filePath).deletingLastPathComponent().appendingPathComponent("../../../fixtures")

    private func load<T: Decodable>(_ type: T.Type, _ path: String) throws -> T {
        try JSONDecoder().decode(type, from: Data(contentsOf: fixtures.appendingPathComponent(path)))
    }

    private func picker(_ json: String) throws -> PickerField {
        try JSONDecoder().decode(PickerField.self, from: Data(json.utf8))
    }

    private func textFields(in view: NSView) -> [NSTextField] {
        ((view as? NSTextField).map { [$0] } ?? []) + view.subviews.flatMap(textFields)
    }

    private func mount(_ json: String, sent: @escaping @MainActor (BlockAction) -> Void) throws -> (NSWindow, NSHostingView<AnyView>) {
        _ = NSApplication.shared
        let block = try JSONDecoder().decode(Block.self, from: Data(json.utf8))
        let host = NSHostingView(rootView: AnyView(BlocksView(block, source: nil, act: sent).frame(width: 390)))
        let win = NSWindow(contentRect: CGRect(x: 0, y: 0, width: 390, height: 300), styleMask: [.borderless], backing: .buffered, defer: false)
        win.isReleasedWhenClosed = false
        win.contentView = host
        host.frame = CGRect(x: 0, y: 0, width: 390, height: max(120, host.fittingSize.height))
        host.layoutSubtreeIfNeeded()
        RunLoop.main.run(until: Date(timeIntervalSinceNow: 0.05))
        return (win, host)
    }

    private func type(_ value: String, into field: NSTextField, in host: NSView) {
        field.stringValue = value
        field.delegate?.controlTextDidChange?(Notification(name: NSControl.textDidChangeNotification, object: field))
        host.layoutSubtreeIfNeeded()
        RunLoop.main.run(until: Date(timeIntervalSinceNow: 0.05))
    }

    func testAShortlistKeepsTheOptionsHoldingEveryTypedWordValueFirst() throws {
        let p = try picker(#"{"name": "who", "search": true, "value": "Ploy", "options": ["Anong Srisuk", "Niran", "Ploy", "Anong Chai"]}"#)
        XCTAssertTrue(p.searched)
        XCTAssertEqual(p.shortlist("").hits, ["Ploy", "Anong Srisuk", "Niran", "Anong Chai"])
        XCTAssertEqual(p.shortlist("CHAI anong").hits, ["Anong Chai"])
        XCTAssertNil(p.shortlist("zed").add)
        XCTAssertFalse(try picker(#"{"name": "who", "options": ["a"]}"#).searched)
    }

    func testAPickerAutoEnablesSearchAtEightOptionsUnlessOptedOutOrSegmented() throws {
        let seven = (1...7).map { "\"o\($0)\"" }.joined(separator: ",")
        let eight = (1...8).map { "\"o\($0)\"" }.joined(separator: ",")
        let four = (1...4).map { "\"o\($0)\"" }.joined(separator: ",")
        XCTAssertFalse(try picker(#"{"name": "p", "options": [\#(seven)]}"#).searched)
        XCTAssertTrue(try picker(#"{"name": "p", "options": [\#(eight)]}"#).searched)
        XCTAssertFalse(try picker(#"{"name": "p", "options": [\#(eight)], "search": false}"#).searched)
        XCTAssertTrue(try picker(#"{"name": "p", "options": [\#(eight)], "search": false, "multi": true}"#).searched)
        XCTAssertTrue(try picker(#"{"name": "p", "options": [\#(eight)], "search": false, "create": true}"#).searched)
        XCTAssertTrue(try picker(#"{"name": "p", "options": [\#(eight)], "search": false, "query": "q"}"#).searched)
        XCTAssertFalse(try picker(#"{"name": "p", "as": "segmented", "options": [\#(four)]}"#).searched)
        XCTAssertTrue(try picker(#"{"name": "p", "as": "segmented", "options": [\#(eight)]}"#).searched)
        let (autoWin, autoHost) = try mount(
            #"{"type": "form", "id": "f", "action": "save", "fields": [{"type": "picker", "name": "p", "options": [\#(eight)]}]}"#,
            sent: { _ in }
        )
        defer { autoWin.close() }
        XCTAssertFalse(textFields(in: autoHost).isEmpty)
        let (offWin, offHost) = try mount(
            #"{"type": "form", "id": "f", "action": "save", "fields": [{"type": "picker", "name": "p", "options": [\#(eight)], "search": false}]}"#,
            sent: { _ in }
        )
        defer { offWin.close() }
        XCTAssertTrue(textFields(in: offHost).isEmpty)
    }

    func testAMultiShortlistLeavesThePickedOutAndCreateOffersOnlyNewText() throws {
        let p = try picker(#"{"name": "crew", "multi": true, "create": true, "options": ["Anong", "Niran", "Ploy"]}"#)
        XCTAssertEqual(p.shortlist("", picked: ["Anong"]).hits, ["Niran", "Ploy"])
        XCTAssertEqual(p.shortlist("  Kit ", picked: []).add, "Kit")
        XCTAssertNil(p.shortlist("niran", picked: []).add)
        XCTAssertNil(p.shortlist("anong", picked: ["Anong"]).add)
    }

    func testACurrencyGroupsItsDigitsAsTypedAndSendsTheRawNumber() {
        XCTAssertEqual(TextField.grouped("12500.5"), "12,500.5")
        XCTAssertEqual(TextField.grouped("1234567"), "1,234,567")
        XCTAssertEqual(TextField.grouped("-0012,34a5.6.7"), "-12,345.67")
        XCTAssertEqual(TextField.grouped(".5"), "0.5")
        XCTAssertEqual(TextField.grouped(""), "")
        XCTAssertEqual(TextField.ungrouped("12,500.5"), 12500.5)
        XCTAssertEqual(TextField.ungrouped("-1,000"), -1000)
        XCTAssertNil(TextField.ungrouped(""))
        XCTAssertNil(TextField.ungrouped("-"))
    }

    func testTheMultiPickerAndCurrencyFixturesDrawTheirTreesAndSendAListAndANumber() throws {
        for (name, key, sent) in [("picker-multi", "crew", JSONValue.array([.string("Anong"), .string("Ploy")])), ("text-currency", "total", .number(12500))] {
            let steps = try JSONDecoder().decode([Step].self, from: Data(#"[{"tap": {"id": "\#(name)"}}]"#.utf8))
            let run = try Snapshot(try load(Block.self, "fields/\(name).json")).run(steps, name: name, check: true)
            XCTAssertEqual(run.faults, [], name)
            let tree = try XCTUnwrap(run.trees[name])
            let want = try load(TreeNode.self, "trees/swift/fields/\(name).json")
            XCTAssertEqual(tree.children.map(\.id), want.children.map(\.id), name)
            XCTAssertEqual(want.children.first?.fields?.map(\.role), Array(repeating: name == "picker-multi" ? "combobox" : "textbox", count: 6), name)
            let values = try XCTUnwrap(run.report.sent.first).values
            XCTAssertEqual(values?[key], sent, name)
        }
    }

    func testACodeFieldKeepsItsDigitsAndDrawsFixturesAtPhoneAndDesktopSizes() throws {
        XCTAssertEqual(TextField.digits("482-913", length: 6), "482913")
        XCTAssertEqual(TextField.digits("00482913", length: 6), "004829")
        XCTAssertEqual(TextField.digits("ab12 3", length: 6), "123")
        XCTAssertEqual(TextField.digits("0\u{0301}4", length: 6), "04")
        XCTAssertEqual(TextField.digits("482", length: 0), "4")
        XCTAssertEqual(TextField.digits("", length: 6), "")
        XCTAssertEqual(TextField.digits("12901-234", length: 6, replacing: "12"), "901234")
        XCTAssertEqual(TextField.digits("123999123456", length: 6, replacing: "123456"), "123999")
        XCTAssertEqual(TextField.digits("19012342", length: 6, replacing: "12"), "901234")
        XCTAssertEqual(TextField.digits("4829139", length: 6, replacing: "482913"), "482913")

        let steps = try JSONDecoder().decode([Step].self, from: Data(#"[{"tap": {"id": "text-code"}}]"#.utf8))
        let want = try load(TreeNode.self, "trees/swift/fields/text-code.json")
        let fieldRun = try Snapshot(try load(Block.self, "fields/text-code.json")).run(steps, name: "text-code", expect: want, check: true)
        XCTAssertEqual(fieldRun.faults, [], "text-code")
        let tree = try XCTUnwrap(fieldRun.trees["text-code"])
        XCTAssertEqual(tree.children.map(\.id), ["text-code"])
        XCTAssertEqual(tree.children.first?.role, "form")
        XCTAssertGreaterThan(fieldRun.pngs["text-code"]?.count ?? 0, 0)
        XCTAssertEqual(try XCTUnwrap(fieldRun.report.sent.first).values?["code"], .string("482913"))

        let formSteps = try JSONDecoder().decode([Step].self, from: Data(#"[{"tap": {"id": "code"}}]"#.utf8))
        for size in [CGSize(width: 390, height: 844), CGSize(width: 1440, height: 900)] {
            let run = try Snapshot(try load(Block.self, "blocks/form-code.json"), size: size).run(formSteps, name: "form-code", check: true)
            XCTAssertEqual(run.faults, [], "form-code \(size)")
            XCTAssertEqual(run.trees["form-code"]?.role, "form")
            XCTAssertEqual(try XCTUnwrap(run.report.sent.first).values?["code"], .string("482913"))
        }
    }

    func testCodeRowFiltersDigitsReplacesOnPasteSubmitsWhenGatedAndHoldsPartialLiveEdits() throws {
        var gatedSent: [BlockAction] = []
        let (gatedWin, gatedHost) = try mount(
            #"""
            {"type": "form", "id": "pair", "enabled": {"eq": [{"len": {"get": "code"}}, 6]},
             "submit": {"action": "pair", "label": "Pair"},
             "fields": [{"type": "text", "name": "code", "label": "Pairing code", "code": 6}]}
            """#,
            sent: { gatedSent.append($0) }
        )
        defer { gatedWin.close() }
        let gatedField = try XCTUnwrap(textFields(in: gatedHost).first)
        type("0a4b8", into: gatedField, in: gatedHost)
        XCTAssertEqual(gatedField.stringValue, "048")
        XCTAssertTrue(gatedSent.isEmpty)
        type("048291", into: gatedField, in: gatedHost)
        XCTAssertEqual(gatedSent.count, 1)
        XCTAssertEqual(gatedSent.first?.action, "pair")
        XCTAssertEqual(gatedSent.first?.values["code"], .string("048291"))
        type("048291901-234", into: gatedField, in: gatedHost)
        XCTAssertEqual(gatedField.stringValue, "901234")
        XCTAssertEqual(gatedSent.count, 2)
        XCTAssertEqual(gatedSent.last?.values["code"], .string("901234"))

        var liveSent: [BlockAction] = []
        let (liveWin, liveHost) = try mount(
            #"""
            {"type": "form", "id": "live", "action": "pair",
             "fields": [{"type": "text", "name": "code", "label": "Pairing code", "code": 6}]}
            """#,
            sent: { liveSent.append($0) }
        )
        defer { liveWin.close() }
        let liveField = try XCTUnwrap(textFields(in: liveHost).first)
        type("123", into: liveField, in: liveHost)
        XCTAssertTrue(liveSent.isEmpty)
        type("123456", into: liveField, in: liveHost)
        XCTAssertEqual(liveSent.count, 1)
        XCTAssertEqual(liveSent.first?.action, "pair")
        XCTAssertEqual(liveSent.first?.values["code"], .string("123456"))
    }
}
