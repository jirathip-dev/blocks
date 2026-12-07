import Blocks
import BlocksUI
import Foundation
import XCTest

final class SavedScreensTests: XCTestCase {
    private var dir: URL!

    override func setUpWithError() throws {
        dir = FileManager.default.temporaryDirectory.appending(path: "saved-\(UUID().uuidString)")
    }

    override func tearDownWithError() throws {
        try? FileManager.default.removeItem(at: dir)
    }

    private func json<T: Decodable>(_ type: T.Type, _ s: String) throws -> T {
        try JSONDecoder().decode(type, from: Data(s.utf8))
    }

    private func screen(_ title: String) -> String {
        #"{"type": "screen", "id": "s", "blocks": [{"type": "list", "id": "l", "rows": [{"type": "row", "id": "a", "title": "\#(title)"}]}]}"#
    }

    private func hello(_ epoch: String = "e") throws -> Hello {
        try json(Hello.self, #"{"v": \#(blocksSchemaVersion), "sid": "s", "epoch": "\#(epoch)", "keys": 16}"#)
    }

    private func store() -> SavedScreens {
        var saved = SavedScreens(in: dir)
        saved.keep("queue")
        return saved
    }

    private func lastRun() throws {
        var replica = Replica()
        replica.hello(try hello())
        replica.open("queue")
        replica.open("chat")
        let sent = replica.have
        let answer = #"{"keys": [{"k": "queue", "rev": 3, "screen": \#(screen("Kept"))}, {"k": "chat", "rev": 9, "screen": \#(screen("Private"))}]}"#
        XCTAssertEqual(replica.synced(sent, try json(Synced.self, answer)), [.replaced, .replaced])
        try store().save(replica)
    }

    private func launch() -> Replica {
        var replica = Replica()
        replica.open("queue")
        replica.open("chat")
        store().restore(into: &replica)
        return replica
    }

    func testAKeptScreenDrawsFromDiskBeforeTheStreamAnswersAndAnotherIsNeverWritten() throws {
        try lastRun()
        XCTAssertEqual(try FileManager.default.contentsOfDirectory(atPath: dir.path), ["queue.json"])
        let replica = launch()
        XCTAssertEqual(replica.screen("queue"), try json(Block.self, screen("Kept")))
        XCTAssertNil(replica.screen("chat"))
        XCTAssertEqual(replica.have, [Have(k: "chat"), Have(k: "queue", rev: 3)])
    }

    private func answered(_ state: String) throws -> (Took, Block?) {
        try lastRun()
        var replica = launch()
        replica.hello(try hello())
        let sent = replica.have
        let took = replica.synced(sent, try json(Synced.self, #"{"keys": [\#(state)]}"#))
        return (took.first ?? .gap, replica.screen("queue"))
    }

    func testTheHeldRevAnsweredWithNothingKeepsTheSavedScreen() throws {
        let (took, drawn) = try answered(#"{"k": "queue", "rev": 3}"#)
        XCTAssertEqual(took, .old)
        XCTAssertEqual(drawn, try json(Block.self, screen("Kept")))
    }

    func testTheHeldRevAnsweredWithTheOpsSincePatchesTheSavedScreen() throws {
        let (took, drawn) = try answered(#"{"k": "queue", "rev": 5, "ops": [{"op": "merge", "id": "a", "fields": {"title": "Since"}}]}"#)
        XCTAssertEqual(took, .patched)
        XCTAssertEqual(drawn, try json(Block.self, screen("Since")))
    }

    func testTheHeldRevAnsweredWithTheWholeScreenReplacesTheSavedScreen() throws {
        let (took, drawn) = try answered(#"{"k": "queue", "rev": 40, "screen": \#(screen("Whole"))}"#)
        XCTAssertEqual(took, .replaced)
        XCTAssertEqual(drawn, try json(Block.self, screen("Whole")))
    }

    func testANewEpochStillDrawsTheSavedScreenButAsksForItWhole() throws {
        try lastRun()
        var replica = launch()
        replica.hello(try hello("restarted"))
        XCTAssertEqual(replica.screen("queue"), try json(Block.self, screen("Kept")))
        XCTAssertEqual(replica.have, [Have(k: "chat"), Have(k: "queue")])
    }

    func testASavedScreenFromAnotherVersionOrSchemaIsDroppedNeverDrawn() throws {
        try FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
        let file = dir.appending(path: "queue.json")
        for saved in [
            #"{"v": \#(blocksSchemaVersion - 1), "epoch": "e", "rev": 3, "screen": \#(screen("Old"))}"#,
            #"{"v": \#(blocksSchemaVersion), "epoch": "e", "rev": 3, "screen": {"type": "screen", "id": "s", "blocks": [{"type": "list", "id": "l", "rows": 7}]}}"#,
        ] {
            try Data(saved.utf8).write(to: file)
            let replica = launch()
            XCTAssertNil(replica.screen("queue"), saved)
            XCTAssertEqual(replica.have, [Have(k: "chat"), Have(k: "queue")], saved)
            XCTAssertFalse(FileManager.default.fileExists(atPath: file.path), saved)
        }
    }
}
