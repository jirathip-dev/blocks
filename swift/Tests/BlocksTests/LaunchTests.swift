import Blocks
import BlocksSnapshot
import BlocksUI
import Foundation
import XCTest

@MainActor
final class LaunchTests: XCTestCase {
    private struct Profile {
        let name: String
        let rttMs: Double
        let downKbps: Double?
        let cpu: Double
    }

    private let profiles = [
        Profile(name: "normal", rttMs: 0, downKbps: nil, cpu: 1),
        Profile(name: "throttled", rttMs: 150, downKbps: 1600, cpu: 4),
    ]

    private var screen: String {
        let rows = (0..<200).map { #"{"type": "row", "id": "r\#($0)", "title": "Row \#($0)", "subtitle": "Detail \#($0)", "value": "\#($0)"}"# }
        return #"{"type": "screen", "id": "s", "title": "Bench", "blocks": [{"type": "list", "id": "l", "rows": [\#(rows.joined(separator: ","))]}]}"#
    }

    private func row(_ node: TreeNode?) -> Bool {
        guard let node else { return false }
        return node.id == "r0" || node.children.contains { row($0) }
    }

    private func ms(_ d: Duration) -> Double {
        Double(d.components.seconds) * 1000 + Double(d.components.attoseconds) / 1e15
    }

    private func firstRow(_ dir: URL, _ answer: Data?) throws -> Double {
        let clock = ContinuousClock(), start = clock.now
        var saved = SavedScreens(in: dir)
        saved.keep("queue")
        var replica = Replica()
        replica.open("queue")
        saved.restore(into: &replica)
        if let answer {
            replica.hello(Hello(epoch: "e", keys: 16, sid: "s", v: replica.v))
            _ = replica.synced(replica.have, try JSONDecoder().decode(Synced.self, from: answer))
        }
        let drawn = try Snapshot(try XCTUnwrap(replica.screen("queue"))).run([], name: "first")
        XCTAssertTrue(row(drawn.trees["first"]), "the first row is drawn")
        return ms(clock.now - start)
    }

    func testLaunchToFirstRowIsTrackedColdAndWarm() throws {
        let root = FileManager.default.temporaryDirectory.appending(path: "launch-\(UUID().uuidString)")
        defer { try? FileManager.default.removeItem(at: root) }
        let (cold, warm) = (root.appending(path: "cold"), root.appending(path: "warm"))
        let answer = Data(#"{"keys": [{"k": "queue", "rev": 1, "screen": \#(screen)}]}"#.utf8)
        var last = Replica()
        last.hello(Hello(epoch: "e", keys: 16, sid: "s", v: last.v))
        last.open("queue")
        _ = last.synced(last.have, try JSONDecoder().decode(Synced.self, from: answer))
        var saved = SavedScreens(in: warm)
        saved.keep("queue")
        try saved.save(last)
        _ = try firstRow(cold, answer)
        for p in profiles {
            let wire = 2 * p.rttMs + (p.downKbps.map { Double(answer.count) * 8 / $0 } ?? 0)
            for (cache, dir, waits) in [("cold", cold, true), ("warm", warm, false)] {
                let runs = try (0..<3).map { _ in try firstRow(dir, waits ? answer : nil) }.sorted()
                let took = (waits ? wire : 0) + runs[1] * p.cpu
                print("| BlocksUI launch to first row, \(p.name), cache \(cache) | \(String(format: "%.1f", took)) ms | tracked |")
            }
        }
    }
}
