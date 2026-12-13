import Blocks
import BlocksSnapshot
import BlocksUI
import Foundation
import XCTest

@MainActor
final class OverlapTests: XCTestCase {
    private func decode(_ json: String) throws -> Block {
        try JSONDecoder().decode(Block.self, from: Data(json.utf8))
    }

    func testOverlapSkipsModalSheetAndSideNavButStillFlagsBarNavAndSiblings() throws {
        var look = Look(still: true)
        look.tiles?.dotGap = -15
        let navGroups = ##"[{"links":[{"label":"Home","href":"#h","icon":"◆","current":true},{"label":"Two","href":"#t","icon":"✎"}]}]"##
        let skipped = try decode("""
            {"type":"screen","id":"s","title":"S","blocks":[
              {"type":"nav","id":"nav","label":"main","groups":\(navGroups)},
              {"type":"sidebar","id":"sb","label":"old","groups":\(navGroups)},
              {"type":"text","id":"note","markdown":"Body"},
              {"type":"modal","id":"calc","title":"Calculator","variant":"tool","blocks":[{"type":"text","id":"in","markdown":"Inside"}]},
              {"type":"sheet","id":"sh","title":"Sheet","blocks":[{"type":"text","id":"sh-in","markdown":"Sheet body"}]}
            ]}
            """)
        let skippedSeen = try Snapshot(skipped, look: look).run([], check: true).seen.filter { $0.rule == "render/overlap" }
        XCTAssertEqual(skippedSeen, [])
        let bar = try decode("""
            {"type":"screen","id":"s","title":"S","blocks":[
              {"type":"nav","id":"bar","label":"main","variant":"bar","groups":\(navGroups)},
              {"type":"text","id":"note","markdown":"Body"}
            ]}
            """)
        let barSeen = try Snapshot(bar, look: look).run([], check: true).seen.filter { $0.rule == "render/overlap" }
        XCTAssertEqual(barSeen.map(\.at), ["screen#s/nav#bar"])
    }
}
