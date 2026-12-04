import Blocks
import BlocksSnapshot
import Foundation
import XCTest

@MainActor
final class MenuTests: XCTestCase {
    private let fixtures = URL(fileURLWithPath: #filePath).deletingLastPathComponent()
        .appendingPathComponent("../../../fixtures")

    private func load<T: Decodable>(_ type: T.Type, _ path: String) throws -> T {
        try JSONDecoder().decode(type, from: Data(contentsOf: fixtures.appendingPathComponent(path)))
    }

    func testAMenuTapAndAKeyStepAreDroppedUntilSnapPlaysThem() throws {
        let screen = try load(Block.self, "blocks/screen-menus.json")
        let pick = try Snapshot(screen).run(try load([Step].self, "menu/pick.steps.json"))
        XCTAssertEqual(pick.report.sent, [])
        XCTAssertEqual(
            pick.report.dropped,
            [
                "tap menus menu Account", "tap menus menu Account entry Install app", "tap brakes menu menu",
                "tap brakes menu menu entry Move down", "tap pack menu menu", "tap pack menu menu entry Archive",
                "tap say menu model", "tap say menu model entry fable", "tap say menu model",
                "tap say menu model entry sonnet",
            ])
        let keys = try Snapshot(screen).run(try load([Step].self, "menu/keys.steps.json"))
        for d in ["key ArrowDown", "key Enter", "key s", "key Escape"] {
            XCTAssertTrue(keys.report.dropped.contains(d), d)
        }
    }
}
