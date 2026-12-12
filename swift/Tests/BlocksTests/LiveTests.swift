import AppKit
import Blocks
import BlocksUI
import Foundation
import SwiftUI
import XCTest

private struct Name: View {
    @State private var text = ""

    var body: some View { SwiftUI.TextField("Name", text: $text) }
}

private final class Keyed: NSWindow {
    override var canBecomeKey: Bool { true }
}

@MainActor
private final class Frames {
    var all: [String: CGRect] = [:]

    func keep(_ blocks: [DrawnBlock], _ proxy: GeometryProxy) -> Color {
        func walk(_ b: DrawnBlock) {
            if let id = b.id { all[id] = proxy[b.bounds] }
            b.children.forEach(walk)
        }
        blocks.forEach(walk)
        return .clear
    }
}

@MainActor
final class LiveTests: XCTestCase {
    private func block(_ json: String) throws -> Block { try JSONDecoder().decode(Block.self, from: Data(json.utf8)) }

    private func hosted(_ view: some View, width: CGFloat = 390) -> (NSHostingView<AnyView>, NSWindow) {
        let host = NSHostingView(rootView: AnyView(view.frame(width: width, height: 600).environment(\.look, Look(still: true))))
        let window = Keyed(contentRect: CGRect(x: 0, y: 0, width: width, height: 600), styleMask: [], backing: .buffered, defer: false)
        window.contentView = host
        window.setFrameOrigin(CGPoint(x: -10_000, y: -10_000))
        window.orderFrontRegardless()
        window.makeKey()
        host.layout()
        return (host, window)
    }

    private func fields(_ view: NSView) -> [NSTextField] {
        view.subviews.flatMap { sub in (sub as? NSTextField).map { [$0] } ?? fields(sub) }
    }

    private func click(_ window: NSWindow, _ frames: Frames, _ id: String, top: Bool = false, bottom: Bool = false, end: Bool = false, start: Bool = false) async throws {
        let rect = try XCTUnwrap(frames.all[id], "no block \(id)")
        let y = top ? rect.minY + 6 : bottom ? rect.maxY - 14 : rect.midY
        let at = CGPoint(x: end ? rect.maxX - 30 : start ? rect.minX + 34 : rect.midX, y: window.frame.height - y)
        for type in [NSEvent.EventType.leftMouseDown, .leftMouseUp] {
            let event = try XCTUnwrap(
                NSEvent.mouseEvent(
                    with: type, location: at, modifierFlags: [], timestamp: ProcessInfo.processInfo.systemUptime, windowNumber: window.windowNumber, context: nil,
                    eventNumber: 0, clickCount: 1, pressure: 1))
            window.sendEvent(event)
            for _ in 0..<10 { await Task.yield() }
        }
    }

