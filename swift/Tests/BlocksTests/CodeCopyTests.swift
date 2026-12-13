import AppKit
import Blocks
import BlocksSnapshot
@testable import BlocksUI
import Foundation
import SwiftUI
import XCTest

@MainActor
final class CodeCopyTests: XCTestCase {
    private let fixtures = URL(fileURLWithPath: #filePath).deletingLastPathComponent()
        .appendingPathComponent("../../../fixtures")

    private func load<T: Decodable>(_ type: T.Type, _ path: String) throws -> T {
        try JSONDecoder().decode(type, from: Data(contentsOf: fixtures.appendingPathComponent(path)))
    }

    private func decode(_ json: String) throws -> Block {
        try JSONDecoder().decode(Block.self, from: Data(json.utf8))
    }

    private func renderPixels(_ png: Data, region: (Int, Int, Int, Int)) throws -> Int {
        let source = try XCTUnwrap(CGImageSourceCreateWithData(png as CFData, nil))
        let image = try XCTUnwrap(CGImageSourceCreateImageAtIndex(source, 0, nil))
        let (w, h) = (image.width, image.height)
        var bytes = [UInt8](repeating: 0, count: w * h * 4)
        let info = CGImageAlphaInfo.premultipliedLast.rawValue
        bytes.withUnsafeMutableBytes { buf in
            let ctx = CGContext(
                data: buf.baseAddress, width: w, height: h, bitsPerComponent: 8, bytesPerRow: w * 4,
                space: CGColorSpaceCreateDeviceRGB(), bitmapInfo: info)
            ctx?.draw(image, in: CGRect(x: 0, y: 0, width: w, height: h))
        }
        let bg = (bytes[0], bytes[1], bytes[2])
        var diff = 0
        for y in max(0, region.1)..<min(h, region.3) {
            for x in max(0, region.0)..<min(w, region.2) {
                let i = (y * w + x) * 4
                if abs(Int(bytes[i]) - Int(bg.0)) + abs(Int(bytes[i + 1]) - Int(bg.1)) + abs(Int(bytes[i + 2]) - Int(bg.2)) > 20 {
                    diff += 1
                }
            }
        }
        return diff
    }

    func testProseAndTextCodeFixturesPassSnapshotCheckAt390And1440() throws {
        for name in ["prose", "text-code"] {
            let block = try load(Block.self, "blocks/\(name).json")
            let expect = try load(TreeNode.self, "trees/swift/\(name).json")
            for size in [CGSize(width: 390, height: 844), CGSize(width: 1440, height: 900)] {
                let run = try Snapshot(block, size: size).run([], expect: expect, check: true)
                XCTAssertEqual(run.faults, [], "\(name) at \(size)")
                let png = try XCTUnwrap(run.pngs["shot"], "\(name): missing shot png")
                XCTAssertGreaterThan(png.count, 500, "\(name): empty png")
            }
        }
    }

    func testProseAndMarkdownTextCodeBlocksDrawCopyHeaderInTopRightEvenWithoutLanguage() throws {
        let cases: [(String, String)] = [
            ("prose", #"{"type":"prose","id":"p","parts":[{"part":"code","text":"x"}]}"#),
            ("text", #"{"type":"text","id":"t","markdown":"```\nx\n```"}"#),
        ]
        for (name, json) in cases {
            let block = try decode(json)
            let run = try Snapshot(block, size: CGSize(width: 390, height: 200)).run([])
            let png = try XCTUnwrap(run.pngs["shot"], "\(name): missing shot")
            let topRightInk = try renderPixels(png, region: (580, 0, 760, 88))
            XCTAssertGreaterThan(topRightInk, 20, "\(name): expected Copy button ink in top-right header")
        }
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

    private func click(_ host: NSView, _ at: CGPoint) async throws {
        let window = try XCTUnwrap(host.window)
        for type in [NSEvent.EventType.leftMouseDown, .leftMouseUp] {
            let event = try XCTUnwrap(
                NSEvent.mouseEvent(
                    with: type, location: CGPoint(x: at.x, y: window.frame.height - at.y), modifierFlags: [],
                    timestamp: ProcessInfo.processInfo.systemUptime, windowNumber: window.windowNumber, context: nil,
                    eventNumber: 0, clickCount: 1, pressure: 1))
            window.sendEvent(event)
            for _ in 0..<10 { await Task.yield() }
        }
        host.layout()
    }

    @MainActor
    private final class Labels {
        var seen: [String] = []
    }

    private struct LabelSpy: FinishStyle {
        let log: Labels

        func body(_ part: FinishPart) -> some View {
            if let text = part.text { log.seen.append(text) }
            return part.content
        }
    }

    func testTappingCopyButtonCopiesFullCodeTextAndShowsCopiedForProseAndText() async throws {
        let proseFull = "1\n2\n3\n4\n5"
        let textFull = "fn main() {}"
        let screen = try decode(
            #"""
            {"type":"screen","id":"s","blocks":[
              {"type":"prose","id":"p","parts":[{"part":"code","lang":"sh","text":"1\n2\n3\n4\n5","fold":3}]},
              {"type":"text","id":"t","markdown":"```rs\nfn main() {}\n```"}
            ]}
            """#)
        let frames = Frames()
        let labels = Labels()
        let view = BlocksView(screen, source: .core)
            .finishStyle(.buttonLabel, LabelSpy(log: labels))
            .frame(width: 390, height: 600, alignment: .topLeading)
            .environment(\.look, Look(still: true))
            .reportsBlocks()
            .overlayPreferenceValue(DrawnBlocks.self) { blocks in GeometryReader { frames.keep(blocks.blocks, $0) } }
        let host = NSHostingView(rootView: AnyView(view))
        let window = Keyed(
            contentRect: CGRect(x: 0, y: 0, width: 390, height: 600), styleMask: [], backing: .buffered, defer: false)
        window.contentView = host
        window.setFrameOrigin(CGPoint(x: -10_000, y: -10_000))
        window.orderFrontRegardless()
        window.makeKey()
        defer { window.orderOut(nil) }
        host.layout()

        let proseRect = try XCTUnwrap(frames.all["p"])
        let textRect = try XCTUnwrap(frames.all["t"])
        NSPasteboard.general.clearContents()
        NSPasteboard.general.setString("sentinel", forType: .string)

        XCTAssertTrue(labels.seen.contains("Copy"), "expected Copy label before tap: \(labels.seen)")
        XCTAssertFalse(labels.seen.contains("Copied"))

        labels.seen.removeAll()
        try await click(host, CGPoint(x: proseRect.maxX - 24, y: proseRect.minY + 22))
        XCTAssertEqual(NSPasteboard.general.string(forType: .string), proseFull)
        XCTAssertTrue(labels.seen.contains("Copied"), "expected Copied after tapping prose: \(labels.seen)")

        labels.seen.removeAll()
        try await click(host, CGPoint(x: textRect.maxX - 24, y: textRect.minY + 22))
        XCTAssertEqual(NSPasteboard.general.string(forType: .string), textFull)
        XCTAssertTrue(labels.seen.contains("Copied"), "expected Copied after tapping text: \(labels.seen)")
    }
}
