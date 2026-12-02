import Blocks
import BlocksSnapshot
import Foundation
import XCTest

@MainActor
final class ClockTests: XCTestCase {
    private let screen = """
        {"type": "screen", "id": "clock", "title": "Clock", "blocks": [
          {"type": "composer", "id": "say", "action": "say", "placeholder": "message the team", "working": {"since": "2026-01-01T08:59:55Z"}},
          {"type": "text", "id": "due", "markdown": "lapses in {rel}", "until": "2026-01-01T09:13:00Z"}
        ]}
        """
    private let minute = PlanClock(now: "2026-01-01T09:01:00Z")

    private func png(_ clock: PlanClock? = nil, _ steps: [Step] = []) throws -> SnapshotRun {
        let block = try JSONDecoder().decode(Block.self, from: Data(screen.utf8))
        let snapshot = clock.map { Snapshot(block).clocked($0) } ?? Snapshot(block)
        return try snapshot.run(steps)
    }

    func testWithNoClockEveryRunDrawsAtTheOneFixedTime() throws {
        let first = try png().pngs["shot"]
        XCTAssertNotNil(first)
        XCTAssertEqual(first, try png().pngs["shot"])
        XCTAssertEqual(first, try png(.standard).pngs["shot"])
        XCTAssertNotEqual(first, try png(minute).pngs["shot"])
    }

    func testATimerShotAtTwoOffsetsDrawsEachOffsetsFrame() throws {
        let run = try png(nil, [.shot(StepShot(name: "start")), .clock(StepClock(ms: 60000)), .shot(StepShot(name: "minute"))])
        XCTAssertEqual(run.pngs["start"], try png().pngs["shot"])
        XCTAssertEqual(run.pngs["minute"], try png(minute).pngs["shot"])
        XCTAssertEqual(run.pngs["minute"], try png(PlanClock(elapsed: 60000, now: PlanClock.standard.now)).pngs["shot"])
        XCTAssertNotEqual(run.pngs["start"], run.pngs["minute"])
    }

    func testAPlanRunsClockIsTheTimeItIsDrawnAt() throws {
        let dir = FileManager.default.temporaryDirectory.appendingPathComponent("clock-\(UUID().uuidString)")
        let file = dir.appendingPathComponent("clock.json")
        try FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
        try Data(screen.utf8).write(to: file)
        let run = PlanRun(clock: minute, css: [], kinds: [], name: "late", probes: false, screen: file.path, scripts: [], size: "390x844", steps: [])
        try Snapshot.plan(Plan(out: dir.path, runs: [run]))
        XCTAssertEqual(try Data(contentsOf: dir.appendingPathComponent("late/clock.png")), try png(minute).pngs["shot"])
    }
}
