import Blocks
@testable import BlocksUI
import XCTest

final class PersonalTranscriptTests: XCTestCase {
    private func tool(_ name: String, _ state: ToolState) -> Block {
        .tool(.init(name: name, state: state))
    }

    func testRunsRespectStateAndMessageOrder() {
        let search = tool("Search", .done)
        let read = tool("Read", .running)
        let failed = tool("Run", .failed)
        let text = Block.text(.init(text: "Result"))
        let blocks = [search, search, text, read, read, failed, failed, search]
        let runs = PersonalTranscript.runs(blocks)
        XCTAssertEqual(runs.map { $0.end - $0.start }, [2, 1, 2, 1, 1, 1])
        XCTAssertEqual(runs.map(\.grouped), [true, false, true, true, true, true])
        XCTAssertEqual(runs.flatMap { blocks[$0.start..<$0.end] }, blocks)
        XCTAssertEqual(PersonalTranscript.title([failed]), "Failed · Run")
        XCTAssertEqual(PersonalTranscript.title([read, read]), "2 tools · Read, Read")
        XCTAssertFalse(messageRuns([read, read]).contains(where: \.grouped))
    }

    func testDedicatedStepsAndDirectActionsRemainStandalone() {
        let steps: [Block] = [
            .tool(.init(kind: .plan, name: "Plan", state: .running)),
            .tool(.init(name: "Open", state: .done, tap: .init(action: "open"))),
        ]
        XCTAssertEqual(PersonalTranscript.runs(steps).map(\.grouped), [false, false])
    }

    func testOnlyStandaloneActivityMovesToTheWorkingComposer() {
        let activity = Activity(phrase: "Reading the deck", since: "2026-12-14T09:40:00Z")
        let status = Block.message(.init(activity: activity, name: "Agent", role: .agent))
        let reply = Block.message(.init(activity: activity, blocks: [tool("Read", .done)], name: "Agent", role: .agent))
        let composer = Block.composer(.init(action: "send", look: .pill, working: .init(since: activity.since)))
        let log = Block.section(.init(blocks: [reply, status]))
        let input = [log, composer]
        let result = PersonalTranscript(input, personal: true)
        XCTAssertEqual(result.activity, activity)
        XCTAssertEqual(result.blocks, [.section(.init(blocks: [reply])), composer])
        XCTAssertEqual(PersonalTranscript(input, personal: false).blocks, input)
        XCTAssertEqual(PersonalTranscript([log], personal: true).blocks, [log])
        XCTAssertNil(PersonalTranscript(result.blocks, personal: true).activity)
    }
}
