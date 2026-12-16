import BlocksMonkey
import XCTest

final class MonkeyHostUITests: XCTestCase {
    private static let seeds: [UInt64] = [1, 2, 3]
    private static let steps = 25
    private static let passing: XCUIAccessibilityAuditType = [.elementDetection, .trait]

    @MainActor
    private func app(_ screen: String) -> XCUIApplication {
        let root = URL(fileURLWithPath: #filePath).deletingLastPathComponent().deletingLastPathComponent()
        let app = XCUIApplication()
        app.launchEnvironment["BLOCKS_SCREEN"] = root.appendingPathComponent(screen).standardized.path
        return app
    }

    @MainActor
    private func failure(_ monkey: Monkey, _ screen: String) throws -> MonkeyFailure {
        do {
            let taps = try monkey.run(app(screen))
            throw XCTSkip("expected a failure, the monkey tapped \(taps)")
        } catch let failure as MonkeyFailure {
            return failure
        }
    }

    @MainActor
    func testTheFixedSeedsRunCleanAndReplayTheSameTaps() throws {
        for seed in Self.seeds {
            let monkey = Monkey(seed: seed, steps: Self.steps, audit: Self.passing)
            let first = try monkey.run(app("../../fixtures/screens/ledger.json"))
            let again = try monkey.run(app("../../fixtures/screens/ledger.json"))
            XCTAssertEqual(first.count, Self.steps, "monkey seed \(seed)")
            XCTAssertEqual(first, again, "monkey seed \(seed) replayed other taps")
        }
    }

    @MainActor
    func testAnAuditIssueFailsNamingTheSeedAndStep() throws {
        let failure = try failure(Monkey(seed: 4, steps: 1, audit: .dynamicType), "../../fixtures/screens/ledger.json")
        XCTAssertEqual([failure.seed, UInt64(failure.step)], [4, 0])
        XCTAssertTrue(failure.description.hasPrefix("monkey seed 4 step 0: accessibility audit: "), failure.description)
    }

    @MainActor
    func testACrashFailsNamingTheSeedAndStep() throws {
        let crashed = XCTExpectedFailure.Options()
        crashed.issueMatcher = { $0.compactDescription == "dev.blocks.MonkeyHost crashed" }
        XCTExpectFailure("the host app crashes on purpose", options: crashed)
        let failure = try failure(Monkey(seed: 5, steps: 2, audit: Self.passing), "screens/crash.json")
        XCTAssertEqual(failure.description, "monkey seed 5 step 1: the app crashed")
    }

    @MainActor
    func testAHangFailsNamingTheSeedAndStep() throws {
        let failure = try failure(Monkey(seed: 6, steps: 2, hang: .seconds(5), audit: Self.passing), "screens/hang.json")
        XCTAssertTrue(failure.description.hasPrefix("monkey seed 6 step 1: no settled UI"), failure.description)
    }
}
