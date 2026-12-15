import AppKit
import Blocks
import BlocksSnapshot
@testable import BlocksUI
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

    func testAToastWhoseIdIsShowingChangesInPlaceAndRestartsItsClockWithNothingQueued() throws {
        let q = Toasts { _ in }
        q.say(try toast(#"{"id": "sync", "title": "Syncing", "tone": "ok"}"#))
        let id = q.shown?.id
        for _ in 0..<3 { q.pass(Toasts.tick) }
        q.say(try toast(#"{"title": "other"}"#))
        q.say(try toast(#"{"id": "sync", "title": "Sync failed", "tone": "warn"}"#))
        XCTAssertEqual([q.shown?.id, q.shown?.left, q.shown?.life], [id, 6000, 6000])
        XCTAssertEqual([text(q), q.shown?.toast.tone?.rawValue], ["Sync failed", "warn"])
        XCTAssertEqual(q.waiting.map(\.title), ["other"])
        for _ in 0..<5 { q.pass(Toasts.tick) }
        XCTAssertEqual(text(q), "Sync failed")
    }

    func testAToastWhoseIdIsWaitingReplacesItInItsPlaceAndAnUnknownIdIsNew() throws {
        let q = Toasts { _ in }
        for json in [#"{"title": "a"}"#, #"{"id": "x", "title": "x1"}"#, #"{"title": "b"}"#, #"{"id": "x", "title": "x2"}"#, #"{"id": "y", "title": "y"}"#] {
            q.say(try toast(json))
        }
        XCTAssertEqual(q.waiting.map(\.title), ["x2", "b", "y"])
        q.dismiss()
        q.pass(Toasts.gap)
        q.dismiss()
        q.say(try toast(#"{"id": "x", "title": "x3"}"#))
        XCTAssertEqual(q.waiting.map(\.title), ["b", "y", "x3"], "x is gone, so x3 queues as new")
    }

    func testAPendingToastShowsOnlyAfter400ms() throws {
        let q = Toasts { _ in }
        let fast = q.pend()
        q.pass(320)
        q.settle(fast, with: try toast(#"{"title": "Archived", "tone": "ok"}"#))
        XCTAssertEqual([text(q), q.shown.map { "\($0.pending)" }], ["Archived", "false"])
        q.pass(1000)
        XCTAssertEqual(text(q), "Archived", "no pending toast ever flashes")
        let r = Toasts { _ in }
        let slow = r.pend("Archiving…")
        r.pass(399)
        XCTAssertNil(r.shown)
        XCTAssertEqual(r.wake, 1)
        r.pass(1)
        XCTAssertEqual([text(r), r.shown?.toast.tone?.rawValue, r.shown.map { "\($0.pending) \($0.life)" }], ["Archiving…", "working", "true 0"])
        r.settle(slow, with: nil)
        r.pass(599)
        XCTAssertEqual(text(r), "Archiving…", "it stands 600 ms")
        r.pass(1)
        XCTAssertNil(r.shown, "an answer with no toast lets it go")
    }

    func testAPendingToastStands600msThenChangesInPlaceIntoTheAnswer() throws {
        let q = Toasts { _ in }
        let p = q.pend()
        q.pass(Toasts.delay)
        let id = q.shown?.id
        q.dismiss()
        XCTAssertFalse(q.swiped(by: 60, of: 64, speed: 900))
        q.pass(300)
        q.settle(p, with: try toast(#"{"title": "Archived", "tone": "ok", "undo": {"action": "unarchive"}}"#))
        q.pass(299)
        XCTAssertEqual(text(q), "Working…")
        q.pass(1)
        XCTAssertEqual([q.shown?.id, q.shown?.life], [id, 8000])
        XCTAssertEqual([text(q), q.shown.map { "\($0.pending)" }], ["Archived", "false"])
        let r = Toasts { _ in }
        let late = r.pend()
        r.pass(Toasts.delay)
        r.pass(Toasts.hold + 50)
        r.settle(late, with: try toast(#"{"title": "Declined", "tone": "bad"}"#))
        XCTAssertEqual([text(r), r.shown?.toast.tone?.rawValue], ["Declined", "bad"])
    }

    func testAPendingToastQueuesAndItsAnswerReplacesItInItsPlace() throws {
        let q = Toasts { _ in }
        q.say(try toast(#"{"title": "a"}"#))
        let p = q.pend()
        q.pass(Toasts.delay)
        q.say(try toast(#"{"title": "b"}"#))
        XCTAssertEqual(q.waiting.map(\.title), ["Working…", "b"])
        q.settle(p, with: try toast(#"{"title": "done"}"#))
        XCTAssertEqual(q.waiting.map(\.title), ["done", "b"])
    }

    func testASwipeDownPast40PercentOrAFlickDismissesAndAShortSlowOneStays() throws {
        for (dy, speed, gone) in [(22.0, 100.0, false), (26.0, 100.0, true), (10.0, 600.0, true), (-30.0, 0.0, false)] {
            let q = Toasts { _ in }
            q.say(try toast(#"{"title": "a"}"#))
            XCTAssertEqual(q.swiped(by: dy, of: 64, speed: speed), gone, "\(dy) at \(speed)")
            XCTAssertEqual(q.shown == nil, gone)
        }
        XCTAssertEqual([Toasts.follow(22), Toasts.follow(-12), Toasts.follow(-30)], [22, -4, -8])
    }

    func testSpringEasingIsASwiftUISpringOfBounce02AndTheCurvesStayBeziers() {
        let spring = bezier(blocksCurves["spring"] ?? "")
        XCTAssertEqual(eased(spring, 0.16), .spring(duration: 0.16, bounce: 0.2))
        XCTAssertEqual(eased(bezier(blocksCurves["standard"] ?? ""), 0.16), .timingCurve(0.2, 0, 0, 1, duration: 0.16))
    }

    func testAnInlineToastStaysWhenItsUndoFailsAndGoesWhenItIsSent() async throws {
        let block = try JSONDecoder().decode(
            Block.self, from: Data(#"{"type": "toast", "id": "t", "title": "Archived", "undo": {"action": "unarchive"}}"#.utf8))
        for answer in [false, true] {
            var sent: [BlockAction] = []
            let seen = PickSeen()
            let view = BlocksView(block, source: .core, acted: { sent.append($0); return answer })
                .frame(width: 390, height: 200, alignment: .topLeading).environment(\.look, Look(still: true)).reportsBlocks()
                .overlayPreferenceValue(DrawnBlocks.self) { blocks in GeometryReader { seen.keep(blocks.blocks, $0) } }
            let host = NSHostingView(rootView: AnyView(view))
            let window = PickWindow(
                contentRect: CGRect(x: 0, y: 0, width: 390, height: 200), styleMask: [], backing: .buffered, defer: false)
            window.contentView = host
            window.setFrameOrigin(CGPoint(x: -10_000, y: -10_000))
            window.orderFrontRegardless()
            window.makeKey()
            defer { window.orderOut(nil) }
            host.layout()
            let shown = try XCTUnwrap(seen.frames["t"])
            XCTAssertGreaterThan(shown.height, 0)
            for type in [NSEvent.EventType.leftMouseDown, .leftMouseUp] {
                let event = try XCTUnwrap(
                    NSEvent.mouseEvent(
                        with: type, location: CGPoint(x: shown.maxX - 30, y: window.frame.height - shown.midY), modifierFlags: [],
                        timestamp: ProcessInfo.processInfo.systemUptime, windowNumber: window.windowNumber, context: nil,
                        eventNumber: 0, clickCount: 1, pressure: 1))
                window.sendEvent(event)
                for _ in 0..<10 { await Task.yield() }
            }
            for _ in 0..<20 { await Task.yield() }
            host.layout()
            XCTAssertEqual(sent, [BlockAction(action: "unarchive", block: "t", values: [:])], "answer \(answer)")
            XCTAssertEqual((seen.frames["t"]?.height ?? 0) > 0, !answer, "answer \(answer)")
        }
    }
}
