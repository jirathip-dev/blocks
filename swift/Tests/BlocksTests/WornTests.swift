import Blocks
import BlocksSnapshot
import Foundation
import XCTest

private struct Worn: Decodable {
    let kinds: [String: [String]]
}

@MainActor
final class WornTests: XCTestCase {
    private let root = URL(fileURLWithPath: #filePath).deletingLastPathComponent().appendingPathComponent("../../..")

    private func read(_ path: String) throws -> Data { try Data(contentsOf: root.appendingPathComponent(path)) }

    func testBlocksSnapReportsTheFinishesEachKindWoreAndWhereTheyDifferFromWornJSONIsFinishesTxtsSwiftLines() throws {
        var drew: [String: Set<String>] = [:]
        let files = try FileManager.default.contentsOfDirectory(atPath: root.appendingPathComponent("fixtures/blocks").path)
        for file in files.filter({ $0.hasSuffix(".json") }) {
            let block = try JSONDecoder().decode(Block.self, from: read("fixtures/blocks/\(file)"))
            let run = try Snapshot(block).run([])
            for (kind, finishes) in run.report.worn ?? [:] { drew[kind, default: []].formUnion(finishes) }
        }
        XCTAssertTrue(drew["card"]?.contains("surface") == true && drew["section"]?.contains("header-label") == true, "\(drew)")
        let site = try JSONDecoder().decode(Worn.self, from: read("fixtures/look/worn.json")).kinds.mapValues(Set.init)
        var differs: [String] = []
        for kind in Set(site.keys).union(drew.keys) {
            let (web, swift) = (site[kind] ?? [], drew[kind] ?? [])
            differs += web.subtracting(swift).map { "swift lacks \(kind) \($0)" }
            differs += swift.subtracting(web).map { "swift adds \(kind) \($0)" }
        }
        let lines = String(decoding: try read("ci/tokens/finishes.txt"), as: UTF8.self).split(separator: "\n")
        let gaps = lines.filter { $0.hasPrefix("swift ") }.map { $0.split(separator: " ").prefix(4).joined(separator: " ") }
        XCTAssertEqual(differs.sorted(), gaps.sorted())
    }
}
