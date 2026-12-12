import Blocks
import BlocksSnapshot
import BlocksUI
import Foundation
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

    func testAShortlistKeepsTheOptionsHoldingEveryTypedWordValueFirst() throws {
        let p = try picker(#"{"name": "who", "search": true, "value": "Ploy", "options": ["Anong Srisuk", "Niran", "Ploy", "Anong Chai"]}"#)
        XCTAssertTrue(p.searched)
        XCTAssertEqual(p.shortlist("").hits, ["Ploy", "Anong Srisuk", "Niran", "Anong Chai"])
        XCTAssertEqual(p.shortlist("CHAI anong").hits, ["Anong Chai"])
        XCTAssertNil(p.shortlist("zed").add)
        XCTAssertFalse(try picker(#"{"name": "who", "options": ["a"]}"#).searched)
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
}
