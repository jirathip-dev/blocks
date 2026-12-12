import Blocks
@testable import BlocksUI
import Foundation
import XCTest

@MainActor
final class LayersTests: XCTestCase {
    private let root = URL(fileURLWithPath: #filePath).deletingLastPathComponent().appendingPathComponent("../../..")

    private func deps() throws -> Diagram {
        try JSONDecoder().decode(Diagram.self, from: Data(contentsOf: root.appendingPathComponent("fixtures/blocks/diagram-deps.json")))
    }

    private func node(_ id: String) -> Node { Node(id: id, label: id) }

    func testTheFixtureLayersAsTheWebAndSiteDo() throws {
        let d = try deps()
        let g = Layers(nodes: d.nodes, edges: d.edges ?? [])
        XCTAssertEqual(g.rows, [["w"], ["l"], ["r", "s"], ["g"]])
        XCTAssertEqual(g.links.map(\.cycle), [false, false, false, false, true, true])
        XCTAssertTrue(g.cyclic)
    }

    func testLongestPathAndCrossingsCut() {
        let chain = Layers(
            nodes: .list(["a", "b", "c"].map(node)),
            edges: [DiagramEdge(from: "a", to: "b"), DiagramEdge(from: "b", to: "c"), DiagramEdge(from: "a", to: "c")])
        XCTAssertEqual(chain.rows, [["a"], ["b"], ["c"]])
        XCTAssertFalse(chain.cyclic)
        let crossed = Layers(
            nodes: .list(["a", "b", "c", "d"].map(node)),
            edges: [DiagramEdge(from: "a", to: "d"), DiagramEdge(from: "b", to: "c"), DiagramEdge(from: "a", to: "zz")])
        XCTAssertEqual(crossed.rows, [["a", "b"], ["d", "c"]])
        XCTAssertEqual(crossed.links.count, 2)
    }
}
