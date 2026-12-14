import Blocks
import BlocksSnapshot
@testable import BlocksUI
import Foundation
import XCTest

@MainActor
final class InlineCraftTests: XCTestCase {
    private let fixtures = URL(fileURLWithPath: #filePath).deletingLastPathComponent()
        .appendingPathComponent("../../../fixtures")

    private func load<T: Decodable>(_ type: T.Type, _ path: String) throws -> T {
        try JSONDecoder().decode(type, from: Data(contentsOf: fixtures.appendingPathComponent(path)))
    }

    func testKbdResolvesModAndBuildsSpokenAriaLabel() {
        XCTAssertEqual(Kbd.resolve("mod"), "⌘")
        XCTAssertEqual(Kbd.resolve("K"), "K")
        XCTAssertEqual(Kbd.ariaLabel(["mod", "⇧", "↩"]), "Command Shift Return")
        XCTAssertEqual(Kbd.hint(["mod", "Esc"]), "Command Escape")
        XCTAssertEqual(Kbd.hint(nil), "")
    }

    func testAffixPartsAndSplitButtonA11yRole() throws {
        let strAffix = try JSONDecoder().decode(Affix.self, from: Data(#""https://""#.utf8))
        XCTAssertEqual(strAffix.textPart, "https://")
        XCTAssertNil(strAffix.iconPart)
        XCTAssertFalse(strAffix.hasKbdOnly)

        let kbdAffix = try JSONDecoder().decode(Affix.self, from: Data(#"{"kbd":["mod","K"]}"#.utf8))
        XCTAssertEqual(kbdAffix.kbdPart, ["mod", "K"])
        XCTAssertTrue(kbdAffix.hasKbdOnly)

        let split = try load(Block.self, "blocks/button-split.json")
        XCTAssertEqual(split.a11y.role, "group")
        XCTAssertEqual(split.a11y.name, "Merge")
    }

    func testAffixedSecretInitialTextAndAccessibilityHint() throws {
        let revealable = try JSONDecoder().decode(
            SecretField.self,
            from: Data(#"{"type":"secret","name":"tok","set":true,"reveal":true,"value":"sk_live_123","prefix":"sk-","suffix":"API"}"#.utf8)
        )
        XCTAssertEqual(AffixedSecretRow.initialText(for: revealable, edits: [:]), "sk_live_123")
        XCTAssertEqual(AffixedSecretRow.initialText(for: revealable, edits: ["tok": .string("sk_new")]), "sk_new")
        XCTAssertEqual(affixAccessibilityHint(prefix: revealable.prefix, suffix: revealable.suffix), "sk-, API")

        let concealed = try JSONDecoder().decode(
            SecretField.self,
            from: Data(#"{"type":"secret","name":"tok","set":true,"reveal":false,"value":"sk_live_123","prefix":"sk-"}"#.utf8)
        )
        XCTAssertEqual(AffixedSecretRow.initialText(for: concealed, edits: [:]), "")
    }

    func testInlineCraftFixturesRenderWithoutFaultsAt390And1440() throws {
        let names = ["button-kbd", "button-split", "button-menu", "card-joined", "row-joined", "form-affix"]
        let sizes = [CGSize(width: 390, height: 844), CGSize(width: 1440, height: 900)]
        for name in names {
            let block = try load(Block.self, "blocks/\(name).json")
            let tree = try load(TreeNode.self, "trees/swift/\(name).json")
            for size in sizes {
                let run = try Snapshot(block, size: size).run([], expect: tree, check: true)
                XCTAssertEqual(run.faults, [], "\(name) \(size)")
            }
        }
    }
}