    func testATypedFieldKeepsItsTextAndFocusWhenABlockIsInsertedAboveIt() async throws {
        let apps = try AppBlocks(["name": { _ in AnyView(Name()) }])
        let one = try block(#"{"type": "screen", "id": "s", "blocks": [{"type": "name", "id": "who"}]}"#)
        var two = one
        let insert = #"[{"op": "insert", "into": "s", "before": "who", "block": {"type": "text", "id": "t", "text": "New"}}]"#
        try two.apply(try JSONDecoder().decode([Op].self, from: Data(insert.utf8)))
        let (host, window) = hosted(BlocksView(one, source: .core).appBlocks(apps))
        defer { window.orderOut(nil) }
        let field = try XCTUnwrap(fields(host).first)
        XCTAssertTrue(window.makeFirstResponder(field))
        field.currentEditor()?.insertText("Ada")
        for _ in 0..<5 { await Task.yield() }
        host.rootView = AnyView(BlocksView(two, source: .core).appBlocks(apps).frame(width: 390, height: 600).environment(\.look, Look(still: true)))
        host.layout()
        for _ in 0..<5 { await Task.yield() }
        let after = try XCTUnwrap(fields(host).first)
        XCTAssertEqual(after.stringValue, "Ada")
        XCTAssertNotNil(after.currentEditor(), "the field keeps the focus")
    }

    func testATapOpenGoesBesideWhenTheAppSetsItAndAPendingActionsButtonIsDisabled() async throws {
        let screen = try block(
            #"""
            {"type": "screen", "id": "s", "blocks": [
              {"type": "row", "id": "open", "title": "Issue 12", "tap": {"open": "/issues/12"}},
              {"type": "row", "id": "sheet", "title": "Settings", "tap": {"sheet": "/settings"}},
              {"type": "button", "id": "go", "label": "Approve", "action": "approve"},
              {"type": "button", "id": "no", "label": "Reject", "action": "reject"}]}
            """#)
        var (beside, opened, sent) = ([String](), [String](), [String]())
        let view = BlocksView(
            screen, source: .core, act: { sent.append($0.action) }, open: { opened.append($0) }, openBeside: { beside.append($0) },
            pending: ["approve"])
        let frames = Frames()
        let (host, window) = hosted(
            view.frame(width: 390, height: 600, alignment: .topLeading).reportsBlocks()
                .overlayPreferenceValue(DrawnBlocks.self) { blocks in GeometryReader { frames.keep(blocks.blocks, $0) } })
        defer { window.orderOut(nil) }
        host.layout()
        for id in ["open", "sheet", "go", "no"] { try await click(window, frames, id) }
        XCTAssertEqual(beside, ["/issues/12"])
        XCTAssertEqual(opened, ["/settings"])
        XCTAssertEqual(sent, ["reject"], "the pending approve does not send again")
    }

    func testAFoldingSectionsHeaderSendsFoldWithItsIdAndTheOtherStateAndAShutOneDrawsNoBlocks() async throws {
        let screen = try block(
            #"""
            {"type": "screen", "id": "s", "blocks": [
              {"type": "section", "id": "working", "header": "Working", "fold": {"open": true},
               "blocks": [{"type": "text", "id": "w1", "markdown": "impl 12"}]},
              {"type": "section", "id": "needs", "header": "Needs approval", "fold": {"open": false},
               "blocks": [{"type": "text", "id": "n1", "markdown": "ask 4"}]}]}
            """#)
        var sent = [BlockAction]()
        let frames = Frames()
        let (host, window) = hosted(
            BlocksView(screen, source: .core, act: { sent.append($0) })
                .frame(width: 390, height: 600, alignment: .topLeading).reportsBlocks()
                .overlayPreferenceValue(DrawnBlocks.self) { blocks in GeometryReader { frames.keep(blocks.blocks, $0) } })
        defer { window.orderOut(nil) }
        host.layout()
        XCTAssertNotNil(frames.all["w1"])
        XCTAssertNil(frames.all["n1"], "a shut section draws no blocks")
        try await click(window, frames, "working", top: true)
        try await click(window, frames, "needs", top: true)
        XCTAssertEqual(
            sent,
            [
                BlockAction(action: "fold", block: "working", values: ["open": .bool(false)]),
                BlockAction(action: "fold", block: "needs", values: ["open": .bool(true)]),
            ])
    }

    private func panes(_ width: CGFloat) throws -> (Frames, NSWindow, () -> [BlockAction]) {
        let screen = try block(
            #"""
            {"type": "screen", "id": "s", "blocks": [{"type": "section", "id": "panes", "columns": true, "blocks": [
              {"type": "section", "id": "form", "header": "Form", "fold": {"open": false}, "column": {"width": 300},
               "blocks": [{"type": "text", "id": "f1", "markdown": "name"}]},
              {"type": "section", "id": "doc", "header": "Document", "column": {"min": 320},
               "blocks": [{"type": "text", "id": "d1", "markdown": "page"}]},
              {"type": "section", "id": "editor", "header": "Editor", "column": {"width": 500, "min": 280, "max": 900}, "stretch": {"action": "resize", "name": "width"},
               "blocks": [{"type": "text", "id": "e1", "markdown": "source"}]}]}]}
            """#)
        var sent = [BlockAction]()
        let frames = Frames()
        let (host, window) = hosted(
            BlocksView(screen, source: .core, act: { sent.append($0) })
                .frame(width: width, height: 600, alignment: .topLeading).reportsBlocks()
                .overlayPreferenceValue(DrawnBlocks.self) { blocks in GeometryReader { frames.keep(blocks.blocks, $0) } },
            width: width)
        host.layout()
        return (frames, window, { sent })
    }

    func testColumnsSitSideBySideOnAWideWindowAndATapOnAStripSendsFoldOpen() async throws {
        let (frames, window, sent) = try panes(1440)
        defer { window.orderOut(nil) }
        for _ in 0..<10 { await Task.yield() }
        let (form, doc, editor) = try (XCTUnwrap(frames.all["form"]), XCTUnwrap(frames.all["doc"]), XCTUnwrap(frames.all["editor"]))
        XCTAssert(form.minX < doc.minX && doc.minX < editor.minX, "\(form) \(doc) \(editor)")
        XCTAssertEqual([form.minY, doc.minY], [editor.minY, editor.minY])
        XCTAssertEqual(editor.width, 500, accuracy: 1)
        XCTAssertLessThanOrEqual(form.width, 36)
        XCTAssertNil(frames.all["f1"], "a shut column is a strip with no blocks")
        try await click(window, frames, "form", top: true)
        XCTAssertEqual(sent(), [BlockAction(action: "fold", block: "form", values: ["open": .bool(true)])])
    }

    func testColumnsStackInOrderOnAPhone() async throws {
        let (frames, window, _) = try panes(390)
        defer { window.orderOut(nil) }
        for _ in 0..<10 { await Task.yield() }
        let (form, doc, editor) = try (XCTUnwrap(frames.all["form"]), XCTUnwrap(frames.all["doc"]), XCTUnwrap(frames.all["editor"]))
        XCTAssert(form.minY < doc.minY && doc.minY < editor.minY, "\(form) \(doc) \(editor)")
        XCTAssertEqual([form.minX, doc.minX], [editor.minX, editor.minX])
    }

    private func pixels(_ host: NSView, over rect: CGRect) -> Data? {
        let above = CGRect(x: rect.minX, y: rect.minY - 30, width: rect.width, height: 26)
        guard let rep = host.bitmapImageRepForCachingDisplay(in: above) else { return nil }
        host.cacheDisplay(in: above, to: rep)
        return rep.tiffRepresentation
    }

    func testAButtonsHintShowsATipOverItWhilePressedAndHeldEvenWhenDisabled() async throws {
        for enabled in [true, false] {
            let screen = try block(
                #"""
                {"type": "screen", "id": "s", "blocks": [{"type": "text", "id": "gap", "markdown": "a\n\nb\n\nc"},
                  {"type": "button", "id": "hint", "label": "Publish", "action": "publish", "enabled": \#(enabled), "hint": "Add a title before you publish"}]}
                """#)
            let frames = Frames()
            let (host, window) = hosted(
                BlocksView(screen, source: .core, act: { _ in })
                    .frame(width: 390, height: 600, alignment: .topLeading).reportsBlocks()
                    .overlayPreferenceValue(DrawnBlocks.self) { blocks in GeometryReader { frames.keep(blocks.blocks, $0) } })
            defer { window.orderOut(nil) }
            host.layout()
            let rect = try XCTUnwrap(frames.all["hint"], "no block hint")
            let rest = pixels(host, over: rect)
            let at = CGPoint(x: rect.minX + 20, y: window.frame.height - rect.midY)
            let press = { (type: NSEvent.EventType) in
                NSEvent.mouseEvent(
                    with: type, location: at, modifierFlags: [], timestamp: 0,
                    windowNumber: window.windowNumber, context: nil, eventNumber: 0, clickCount: 1, pressure: 1)
            }
            window.sendEvent(try XCTUnwrap(press(.leftMouseDown)))
            for _ in 0..<10 { await Task.yield() }
            host.layout()
            XCTAssertNotEqual(pixels(host, over: rect), rest, "enabled: \(enabled)")
            window.sendEvent(try XCTUnwrap(press(.leftMouseUp)))
        }
    }

    func testACardsButtonOrActSendsTheFormItNamesOverItsOwnValuesAndAButtonNamingNoneSendsItsOwn() async throws {
        let screen = try block(
            #"""
            {"type": "screen", "id": "s", "blocks": [
              {"type": "card", "id": "po-7", "title": "PO 7",
               "blocks": [
                 {"type": "form", "id": "note-7", "fields": [{"type": "text", "name": "note", "label": "Note", "lines": 2}],
                  "submit": {"label": "Done", "action": "done", "empty": true},
                  "beside": {"label": "Back", "action": "back", "values": {"decision": "back"}, "form": "note-7"}}],
               "buttons": [
                 {"type": "button", "id": "approve", "label": "Approve", "action": "decide", "values": {"decision": "approve"}, "form": "note-7"},
                 {"type": "button", "id": "later", "label": "Later", "action": "decide", "values": {"decision": "later"}}]}]}
            """#)
        var sent = [BlockAction]()
        let frames = Frames()
        let (host, window) = hosted(
            BlocksView(screen, source: .core, act: { sent.append($0) })
                .frame(width: 390, height: 600, alignment: .topLeading).reportsBlocks()
                .overlayPreferenceValue(DrawnBlocks.self) { blocks in GeometryReader { frames.keep(blocks.blocks, $0) } })
        defer { window.orderOut(nil) }
        host.layout()
        for _ in 0..<5 { await Task.yield() }
        let field = try XCTUnwrap(fields(host).first)
        XCTAssertTrue(window.makeFirstResponder(field))
        field.currentEditor()?.insertText("late")
        for _ in 0..<5 { await Task.yield() }
        host.layout()
        try await click(window, frames, "approve")
        try await click(window, frames, "later")
        try await click(window, frames, "note-7", bottom: true, start: true)
        XCTAssertEqual(
            sent.map(\.values),
            [
                ["decision": .string("approve"), "note": .string("late")],
                ["decision": .string("later")],
                ["decision": .string("back"), "note": .string("late")],
            ])
    }

    func testARowsTickSendsItsActionWithItsValuesAndTheNewStateAndADisabledTickSendsNothing() async throws {
        let screen = try block(
            #"""
            {"type": "screen", "id": "s", "blocks": [
              {"type": "row", "id": "doc", "title": "Technical", "tick": {"checked": true, "action": "tick-doc", "values": {"doc": "tech"}},
               "button": {"label": "Attach", "action": "attach"}, "menu": [{"label": "Remove", "action": "remove"}]},
              {"type": "row", "id": "off", "title": "Fixed", "tick": {"checked": true, "action": "tick-doc", "disabled": true}}]}
            """#)
        var sent = [BlockAction]()
        let frames = Frames()
        let (host, window) = hosted(
            BlocksView(screen, source: .core, act: { sent.append($0) })
                .frame(width: 390, height: 600, alignment: .topLeading).reportsBlocks()
                .overlayPreferenceValue(DrawnBlocks.self) { blocks in GeometryReader { frames.keep(blocks.blocks, $0) } })
        defer { window.orderOut(nil) }
        host.layout()
        XCTAssertGreaterThanOrEqual(try XCTUnwrap(frames.all["doc"]).height, 44)
        try await click(window, frames, "doc", start: true)
        try await click(window, frames, "off", start: true)
        XCTAssertEqual(sent, [BlockAction(action: "tick-doc", block: "doc", values: ["doc": .string("tech"), "checked": .bool(false)])])
    }

    func testAToastsUndoAtItsEndSendsTheUndoWithItsValuesThenTheToastCloses() async throws {
        let screen = try block(
            #"""
            {"type": "screen", "id": "s", "blocks": [
              {"type": "toast", "id": "archived", "tone": "ok", "title": "Archived 3 orders",
               "undo": {"action": "unarchive", "values": {"ids": ["o-4821"]}}}]}
            """#)
        var sent = [BlockAction]()
        let frames = Frames()
        let (host, window) = hosted(
            BlocksView(screen, source: .core, act: { sent.append($0) })
                .frame(width: 390, height: 600, alignment: .topLeading).reportsBlocks()
                .overlayPreferenceValue(DrawnBlocks.self) { blocks in GeometryReader { frames.keep(blocks.blocks, $0) } })
        defer { window.orderOut(nil) }
        host.layout()
        let drawn = try XCTUnwrap(frames.all["archived"]).height
        XCTAssertGreaterThan(drawn, 40)
        try await click(window, frames, "archived", end: true)
        XCTAssertEqual(sent, [BlockAction(action: "unarchive", block: "archived", values: ["ids": .array([.string("o-4821")])])])
        frames.all = [:]
        host.layout()
        host.display()
        XCTAssertLessThan(frames.all["archived"]?.height ?? 0, drawn, "the toast closes once its undo went")
    }
}
