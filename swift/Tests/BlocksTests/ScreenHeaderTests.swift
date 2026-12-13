import AppKit
import Blocks
import BlocksSnapshot
@testable import BlocksUI
import CoreGraphics
import Foundation
import ImageIO
import SwiftUI
import XCTest

private final class Keyed: NSWindow {
    override var canBecomeKey: Bool { true }
}

@MainActor
private final class Seen {
    var figures: [JSONValue] = []
    var sent: [BlockAction] = []
    var frames: [String: CGRect] = [:]
    var ids: Set<String> { Set(frames.keys) }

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
final class ScreenHeaderTests: XCTestCase {
    private var windows: [NSWindow] = []

    override func tearDown() async throws {
        windows.forEach { $0.orderOut(nil) }
        windows = []
    }

    private func fixture(_ name: String) throws -> Block {
        let root = URL(fileURLWithPath: #filePath).deletingLastPathComponent().appendingPathComponent("../../../fixtures/blocks")
        return try JSONDecoder().decode(Block.self, from: Data(contentsOf: root.appendingPathComponent("\(name).json")))
    }

    private func hosted(_ name: String, width: CGFloat = 390, height: CGFloat = 800, look: Look = Look(still: true), seen: Seen) throws -> NSHostingView<AnyView> {
        try hosted(try fixture(name), width: width, height: height, look: look, seen: seen)
    }

    private func hosted(_ screen: Block, width: CGFloat = 390, height: CGFloat = 800, look: Look = Look(still: true), seen: Seen) throws -> NSHostingView<AnyView> {
        let apps = try AppBlocks([:]) { json in
            seen.figures.append(json)
            return AnyView(Color.clear)
        }
        let view = BlocksView(screen, source: .core, act: { seen.sent.append($0) }).appBlocks(apps)
            .frame(width: width, height: height, alignment: .topLeading).environment(\.look, look).reportsBlocks()
            .overlayPreferenceValue(DrawnBlocks.self) { blocks in GeometryReader { seen.keep(blocks.blocks, $0) } }
        let host = NSHostingView(rootView: AnyView(view))
        let window = Keyed(contentRect: CGRect(x: 0, y: 0, width: width, height: height), styleMask: [], backing: .buffered, defer: false)
        window.contentView = host
        window.setFrameOrigin(CGPoint(x: -10_000, y: -10_000))
        window.orderFrontRegardless()
        window.makeKey()
        windows.append(window)
        host.layout()
        return host
    }

    private func click(_ host: NSView, _ at: CGPoint) async throws {
        let window = try XCTUnwrap(host.window)
        for type in [NSEvent.EventType.leftMouseDown, .leftMouseUp] {
            let event = try XCTUnwrap(
                NSEvent.mouseEvent(
                    with: type, location: CGPoint(x: at.x, y: window.frame.height - at.y), modifierFlags: [],
                    timestamp: ProcessInfo.processInfo.systemUptime, windowNumber: window.windowNumber, context: nil,
                    eventNumber: 0, clickCount: 1, pressure: 1))
            window.sendEvent(event)
            await settle()
        }
    }

    private func settle() async {
        for _ in 0..<10 { await Task.yield() }
    }

    private func fields(_ view: NSView) -> [NSTextField] {
        view.subviews.flatMap { sub in (sub as? NSTextField).map { [$0] } ?? fields(sub) }
    }

    private func scrolls(_ view: NSView) -> [NSScrollView] {
        view.subviews.flatMap { sub in (sub as? NSScrollView).map { [$0] } ?? scrolls(sub) }
    }

    private func treeNode(_ node: TreeNode?, id: String) -> TreeNode? {
        guard let node else { return nil }
        return node.id == id ? node : node.children.lazy.compactMap { self.treeNode($0, id: id) }.first
    }

    private func longChat() throws -> Block {
        let base = try fixture("screen-chat")
        guard case .screen(var screen) = base, let blocks = screen.blocks, let first = blocks.first, let last = blocks.last else {
            throw NSError(domain: "ScreenHeaderTests", code: 1)
        }
        var many: [Block] = []
        for i in 0..<20 {
            guard case .message(var msg) = first else { continue }
            msg.id = "chat-long-\(i)"
            many.append(.message(msg))
        }
        many.append(last)
        screen.blocks = many
        return .screen(screen)
    }

    func testAFloatingHeaderSendsBackAndItsActionAndAsksTheAppForEachFigure() async throws {
        let seen = Seen()
        let host = try hosted("screen-chat", seen: seen)
        let screen = try XCTUnwrap(seen.frames["chat"])
        try await click(host, CGPoint(x: screen.minX + 22, y: screen.minY + 22))
        try await click(host, CGPoint(x: screen.maxX - 22, y: screen.minY + 22))
        XCTAssertEqual(seen.sent.map(\.action), ["back", "call"])
        XCTAssertEqual(Set(seen.figures.compactMap { $0["avatar"]?.string }), ["media/sample.svg"])
        let crew = Seen()
        _ = try hosted("screen-crew", seen: crew)
        XCTAssertEqual(Set(crew.figures.compactMap { $0["avatar"]?.string }), ["Ana", "Ben", "Cy"])
    }

    func testOnAWideScreenTheSearchButtonOpensTheFieldThatSendsItsActionWithQAndClearSendsAnEmptyQ() async throws {
        let seen = Seen()
        let host = try hosted("screen-inbox", width: 700, seen: seen)
        XCTAssertTrue(fields(host).isEmpty, "the field waits for the button")
        let screen = try XCTUnwrap(seen.frames["inbox"])
        try await click(host, CGPoint(x: screen.maxX - 22, y: screen.minY + 22))
        host.layout()
        let field = try XCTUnwrap(fields(host).first)
        XCTAssertTrue(host.window?.makeFirstResponder(field) == true)
        field.currentEditor()?.insertText("ship")
        await settle()
        field.currentEditor()?.insertNewline(nil)
        await settle()
        try await click(host, CGPoint(x: screen.maxX - Token.s2 - 22, y: screen.minY + 22))
        XCTAssertEqual(
            seen.sent,
            [BlockAction(action: "find", block: "inbox", values: ["q": .string("ship")]), BlockAction(action: "find", block: "inbox", values: ["q": .string("")])])
    }

    func testASearchingScreenDrawsItsResultsInPlaceOfItsBlocksAndNothingOfItsListWhenNothingMatches() throws {
        let found = Seen()
        _ = try hosted("screen-inbox-found", seen: found)
        XCTAssertTrue(found.ids.isSuperset(of: ["hit-chats", "hit-messages"]))
        XCTAssertFalse(found.ids.contains("inbox-found-list"))
        let none = Seen()
        _ = try hosted("screen-inbox-none", seen: none)
        XCTAssertFalse(none.ids.contains("inbox-none-list"))
    }

    func testTheTitlePillHidesPastSixteenPointsReturnsWithinEightAndStillOnlyFades() {
        XCTAssertTrue(TitleHide.moving(at: -20, was: false))
        XCTAssertTrue(TitleHide.moving(at: -12, was: true))
        XCTAssertFalse(TitleHide.moving(at: -12, was: false))
        XCTAssertFalse(TitleHide.moving(at: -4, was: true))
        let moving = TitleHide(moving: true, still: false), still = TitleHide(moving: true, still: true)
        XCTAssertEqual([moving.opacity, moving.rise, moving.scale], [0, -8, 0.92])
        XCTAssertEqual([still.opacity, still.rise, still.scale], [0, 0, 1])
        let rest = TitleHide(moving: false, still: false)
        XCTAssertEqual([rest.opacity, rest.rise, rest.scale], [1, 0, 1])
    }

    private func clean(_ surface: Surface = .glass, opaque: Bool = false) throws -> (Look, [Double], [Double]) {
        struct Mode: Decodable { let tokens: [String: String] }
        struct Schemes: Decodable { let dark: Mode }
        struct Clean: Decodable { let schemes: Schemes; let style: Style }
        struct Looks: Decodable { let clean: Clean }
        let root = URL(fileURLWithPath: #filePath).deletingLastPathComponent().appendingPathComponent("../../..")
        let clean = try JSONDecoder().decode(Looks.self, from: Data(contentsOf: root.appendingPathComponent("site/looks.json"))).clean
        var style = clean.style
        style.surface = surface
        let tokens = clean.schemes.dark.tokens
        let palette = try XCTUnwrap(Palette(tokens: tokens, dark: true))
        var look = Look(palette: palette, style: style, still: true, tiles: Tiles(tokens: tokens))
        look.opaque = opaque
        let rgb = { (hex: String) -> [Double] in
            let v = UInt32(hex.dropFirst(), radix: 16) ?? 0
            return [Double((v >> 16) & 0xff), Double((v >> 8) & 0xff), Double(v & 0xff)]
        }
        return (look, rgb(tokens["--card"] ?? ""), rgb(tokens["--bg"] ?? ""))
    }

    private func sample(_ name: String, _ look: Look, size: CGSize = CGSize(width: 390, height: 800), at point: (CGRect) -> CGPoint) throws -> [Double] {
        let run = try Snapshot(try fixture(name), size: size, look: look).run([])
        let box = try XCTUnwrap(run.trees["shot"]?.rect)
        let rect = CGRect(x: box[0], y: box[1], width: box[2], height: box[3])
        let source = try XCTUnwrap(CGImageSourceCreateWithData(try XCTUnwrap(run.pngs["shot"]) as CFData, nil))
        let image = try XCTUnwrap(CGImageSourceCreateImageAtIndex(source, 0, nil))
        let (w, h) = (image.width, image.height)
        let scale = Double(w) / size.width
        let p = point(rect)
        let (x, y) = (Int(p.x * scale), Int(p.y * scale))
        var data = [UInt8](repeating: 0, count: w * h * 4)
        data.withUnsafeMutableBytes { bytes in
            let context = CGContext(
                data: bytes.baseAddress, width: w, height: h, bitsPerComponent: 8, bytesPerRow: w * 4,
                space: CGColorSpaceCreateDeviceRGB(), bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)
            context?.draw(image, in: CGRect(x: 0, y: 0, width: w, height: h))
        }
        let i = (min(max(y, 0), h - 1) * w + min(max(x, 0), w - 1)) * 4
        XCTAssertEqual(data[i + 3], 255)
        return Array(data[i..<i + 3]).map { Double($0) }
    }

    func testFloatingTitlePillAndTopSearchPillDrawGlassUnderCleanLook() throws {
        let (glass, card, bg) = try clean(.glass)
        let (opaque, _, _) = try clean(.glass, opaque: true)
        let near = { (a: [Double], b: [Double]) in zip(a, b).allSatisfy { abs($0 - $1) <= 3 } }
        let titleAt: (CGRect) -> CGPoint = { r in CGPoint(x: r.midX - 14, y: r.minY + Scale.figure + Scale.pad + 10) }
        let findAt: (CGRect) -> CGPoint = { r in CGPoint(x: r.midX, y: r.minY + 8) }
        let backAt: (CGRect) -> CGPoint = { r in CGPoint(x: r.minX + 10, y: r.minY + 10) }
        let callAt: (CGRect) -> CGPoint = { r in CGPoint(x: r.maxX - 34, y: r.minY + 10) }
        for (name, at) in [("screen-chat", titleAt), ("screen-chat", backAt), ("screen-chat", callAt), ("screen-inbox-found", findAt)] {
            let live = try sample(name, glass, at: at)
            let flat = try sample(name, opaque, at: at)
            XCTAssertFalse(near(live, bg), "\(name): sampled screen background \(live)")
            XCTAssertFalse(near(live, card), "\(name): draws tiled card \(live) instead of glass")
            XCTAssertTrue(near(flat, card), "\(name): opaque fallback draws \(flat) instead of card \(card)")
        }
        for corner in [
            { (r: CGRect) in CGPoint(x: r.minX + 4, y: r.minY + 4) },
            { (r: CGRect) in CGPoint(x: r.maxX - 4, y: r.minY + 4) },
        ] {
            let outside = try sample("screen-chat", glass, size: CGSize(width: 390, height: 844), at: corner)
            XCTAssertTrue(near(outside, bg), "floating button corner outside circle drew \(outside) instead of bg \(bg)")
        }
    }

    func testFloatingHeaderScreenFillsItsHostPinsComposerAndScrollsItsTranscriptInternally() throws {
        let (glass, _, _) = try clean(.glass)
        let chat = try fixture("screen-chat")
        let long = try longChat()
        for size in [CGSize(width: 390, height: 844), CGSize(width: 1440, height: 900)] {
            let expectedHeight = size.height - BlocksView.inset * 2
            for screen in [chat, long] {
                let run = try Snapshot(screen, size: size, look: glass).run([])
                let root = try XCTUnwrap(run.trees["shot"])
                let screenRect = try XCTUnwrap(root.rect)
                XCTAssertEqual(screenRect[3], expectedHeight, accuracy: 1, "\(size): floating screen should fill host")
                let composerRect = try XCTUnwrap(treeNode(root, id: "chat-say")?.rect)
                let composerBottom = composerRect[1] + composerRect[3]
                XCTAssertEqual(composerBottom, size.height - BlocksView.inset, accuracy: 2, "\(size): composer should pin at foot")
            }
            let seen = Seen()
            let host = try hosted(long, width: size.width, height: size.height, look: Look(still: false), seen: seen)
            let scroll = try XCTUnwrap(scrolls(host).first, "\(size): floating screen must own an internal ScrollView")
            let docHeight = try XCTUnwrap(scroll.documentView?.bounds.height)
            XCTAssertGreaterThan(docHeight, scroll.contentView.bounds.height, "\(size): long transcript must scroll inside the screen")
        }
    }

    func testPhoneSearchScreenStaysHiddenAtRestAt390() throws {
        let seen = Seen()
        let host = try hosted("screen-inbox", width: 390, height: 844, seen: seen)
        XCTAssertTrue(fields(host).isEmpty, "phone inbox search field must stay hidden at rest")
        let (glass, _, _) = try clean(.glass)
        let size = CGSize(width: 390, height: 844)
        for look in [Look(still: true), glass] {
            let restRun = try Snapshot(try fixture("screen-inbox"), size: size, look: look).run([])
            let foundRun = try Snapshot(try fixture("screen-inbox-found"), size: size, look: look).run([])
            let restList = try XCTUnwrap(treeNode(restRun.trees["shot"], id: "inbox-list")?.rect)
            let foundFirst = try XCTUnwrap(treeNode(foundRun.trees["shot"], id: "hit-chats")?.rect)
            XCTAssertLessThan(restList[1], foundFirst[1] - 40, "resting phone inbox list must not be pushed down by an open search field")
        }
    }

    func testFloatingHeaderFormatsRouteShapedBackPathAsBack() {
        XCTAssertEqual(FloatingHeader.backLabel("/screens/sessions"), "Back")
        XCTAssertEqual(FloatingHeader.backLabel("Chats"), "Chats")
        XCTAssertNil(FloatingHeader.backLabel(""))
        XCTAssertNil(FloatingHeader.backLabel(nil))
    }
}

extension RenderTests {
    func testAScreenWhoseSearchFindsNothingSaysSoInOneMutedLine() throws {
        let mute = try near(Look(still: true).palette.mute)
        let none = try fixture("screen-inbox-none")
        guard case .screen(var hit) = none else { return XCTFail("not a screen") }
        hit.search?.results = [try block(#"{"type": "text", "id": "x", "text": "."}"#)]
        XCTAssertGreaterThan(
            try pixels(BlocksView(none, source: .core), mute), try pixels(BlocksView(.screen(hit), source: .core), mute) + 200,
            "the no-match line in the muted colour")
    }
}
