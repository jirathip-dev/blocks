import AppKit
import Blocks
import BlocksSnapshot
@testable import BlocksUI
import Foundation
import SwiftUI
import XCTest

private final class TimelineWindow: NSWindow {
    override var canBecomeKey: Bool { true }
}

@MainActor
final class TimelineAsideTests: XCTestCase {
    private let fixtures = URL(fileURLWithPath: #filePath).deletingLastPathComponent()
        .appendingPathComponent("../../../fixtures")

    private func load<T: Decodable>(_ type: T.Type, _ path: String) throws -> T {
        try JSONDecoder().decode(type, from: Data(contentsOf: fixtures.appendingPathComponent(path)))
    }

    private func node(_ tree: TreeNode, id: String) -> TreeNode? {
        if tree.id == id { return tree }
        for child in tree.children {
            if let found = node(child, id: id) { return found }
        }
        return nil
    }

    private func ids(_ node: TreeNode) -> [String] {
        (node.id.map { [$0] } ?? []) + node.children.flatMap(ids)
    }

    private func hosted(_ block: Block, width: CGFloat, acted: @escaping @MainActor (BlockAction) -> Void = { _ in }) -> (NSWindow, NSHostingView<AnyView>) {
        let view = BlocksView(block, source: .core, act: { acted($0) }, acted: { acted($0); return true })
            .frame(width: width)
            .environment(\.look, Look(still: true))
        let host = NSHostingView(rootView: AnyView(view))
        let window = TimelineWindow(contentRect: CGRect(origin: .zero, size: host.fittingSize), styleMask: [], backing: .buffered, defer: false)
        window.contentView = host
        window.setFrameOrigin(CGPoint(x: -10_000, y: -10_000))
        window.orderFrontRegardless()
        window.makeKey()
        host.layout()
        return (window, host)
    }

    private func keys(_ view: NSView) -> [NSView] {
        view.subviews.flatMap { sub in
            ("\(type(of: sub))".contains("KeyViewProxy") ? [sub] : []) + keys(sub)
        }
    }

    private func foldButtons(_ host: NSView, width: CGFloat) -> [CGRect] {
        let limit: CGFloat = width >= 600 ? 320 : 180
        let topY = { (r: CGRect) in host.isFlipped ? r.minY : host.bounds.height - r.maxY }
        return keys(host)
            .map { host.convert($0.bounds, from: $0) }
            .filter { $0.width >= 40 && $0.height >= 40 && $0.midX < limit }
            .sorted { topY($0) < topY($1) }
    }

    private func press(_ window: NSWindow, _ host: NSView, _ rect: CGRect) async throws {
        let at = host.convert(CGPoint(x: rect.midX, y: rect.midY), to: nil)
        for type in [NSEvent.EventType.leftMouseDown, .leftMouseUp] {
            let event = try XCTUnwrap(
                NSEvent.mouseEvent(
                    with: type, location: at, modifierFlags: [], timestamp: ProcessInfo.processInfo.systemUptime,
                    windowNumber: window.windowNumber, context: nil, eventNumber: 0, clickCount: 1, pressure: 1))
            window.sendEvent(event)
            for _ in 0..<10 { await Task.yield() }
        }
    }

    func testTimelineAsideAndModalDrawCleanlyAtNarrowAndWideAndSeedDetailState() throws {
        let aside = try load(Block.self, "blocks/timeline-aside.json")
        guard case .timeline(let timeline) = aside else { return XCTFail("expected timeline") }
        XCTAssertEqual(timeline.aside?.label, "Docs")
        XCTAssertEqual(timeline.tracks.count, 3)
        XCTAssertEqual(timeline.tracks[0].fold?.open, nil)
        XCTAssertEqual(timeline.tracks[1].fold?.open, true)
        let state = try Behaviour.state(JSONValue(aside))
        XCTAssertEqual(state["aside_record"], .null)

        var shut = timeline
        shut.tracks[1].fold = SectionFold(open: false)
        for width: CGFloat in [1440, 390] {
            let openH = NSHostingView(rootView: BlocksView(.timeline(timeline), source: .core).frame(width: width).environment(\.look, Look(still: true))).fittingSize.height
            let shutH = NSHostingView(rootView: BlocksView(.timeline(shut), source: .core).frame(width: width).environment(\.look, Look(still: true))).fittingSize.height
            XCTAssertGreaterThan(openH, shutH + 80, "width \(width)")
        }

        for name in ["timeline-aside", "modal-crew-docs"] {
            let block = try load(Block.self, "blocks/\(name).json")
            let expect = try load(TreeNode.self, "trees/swift/\(name).json")
            for size in [CGSize(width: 390, height: 844), CGSize(width: 1440, height: 900)] {
                let run = try Snapshot(block, size: size).run([], name: name, expect: expect, check: true)
                XCTAssertEqual(run.faults, [], "\(name) \(size)")
                let tree = try XCTUnwrap(run.trees[name])
                let drawn = ids(tree)
                let prefix = name == "timeline-aside" ? "aside" : "cdoc"
                XCTAssertTrue(drawn.contains("\(prefix)-s2-docs"), "\(name) \(size)")
                XCTAssertTrue(drawn.contains("\(prefix)-s2-create"), "\(name) \(size)")
                XCTAssertFalse(drawn.contains("\(prefix)-s1-docs"), "\(name) \(size)")
                let timelineId = name == "timeline-aside" ? "aside" : "cdoc-timeline"
                let timelineRect = try XCTUnwrap(node(tree, id: timelineId)?.rect)
                let detailRect = try XCTUnwrap(node(tree, id: "\(prefix)-s2-docs")?.rect)
                let expectedOffset: Double = size.width >= 600 ? 197 : 301
                XCTAssertEqual(detailRect[1] - timelineRect[1], expectedOffset, accuracy: 2, "\(name) \(size)")
                XCTAssertLessThan(timelineRect[3], Double(size.height) - 100, "\(name) \(size)")
            }
        }
    }

    func testTappingTheAsideBadgesSendsFoldWithRowAndOppositeOpenStateWideAndNarrow() async throws {
        let aside = try load(Block.self, "blocks/timeline-aside.json")
        for width: CGFloat in [1440, 390] {
            for (at, want) in [
                (0, ["row": JSONValue.string("s1"), "open": .bool(true)]),
                (1, ["row": .string("s2"), "open": .bool(false)]),
            ] {
                var sent: [BlockAction] = []
                let (w, h) = hosted(aside, width: width) { sent.append($0) }
                defer { w.orderOut(nil) }
                for _ in 0..<3 {
                    w.displayIfNeeded()
                    for _ in 0..<10 { await Task.yield() }
                    let fit = h.fittingSize
                    w.setContentSize(fit)
                    h.frame = CGRect(origin: .zero, size: fit)
                    h.layoutSubtreeIfNeeded()
                }
                let marks = foldButtons(h, width: width)
                XCTAssertEqual(marks.count, 2, "two fold badges at \(width): \(marks)")
                guard marks.indices.contains(at) else { continue }
                try await press(w, h, marks[at])
                for _ in 0..<20 where sent.isEmpty { await Task.yield() }
                XCTAssertEqual(sent, [BlockAction(action: "fold", block: "aside", values: want)], "width \(width) row \(at)")
            }
        }
    }
}
