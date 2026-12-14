import Blocks
import BlocksSnapshot
import Foundation
import XCTest

@MainActor
final class PropTests: XCTestCase {
    private let root = URL(fileURLWithPath: #filePath).deletingLastPathComponent().appendingPathComponent("../../..")

    private func cases() throws -> [JSONValue] {
        let env = ProcessInfo.processInfo.environment
        let path = env["BLOCKS_PROP_CORPUS"] ?? "fixtures/prop/cases.json"
        let url = path.hasPrefix("/") ? URL(fileURLWithPath: path) : root.appendingPathComponent(path)
        guard case .array(let all)? = try JSONDecoder().decode(JSONValue.self, from: Data(contentsOf: url))["cases"] else {
            return []
        }
        guard let only = env["BLOCKS_PROP_SEED"].flatMap(Double.init) else { return all }
        return all.filter { $0["seed"] == .number(only) }
    }

    private func faults(_ c: JSONValue) throws -> [String] {
        var out: [String] = []
        var screen = try (c["screen"] ?? .null).decode(Block.self)
        let start = screen
        guard case .array(let steps)? = c["steps"] else { return ["no steps"] }
        for (i, ops) in steps.enumerated() {
            do { try screen.apply(try ops.decode([Op].self)) } catch { return out + ["step \(i): apply refused the crate's diff: \(error)"] }
        }
        if try JSONValue(screen) != c["after"] { out.append("apply(diff(a, b), a) is not b") }
        for (name, b) in [("before", start), ("after", screen)] {
            let run = try Snapshot(b).run([], name: name, check: true)
            out += run.faults.filter { $0.contains(" render/no-name ") }
        }
        return out
    }

    func testSeededScreensAndTheCratesDiffsApplyAndDrawInSwiftUIKeepingRoleAndName() throws {
        let all = try cases()
        XCTAssertFalse(all.isEmpty, "no cases")
        let bad = try all.enumerated().compactMap { i, c -> String? in
            let f = try faults(c)
            guard !f.isEmpty, case .number(let s)? = c["seed"] else { return nil }
            let seed = Int(s)
            return "seed \(seed) (case \(i) of \(all.count)): \(f.joined(separator: "; "))\n  replay only it: BLOCKS_PROP_SEED=\(seed) swift test --filter PropTests"
        }
        XCTAssertEqual(bad, [], "\(bad.count) of \(all.count) cases failed:\n\(bad.joined(separator: "\n"))")
    }
}
