import Blocks
import BlocksSnapshot
@testable import BlocksUI
import Foundation
import SwiftUI
import XCTest

@MainActor
final class InteractiveTests: XCTestCase {
    private let fixtures = URL(fileURLWithPath: #filePath).deletingLastPathComponent()
        .appendingPathComponent("../../../fixtures")

    private func load<T: Decodable>(_ type: T.Type, _ path: String) throws -> T {
        try JSONDecoder().decode(type, from: Data(contentsOf: fixtures.appendingPathComponent(path)))
    }

    private func decode<T: Decodable>(_ type: T.Type, _ json: String) throws -> T {
        try JSONDecoder().decode(type, from: Data(json.utf8))
    }

    private func without(_ key: String, _ value: JSONValue) -> JSONValue {
        switch value {
        case .object(let fields): .object(fields.filter { $0.key != key }.mapValues { without(key, $0) })
        case .array(let items): .array(items.map { without(key, $0) })
        default: value
        }
    }

    func testEachHapticWordPlaysItsOwnFeedbackAndAnUnknownWordNone() {
        XCTAssertEqual(Haptics.feedback(.light), .impact(heavy: false))
        XCTAssertEqual(Haptics.feedback(.heavy), .impact(heavy: true))
        XCTAssertEqual(Haptics.feedback(.success), .notification(success: true))
        XCTAssertEqual(Haptics.feedback(.warning), .notification(success: false))
        XCTAssertNil(Haptics.feedback(Haptic(rawValue: "buzz")))
    }

    func testAnActsHapticPostsTheSameActionAsTheActWithout() throws {
        let hero = try load(Hero.self, "blocks/hero.json")
        let act = try XCTUnwrap(hero.actions?.first)
        var plain = act
        plain.haptic = nil
        XCTAssertEqual(act.haptic, .light)
        XCTAssertEqual(Source(act).haptic, .light)
        XCTAssertEqual(Source(act).sent(), Source(plain).sent())
        XCTAssertEqual(Source(act).sent()?.action, "start")
    }

    func testASettledBlockDrawsOneLineInPlaceOfTheFullBlockAndKeepsItsRoleAndName() throws {
        for name in ["run-ran", "secret-linear", "choice-picked", "tool-edited"] {
            let block = try load(JSONValue.self, "blocks/\(name).json")
            let expect = try load(TreeNode.self, "trees/swift/\(name).json")
            let settled = try Snapshot(try block.decode(Block.self)).run([], expect: expect, check: true)
            let full = try Snapshot(try without("settled", block).decode(Block.self)).run([])
            XCTAssertEqual(settled.faults, [], name)
            let height = { (r: SnapshotRun) in r.trees["shot"]?.rect?[3] ?? 0 }
            XCTAssertLessThanOrEqual(height(settled), height(full), name)
            XCTAssertNotEqual(settled.pngs["shot"], full.pngs["shot"], "\(name) still draws the full block")
            XCTAssertLessThanOrEqual(height(settled), 60, "\(name) is more than one line")
        }
    }

    func testTheSettledMarkFollowsItsTone() {
        XCTAssertEqual(SettledLine<EmptyView>.glyph(.bad), "✕")
        XCTAssertEqual(SettledLine<EmptyView>.glyph(.warn), "!")
        XCTAssertEqual(SettledLine<EmptyView>.glyph(.ok), "✓")
        XCTAssertEqual(SettledLine<EmptyView>.glyph(nil), "✓")
    }

    func testAScreensPicturesOpenInReadingOrderLeavingOutVideosAndDrawnOnPhotos() throws {
        let screen = try decode(
            JSONValue.self,
            #"""
            {"type": "screen", "id": "s", "blocks": [
              {"type": "media", "id": "a", "src": "/a.png", "alt": "a", "width": 1, "height": 1},
              {"type": "section", "id": "sec", "blocks": [
                {"type": "media", "id": "v", "src": "/v.mp4", "alt": "v", "width": 1, "height": 1, "video": true},
                {"type": "media", "id": "d", "src": "/d.png", "alt": "d", "width": 1, "height": 1, "tools": ["pin"], "draw": {"action": "mark", "name": "Mark"}},
                {"type": "media", "id": "b", "src": "/b.png", "alt": "b", "width": 1, "height": 1}
              ]}
            ]}
            """#)
        XCTAssertEqual(Pictures.of(screen).map(\.id), ["a", "b"])
    }
}
