import Blocks
import BlocksUI
import Foundation
import SwiftUI
import XCTest

@MainActor
final class ToastsTests: XCTestCase {
    private func toast(_ json: String) throws -> Toast {
        try JSONDecoder().decode(Toast.self, from: Data(json.utf8))
    }

    private var text: (Toasts) -> String? { { $0.shown?.toast.title } }

    func testAToastLastsByItsToneAndBadStaysUntilDismissed() throws {
        for (json, ms) in [
            (#"{"title": "Copied"}"#, 4000),
            (#"{"title": "Sent", "tone": "ok"}"#, 4000),
            (#"{"title": "Offline", "tone": "warn"}"#, 6000),
            (#"{"title": "Archived", "tone": "ok", "undo": {"action": "unarchive"}}"#, 8000),
        ] {
            let q = Toasts { _ in }
            let t = try toast(json)
            q.say(t)
            for _ in 0..<(ms / Toasts.tick - 1) { q.pass(Toasts.tick) }
            XCTAssertEqual(text(q), t.title, "\(t.title) at \(ms - 1000)")
            q.pass(Toasts.tick)
            XCTAssertNil(q.shown, "\(t.title) gone at \(ms)")
        }
        let q = Toasts { _ in }
        q.say(try toast(#"{"title": "Declined", "tone": "bad"}"#))
        for _ in 0..<60 { q.pass(Toasts.tick) }
        XCTAssertEqual([text(q), q.shown.map { "\($0.life)" }], ["Declined", "0"])
        q.dismiss()
        XCTAssertNil(q.shown)
    }

    func testTheTimeLeftShrinksEachSecondAndStopsWhileHeld() throws {
        let q = Toasts { _ in }
        q.say(try toast(#"{"title": "Sent", "tone": "ok"}"#))
        q.pass(Toasts.tick)
        XCTAssertEqual(q.shown.map { Double($0.left) / Double($0.life) }, 0.75)
        q.held = true
        for _ in 0..<20 { q.pass(Toasts.tick) }
        XCTAssertEqual(text(q), "Sent")
        q.held = false
        for _ in 0..<3 { q.pass(Toasts.tick) }
        XCTAssertNil(q.shown)
    }

    func testOneShowsAtATimeThreeWaitAFourthDropsTheOldestNotBadAndTheNextShows160msAfterAClose() throws {
        let q = Toasts { _ in }
        q.say(try toast(#"{"title": "a"}"#))
        for json in [#"{"title": "b"}"#, #"{"title": "c", "tone": "bad"}"#, #"{"title": "d"}"#, #"{"title": "e"}"#] {
            q.say(try toast(json))
        }
        XCTAssertEqual(text(q), "a")
        XCTAssertEqual(q.waiting.map(\.title), ["c", "d", "e"])
        q.dismiss()
        XCTAssertNil(q.shown)
        q.pass(159)
        XCTAssertNil(q.shown)
        q.pass(1)
        XCTAssertEqual([text(q), "\(q.waiting.count)"], ["c", "2"])
        q.dismiss()
        q.pass(Toasts.gap)
        XCTAssertEqual(text(q), "d")
        q.say(try toast(#"{"title": "undone"}"#), first: true)
        XCTAssertEqual([text(q), "\(q.waiting.count)"], ["undone", "1"])
    }

    func testUndoSendsOnceClosesWhenSentStaysWhenNotAndAnEmptyToastReadsDone() async throws {
        let q = Toasts { _ in }
        let out = Out()
        q.say(try toast(#"{"title": "Removed", "undo": {"label": "put back", "action": "restore", "values": {"id": "7"}}}"#))
        let send: @MainActor (BlockAction) async -> Bool = { a in
            XCTAssertEqual(q.shown?.busy, true, "busy while the undo is out")
            await q.undo { _ in XCTFail("a second undo while one is out"); return true }
            out.sent.append(a)
            return out.answer
        }
        await q.undo(send)
        XCTAssertEqual(out.sent, [BlockAction(action: "restore", values: ["id": .string("7")])])
        XCTAssertEqual([text(q), q.shown.map { "\($0.busy)" }], ["Removed", "false"])
        out.answer = true
        await q.undo(send)
        XCTAssertNil(q.shown)
        q.say(try toast(#"{"title": ""}"#))
        XCTAssertEqual(text(q), "Done")
    }

    @MainActor private final class Out {
        var sent: [BlockAction] = []
        var answer = false
        var said: [(String, AttributeScopes.AccessibilityAttributes.AnnouncementPriorityAttribute.Value?)] = []
    }

    func testBadIsAnnouncedAtOnceAndOtherTonesPolitely() throws {
        let out = Out()
        let q = Toasts { out.said.append((String($0.characters), $0.accessibilitySpeechAnnouncementPriority)) }
        q.say(try toast(#"{"title": "Declined", "tone": "bad"}"#))
        q.say(try toast(#"{"title": "Sent", "tone": "ok"}"#))
        XCTAssertEqual(out.said.map(\.0), ["Declined"], "a waiting toast is not read until it shows")
        q.dismiss()
        q.pass(Toasts.gap)
        q.say(try toast(#"{"title": "Offline", "tone": "warn"}"#), first: true)
        XCTAssertEqual(out.said.map(\.0), ["Declined", "Sent", "Offline"])
        XCTAssertEqual(out.said.map(\.1), [.high, .default, .default])
    }
}
