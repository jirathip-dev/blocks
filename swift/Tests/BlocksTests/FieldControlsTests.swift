import Blocks
@testable import BlocksUI
import Foundation
import XCTest

final class FieldControlsTests: XCTestCase {
    private let fixtures = URL(fileURLWithPath: #filePath).deletingLastPathComponent().appendingPathComponent("../../../fixtures")

    private func decode<T: Decodable>(_ type: T.Type, _ json: String) throws -> T {
        try JSONDecoder().decode(type, from: Data(json.utf8))
    }

    private func fields(_ name: String) throws -> [Field] {
        let screen = try JSONDecoder().decode(JSONValue.self, from: Data(contentsOf: fixtures.appendingPathComponent("fields/\(name).json")))
        guard case .array(let blocks) = screen["blocks"], case .array(let all) = blocks.first?["fields"] else { return [] }
        return try all.map { try $0.decode(Field.self) }
    }

    func testNumberClampsStepsAndGreysItsButtonsAtTheEnds() throws {
        let f = try decode(NumberField.self, #"{"name":"runs","min":1,"max":16,"step":2,"precision":1}"#)
        XCTAssertEqual(f.clamp(40), 16)
        XCTAssertEqual(f.clamp(-3), 1)
        XCTAssertEqual(f.clamp(2.26), 2.3)
        XCTAssertEqual(f.stepped(15, 1), 16)
        XCTAssertEqual(f.stepped(4, -10), 1)
        XCTAssertFalse(f.can(16, up: true))
        XCTAssertFalse(f.can(1, up: false))
        XCTAssertTrue(f.can(4, up: true))
        XCTAssertEqual(f.said(4), "4.0")
        XCTAssertNil(f.typed("  ", was: 4))
        XCTAssertEqual(f.typed("abc", was: 4), 4)
        XCTAssertEqual(f.typed("99", was: 4), 16)
        let still = try decode(NumberField.self, #"{"name":"runs","read_only":true}"#)
        XCTAssertFalse(still.can(4, up: true))
    }

    func testCascaderListsPathsSkippingGreyedChoicesAndSearchesThem() throws {
        let f = try XCTUnwrap(try fields("cascader").compactMap { if case .cascader(let c) = $0 { c } else { nil } }.first)
        XCTAssertEqual(f.paths().map { $0.values.joined(separator: "/") }, ["prod/blocks/main", "prod/blocks/staging", "prod/relay/main", "prod/relay/staging", "lab/shed/main"])
        XCTAssertEqual(f.said(["prod", "blocks", "staging"]), "prod / blocks / staging")
        XCTAssertEqual(f.said(["prod", "nope"]), "")
        XCTAssertEqual(f.found("rel stag").map(\.values), [["prod", "relay", "staging"]])
        XCTAssertEqual(f.columns(["prod", "blocks"]).map { $0.map(\.value) }, [["prod", "lab"], ["blocks", "relay", "archive"], ["main", "staging"]])
        XCTAssertTrue(f.searched)
    }

    func testBuiltInPresetsResolveAgainstLocaleTodayAndHoldInsideMinMax() throws {
        let today = "2026-12-14"
        let at = { (t: DatePresetToken) in DatePreset.datePresetToken(t).resolve(today: today, min: nil, max: nil) }
        XCTAssertEqual(at(.today).map { [$0.0, $0.1] }, ["2026-12-14", "2026-12-14"])
        XCTAssertEqual(at(.last7Days).map { [$0.0, $0.1] }, ["2026-12-08", "2026-12-14"])
        XCTAssertEqual(at(.lastMonth).map { [$0.0, $0.1] }, ["2026-11-01", "2026-11-30"])
        XCTAssertEqual(at(.thisQuarter).map { [$0.0, $0.1] }, ["2026-10-01", "2026-12-14"])
        XCTAssertNil(DatePreset.datePresetToken(.today).resolve(today: nil, min: nil, max: nil))
        XCTAssertNil(DatePreset.datePresetToken(.today).resolve(today: today, min: nil, max: "2026-12-01"))
        let held = DatePreset.datePresetToken(.last30Days).resolve(today: today, min: "2026-12-01", max: nil)
        XCTAssertEqual(held.map { [$0.0, $0.1] }, ["2026-12-01", "2026-12-14"])
        let own = DatePreset.customPreset(CustomPreset(label: "Q4 sprint", value: "2026-10-01/2026-12-31"))
        XCTAssertEqual(own.resolve(today: nil, min: nil, max: nil).map { [$0.0, $0.1] }, ["2026-10-01", "2026-12-31"])
        XCTAssertEqual(own.label, "Q4 sprint")
        XCTAssertEqual(DatePreset.datePresetToken(.last7Days).label, "Last 7 days")
    }

    func testMonthGridStartsOnSundayAndSpanCountsBothEnds() {
        let dec = DateField.grid("2026-12-01")
        XCTAssertEqual(dec.prefix(3).map { $0 ?? "-" }, ["-", "-", "2026-12-01"])
        XCTAssertEqual(dec.compactMap(\.self).count, 31)
        XCTAssertEqual(DateField.month("2026-12-14", by: 1), "2027-01-01")
        XCTAssertEqual(DateField.month("2026-01-05", by: -1), "2025-12-01")
        XCTAssertEqual(DateField.span("2026-12-08", "2026-12-14"), 7)
    }
}
