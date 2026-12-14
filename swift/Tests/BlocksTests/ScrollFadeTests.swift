import AppKit
import Blocks
@testable import BlocksUI
import Foundation
import SwiftUI
import XCTest

private final class ScrollHostWindow: NSWindow {
    override var canBecomeKey: Bool { true }
}

@MainActor
private final class ScrollSeen {
    var frames: [String: CGRect] = [:]

    func keep(_ blocks: [DrawnBlock], _ proxy: GeometryProxy) -> Color {
        func walk(_ b: DrawnBlock) {
            if let id = b.id { frames[id] = proxy[b.bounds] }
            b.children.forEach(walk)
        }
        blocks.forEach(walk)
        return .clear
    }
}

@MainActor
final class ScrollFadeTests: XCTestCase {
    private var windows: [NSWindow] = []

    override func tearDown() async throws {
        windows.forEach { $0.orderOut(nil) }
        windows = []
    }

    private func fixtureScreen(_ rel: String) throws -> Block {
        let root = URL(fileURLWithPath: #filePath).deletingLastPathComponent().appendingPathComponent("../../../fixtures/screens")
        return try JSONDecoder().decode(Block.self, from: Data(contentsOf: root.appendingPathComponent(rel)))
    }

    private func hosted(_ screen: Block, width: CGFloat = 390, height: CGFloat = 700, seen: ScrollSeen) throws -> NSHostingView<AnyView> {
        let apps = try AppBlocks([:]) { _ in AnyView(Color.clear) }
        let view = BlocksView(screen, source: .core, act: { _ in }).appBlocks(apps)
            .frame(width: width, height: height, alignment: .topLeading).environment(\.look, Look(still: false)).reportsBlocks()
            .overlayPreferenceValue(DrawnBlocks.self) { blocks in GeometryReader { seen.keep(blocks.blocks, $0) } }
        let host = NSHostingView(rootView: AnyView(view))
        let window = ScrollHostWindow(contentRect: CGRect(x: 0, y: 0, width: width, height: height), styleMask: [], backing: .buffered, defer: false)
        window.contentView = host
        window.setFrameOrigin(CGPoint(x: -10_000, y: -10_000))
        window.orderFrontRegardless()
        window.makeKey()
        windows.append(window)
        host.layout()
        return host
    }

    private func scrolls(_ view: NSView) -> [NSScrollView] {
        view.subviews.flatMap { sub in (sub as? NSScrollView).map { [$0] } ?? scrolls(sub) }
    }

    func testScrollFadeEdgesRespectsEpsilonAndBounds() {
        let none = ScrollFadeEdges(start: false, end: false)
        XCTAssertEqual(ScrollFadeEdges.compute(offset: 0, container: 200, content: 200), none)
        XCTAssertEqual(ScrollFadeEdges.compute(offset: 0, container: 200, content: 202), none)
        XCTAssertEqual(ScrollFadeEdges.compute(offset: 0, container: 200, content: 320), ScrollFadeEdges(start: false, end: true))
        XCTAssertEqual(ScrollFadeEdges.compute(offset: 40, container: 200, content: 320), ScrollFadeEdges(start: true, end: true))
        XCTAssertEqual(ScrollFadeEdges.compute(offset: 119, container: 200, content: 320), ScrollFadeEdges(start: true, end: false))
    }

    func testScrollFollowStatePreservesFollowOnLargeGrowthPausesOnScrollUpAndTracksJump() {
        var state = ScrollFollowState()
        XCTAssertTrue(state.following)
        XCTAssertFalse(state.unread)

        let atBottom = ScrollMetrics(offset: 300, container: 500, content: 800)
        let grewLarge = ScrollMetrics(offset: 300, container: 500, content: 940)
        XCTAssertTrue(state.geometryChanged(from: atBottom, to: grewLarge))
        XCTAssertTrue(state.following)
        XCTAssertFalse(state.unread)

        let pinned = ScrollMetrics(offset: 440, container: 500, content: 940)
        let scrolledUp = ScrollMetrics(offset: 360, container: 500, content: 940)
        XCTAssertFalse(state.geometryChanged(from: pinned, to: scrolledUp))
        XCTAssertFalse(state.following)
        XCTAssertFalse(state.unread)

        state.arrived()
        XCTAssertFalse(state.following)
        XCTAssertTrue(state.unread)

        let nearBottom = ScrollMetrics(offset: 410, container: 500, content: 940)
        XCTAssertFalse(state.geometryChanged(from: scrolledUp, to: nearBottom))
        XCTAssertTrue(state.following)
        XCTAssertFalse(state.unread)

        let scrolledUpDuringGrowth = ScrollMetrics(offset: 330, container: 500, content: 960)
        XCTAssertFalse(state.geometryChanged(from: nearBottom, to: scrolledUpDuringGrowth))
        XCTAssertFalse(state.following)

        state.arrived()
        XCTAssertTrue(state.unread)
        state.jumped()
        XCTAssertTrue(state.following)
        XCTAssertFalse(state.unread)
        XCTAssertTrue(state.jumping)

        let midJump = ScrollMetrics(offset: 380, container: 500, content: 960)
        XCTAssertFalse(state.geometryChanged(from: scrolledUpDuringGrowth, to: midJump))
        XCTAssertTrue(state.following)
        XCTAssertTrue(state.jumping)

        let landed = ScrollMetrics(offset: 450, container: 500, content: 960)
        XCTAssertFalse(state.geometryChanged(from: midJump, to: landed))
        XCTAssertTrue(state.following)
        XCTAssertFalse(state.jumping)
    }

    func testStreamSignatureChangesWhenTextPartsTokensAppendInPlace() throws {
        let first = try JSONDecoder().decode(
            Screen.self,
            from: Data(#"{"id":"s","blocks":[{"type":"message","id":"m1","role":"agent","name":"Pip","blocks":[{"type":"text","id":"t1","streaming":true,"parts":[{"part":"para","spans":[{"text":"Hello"}]}]}]}]}"#.utf8))
        let second = try JSONDecoder().decode(
            Screen.self,
            from: Data(#"{"id":"s","blocks":[{"type":"message","id":"m1","role":"agent","name":"Pip","blocks":[{"type":"text","id":"t1","streaming":true,"parts":[{"part":"para","spans":[{"text":"Hello world"}]}]}]}]}"#.utf8))
        XCTAssertNotEqual(first.streamSignature, second.streamSignature)

        let code1 = try JSONDecoder().decode(
            Screen.self,
            from: Data(#"{"id":"s","blocks":[{"type":"text","id":"t1","streaming":true,"parts":[{"part":"code","text":"let a = 1"}]}]}"#.utf8))
        let code2 = try JSONDecoder().decode(
            Screen.self,
            from: Data(#"{"id":"s","blocks":[{"type":"text","id":"t1","streaming":true,"parts":[{"part":"code","text":"let a = 1\nlet b = 2"}]}]}"#.utf8))
        XCTAssertNotEqual(code1.streamSignature, code2.streamSignature)
    }

    func testScreenFollowsRulesAndAdditiveV3Decoding() throws {
        let plain = try JSONDecoder().decode(Screen.self, from: Data(#"{"id":"p","blocks":[]}"#.utf8))
        XCTAssertNil(plain.follow)
        XCTAssertFalse(plain.follows)

        let explicit = try JSONDecoder().decode(Screen.self, from: Data(#"{"id":"e","follow":true,"blocks":[]}"#.utf8))
        XCTAssertEqual(explicit.follow, true)
        XCTAssertTrue(explicit.follows)

        let optedOut = try JSONDecoder().decode(Screen.self, from: Data(#"{"id":"o","focus":true,"follow":false,"blocks":[]}"#.utf8))
        XCTAssertFalse(optedOut.follows)

        let streaming = try JSONDecoder().decode(
            Screen.self,
            from: Data(#"{"id":"st","blocks":[{"type":"text","id":"t","parts":[{"part":"para","spans":[{"text":"hi"}]}],"streaming":true}]}"#.utf8))
        XCTAssertTrue(streaming.follows)

        let sideOnly = try JSONDecoder().decode(
            Screen.self,
            from: Data(#"{"id":"sd","blocks":[{"type":"section","id":"s","side":true,"blocks":[{"type":"text","id":"t","parts":[{"part":"para","spans":[{"text":"hi"}]}],"streaming":true}]}]}"#.utf8))
        XCTAssertFalse(sideOnly.follows)

        let choiceDefault = try JSONDecoder().decode(
            Choice.self,
            from: Data(#"{"id":"c1","name":"k","options":[{"value":"a","label":"A"}]}"#.utf8))
        XCTAssertNil(choiceDefault.across)

        let choiceAcross = try JSONDecoder().decode(
            Choice.self,
            from: Data(#"{"id":"c2","name":"k","across":true,"options":[{"value":"a","label":"A"}]}"#.utf8))
        XCTAssertEqual(choiceAcross.across, true)

        let atMatch = try JSONDecoder().decode(
            Screen.self,
            from: Data(#"{"id":"am","at":"m2","blocks":[{"type":"message","id":"m2","role":"agent","name":"Pip","blocks":[]}]}"#.utf8))
        XCTAssertTrue(atMatch.opensAtMessage)

        let atMissing = try JSONDecoder().decode(
            Screen.self,
            from: Data(#"{"id":"ax","at":"missing","blocks":[{"type":"message","id":"m2","role":"agent","name":"Pip","blocks":[]}]}"#.utf8))
        XCTAssertFalse(atMissing.opensAtMessage)
    }

    func testPinningEdgesTrackTableHorizontalOverflow() {
        XCTAssertEqual(Pinning(x: 0, over: 0).edges, ScrollFadeEdges(start: false, end: false))
        XCTAssertEqual(Pinning(x: 0, over: 160).edges, ScrollFadeEdges(start: false, end: true))
        XCTAssertEqual(Pinning(x: 80, over: 160).edges, ScrollFadeEdges(start: true, end: true))
        XCTAssertEqual(Pinning(x: 160, over: 160).edges, ScrollFadeEdges(start: true, end: false))
    }

    func testScrollFixturesRenderInBlocksUI() async throws {
        let stripsSeen = ScrollSeen()
        let stripsHost = try hosted(try fixtureScreen("sample-dashboard/scroll-strips.json"), seen: stripsSeen)
        for _ in 0..<5 { await Task.yield() }
        XCTAssertNotNil(stripsSeen.frames["ops-people"])
        XCTAssertNotNil(stripsSeen.frames["ops-filters"])
        XCTAssertNotNil(stripsSeen.frames["ops-table"])
        XCTAssertGreaterThanOrEqual(scrolls(stripsHost).count, 3)

        let streamSeen = ScrollSeen()
        let streamHost = try hosted(try fixtureScreen("sample-chat/stream-follow.json"), seen: streamSeen)
        for _ in 0..<5 { await Task.yield() }
        XCTAssertNotNil(streamSeen.frames["sf-m1"])
        XCTAssertNotNil(streamSeen.frames["sf-m6"])
        XCTAssertNotNil(streamSeen.frames["sf-composer"])
        XCTAssertGreaterThanOrEqual(scrolls(streamHost).count, 1)
    }
}
