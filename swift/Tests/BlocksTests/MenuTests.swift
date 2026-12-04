import Blocks
import BlocksSnapshot
@testable import BlocksUI
import Foundation
import XCTest

@MainActor
final class MenuTests: XCTestCase {
    private let fixtures = URL(fileURLWithPath: #filePath).deletingLastPathComponent()
        .appendingPathComponent("../../../fixtures")

    private func load<T: Decodable>(_ type: T.Type, _ path: String) throws -> T {
        try JSONDecoder().decode(type, from: Data(contentsOf: fixtures.appendingPathComponent(path)))
    }

    private func screen(_ edit: (inout JSONValue) -> Void = { _ in }) throws -> Block {
        var json = try load(JSONValue.self, "blocks/screen-menus.json")
        edit(&json)
        return try json.decode(Block.self)
    }

    func testSnapPlaysThePickScriptSendingWhatPickSentNamesAndDroppingTheTapOnAnEntryThatIsOff() throws {
        let pick = try Snapshot(screen()).run(try load([Step].self, "menu/pick.steps.json"))
        XCTAssertEqual(pick.report.sent, try load([Action].self, "menu/pick.sent.json"))
        XCTAssertEqual(pick.report.dropped, ["tap pack menu menu entry Archive"])
    }

    func testAKeyStepIsDropped() throws {
        let keys = try Snapshot(screen()).run(try load([Step].self, "menu/keys.steps.json"))
        for d in ["key ArrowDown", "key Enter", "key s", "key Escape"] {
            XCTAssertTrue(keys.report.dropped.contains(d), d)
        }
    }

    func testTheClosedMenusDrawWithEveryButtonNamedAt390And1440() throws {
        let tree = try load(TreeNode.self, "trees/swift/screen-menus.json")
        for size in [CGSize(width: 390, height: 844), CGSize(width: 1440, height: 900)] {
            let run = try Snapshot(screen(), size: size).run([], expect: tree, check: true)
            XCTAssertEqual(run.faults, [], "\(size)")
        }
    }

    func testAnArchiveTheStateTurnsOnIsSentFromTheCard() throws {
        let on = try screen { $0 = Self.set($0, ["state", "archivable"], .bool(true)) }
        let steps = try load([Step].self, "menu/pick.steps.json").filter {
            if case .tap(let t) = $0 { t.id == "pack" } else { false }
        }
        let run = try Snapshot(on).run(steps)
        XCTAssertEqual(run.report.sent, [Action(action: "archive", block: "pack", screen: "menus")])
        XCTAssertEqual(run.report.dropped, [])
    }

    func testAChipWithNoModelActKeepsThePickAndSendsNothing() throws {
        let quiet = try screen { json in
            guard case .object(var top) = json, case .array(var blocks) = top["blocks"], let at = blocks.firstIndex(where: { $0.id == "say" }), case .object(var say) = blocks[at] else {
                return XCTFail("the fixture moved")
            }
            say["acts"] = nil
            blocks[at] = .object(say)
            top["blocks"] = .array(blocks)
            json = .object(top)
        }
        let run = try Snapshot(quiet).run([.tap(StepOn(entry: "sonnet", id: "say", menu: "model"))])
        XCTAssertEqual(run.report.sent, [])
        XCTAssertEqual(run.report.dropped, [])
    }

    func testARuleGoesAboveTheFirstBadEntryOnlyAfterAPlainOne() {
        let (plain, bad) = (Act(label: "Rename"), Act(label: "Delete", tone: .bad))
        XCTAssertEqual([plain, plain, bad, bad].rule, 2)
        XCTAssertNil([bad, plain].rule)
        XCTAssertNil([plain, plain].rule)
        XCTAssertEqual(Act(icon: "more", label: "Account").symbol, "ellipsis")
        XCTAssertNil(Act(icon: "nothing-drawn", label: "Odd").symbol)
    }

    private static func set(_ json: JSONValue, _ path: [String], _ value: JSONValue) -> JSONValue {
        guard let head = path.first, case .object(var o) = json else { return value }
        o[head] = set(o[head] ?? .object([:]), Array(path.dropFirst()), value)
        return .object(o)
    }
}
