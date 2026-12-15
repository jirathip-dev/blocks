import Blocks
@testable import BlocksUI
import Foundation
import XCTest

@MainActor
final class MoodTests: XCTestCase {
    private let poses = URL(fileURLWithPath: #filePath).deletingLastPathComponent()
        .appendingPathComponent("../../../fixtures/mood/poses.json")

    private func near(_ p: MoodPose, _ want: [Double], _ said: String) {
        XCTAssertEqual(p.turn, want[1], accuracy: 1e-3, "\(said) at \(want[0])")
        XCTAssertEqual(p.lift, want[2], accuracy: 1e-3, "\(said) at \(want[0])")
    }

    func testEachMoodDrawsTheSampledPosesTheCrateWrote() throws {
        let all = try XCTUnwrap(JSONSerialization.jsonObject(with: Data(contentsOf: poses)) as? [String: Any])
        let moods = try XCTUnwrap(all["moods"] as? [String: [[Double]]])
        XCTAssertEqual(Set(moods.keys), Set(Mood.all.map(\.rawValue)))
        for (name, samples) in moods {
            for s in samples { near(Mood(rawValue: name).pose(s[0]), s, name) }
        }
        let change = try XCTUnwrap(all["change"] as? [String: Any])
        let was = try XCTUnwrap(change["was"] as? [Double])
        for s in try XCTUnwrap(change["poses"] as? [[Double]]) {
            near(Mood.busy.after(MoodPose(turn: was[0], lift: was[1]), s[0]), s, "a change to busy")
        }
    }

    func testReduceMotionDrawsEveryMoodStillAtRestAndNothingRepaints() {
        let born = Date(timeIntervalSince1970: 0)
        let tiles = Tiles.default
        let moving = MoodMotion(still: false, beat: tiles.settle, ease: [0.2, 0, 0, 1])
        let reduced = MoodMotion(still: true, beat: tiles.settle, ease: [0.2, 0, 0, 1])
        let noMotion = MoodMotion(still: false, beat: 0, ease: [0.2, 0, 0, 1])
        for mood in Mood.all where mood != .idle {
            let seen = Moods.Seen(mood: mood, born: born, was: nil)
            let peak = born.addingTimeInterval(tiles.settle * (mood == .curious ? 4 : 1))
            XCTAssertNotEqual(moving.pose(seen, at: peak), .rest, mood.rawValue)
            XCTAssertTrue(moving.moves(seen, at: peak), mood.rawValue)
            for still in [reduced, noMotion] {
                XCTAssertEqual(still.pose(seen, at: peak), .rest, mood.rawValue)
                XCTAssertFalse(still.moves(seen, at: peak), mood.rawValue)
            }
        }
    }

    func testAChangedMoodEasesBackFromThePoseItDrewThenPlaysAndTheSameMoodKeepsItsPlace() {
        let moods = Moods()
        let motion = MoodMotion(still: false, beat: 0.16, ease: [])
        let t0 = Date(timeIntervalSince1970: 0)
        let first = moods.saw("s:m", .curious, at: t0, motion)
        XCTAssertNil(first.was)
        XCTAssertEqual(moods.saw("s:m", .curious, at: t0.addingTimeInterval(1), motion).born, t0, "the same mood keeps its place")
        let changed = moods.saw("s:m", .busy, at: t0.addingTimeInterval(0.16 * 5), motion)
        XCTAssertEqual(changed.was, MoodPose(turn: -10, lift: -0.25))
        XCTAssertEqual(motion.pose(changed, at: changed.born), MoodPose(turn: -10, lift: -0.25), "it starts from the tilt")
        let rested = motion.pose(changed, at: changed.born.addingTimeInterval(0.16 * 2))
        XCTAssertEqual(rested.turn, 0, accuracy: 1e-3, "then rests before it pecks")
        XCTAssertEqual(rested.lift, 0, accuracy: 1e-3, "then rests before it pecks")
    }
}
