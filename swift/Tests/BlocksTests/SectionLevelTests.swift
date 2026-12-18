import Blocks
import BlocksSnapshot
import Foundation
import XCTest

@MainActor
final class SectionLevelTests: XCTestCase {
    private let fixtures = URL(fileURLWithPath: #filePath).deletingLastPathComponent().appendingPathComponent("../../../fixtures")

    private func find(_ n: TreeNode?, _ id: String) -> TreeNode? {
        guard let n else { return nil }
        return n.id == id ? n : n.children.lazy.compactMap { self.find($0, id) }.first
    }

    private func band(_ block: Block, outer: String, inner: String) throws -> Double {
        let tree = try Snapshot(block).run([]).trees["shot"]
        let o = try XCTUnwrap(find(tree, outer)?.rect), i = try XCTUnwrap(find(tree, inner)?.rect)
        return o[3] - i[3]
    }

    func testASectionHoldingSectionsDrawsItsHeaderTallerThanTheSameHeaderOverText() throws {
        let nested = try JSONDecoder().decode(Block.self, from: Data(contentsOf: fixtures.appendingPathComponent("blocks/section-nested.json")))
        let flat = try JSONDecoder().decode(
            Block.self,
            from: Data(#"{"type": "section", "id": "flat", "header": "Equipment · 2", "blocks": [{"type": "text", "id": "flat-note", "markdown": "Diesel, 5 kVA"}]}"#.utf8)
        )
        let inner = try Snapshot(nested).run([]).trees["shot"]
        let note = try XCTUnwrap(find(inner, "nested-generator-note")?.rect)
        let generator = try XCTUnwrap(find(inner, "nested-generator")?.rect)
        let flatBand = try band(flat, outer: "flat", inner: "flat-note")
        XCTAssertGreaterThan(try band(nested, outer: "nested", inner: "nested-generator"), flatBand)
        XCTAssertEqual(generator[3] - note[3], flatBand, accuracy: 0.5)
    }
}
