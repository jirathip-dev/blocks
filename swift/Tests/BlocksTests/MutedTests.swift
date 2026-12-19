import AppKit
import Blocks
@testable import BlocksUI
import Foundation
import SwiftUI
import XCTest

private final class Keyed: NSWindow {
    override var canBecomeKey: Bool { true }
}

@MainActor
private final class Sent {
    var all: [BlockAction] = []
}

@MainActor
final class MutedTests: XCTestCase {
    private var windows: [NSWindow] = []

    override func tearDown() async throws {
        windows.forEach { $0.orderOut(nil) }
        windows = []
    }

    func testAMutedRowTappedAt390And1440SendsItsOwnActionOnly() async throws {
        for width in [390.0, 1440.0] {
            let sent = Sent()
            let host = hosted(try fixture("row-muted"), width: width, sent: sent)
            try await click(host, CGPoint(x: width / 2, y: 22))
            XCTAssertEqual(sent.all.map(\.action), ["sign-in-codex"], "row-muted at \(width)")
        }
    }

    func testAMutedChipAndNavLinkTappedAt390And1440SendOwnActionOnly() async throws {
        for name in ["choice-muted", "nav-muted"] {
            for width in [390.0, 1440.0] {
                let plain = try pixels(hosted(try fixture(name, muted: false), width: width, sent: Sent()))
                let sent = Sent()
                let host = hosted(try fixture(name), width: width, sent: sent)
                let spot = try XCTUnwrap(changed(plain, try pixels(host), in: host), "\(name) at \(width) draws its muted item apart")
                try await click(host, spot)
                XCTAssertEqual(sent.all.map(\.action), ["sign-in-codex"], "\(name) at \(width)")
            }
        }
    }

    private func pixels(_ host: NSView) throws -> (data: [UInt8], width: Int, height: Int) {
        let rep = try XCTUnwrap(host.bitmapImageRepForCachingDisplay(in: host.bounds))
        host.cacheDisplay(in: host.bounds, to: rep)
        let image = try XCTUnwrap(rep.cgImage)
        let (w, h) = (image.width, image.height)
        var data = [UInt8](repeating: 0, count: w * h * 4)
        data.withUnsafeMutableBytes { bytes in
            let context = CGContext(
                data: bytes.baseAddress, width: w, height: h, bitsPerComponent: 8, bytesPerRow: w * 4,
                space: CGColorSpaceCreateDeviceRGB(), bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)
            context?.draw(image, in: CGRect(x: 0, y: 0, width: w, height: h))
        }
        return (data, w, h)
    }

    private func changed(_ a: (data: [UInt8], width: Int, height: Int), _ b: (data: [UInt8], width: Int, height: Int), in host: NSView) -> CGPoint? {
        guard a.width == b.width, a.height == b.height else { return nil }
        var box: (x0: Int, y0: Int, x1: Int, y1: Int)?
        for i in stride(from: 0, to: a.data.count, by: 4) where (0..<3).contains(where: { abs(Int(a.data[i + $0]) - Int(b.data[i + $0])) > 24 }) {
            let (x, y) = (i / 4 % a.width, i / 4 / a.width)
            box = box.map { (min($0.x0, x), min($0.y0, y), max($0.x1, x), max($0.y1, y)) } ?? (x, y, x, y)
        }
        guard let box else { return nil }
        let scale = CGFloat(a.width) / host.bounds.width
        let x = CGFloat(box.x0 + box.x1) / 2 / scale
        let y = CGFloat(box.y0 + box.y1) / 2 / scale
        return CGPoint(x: x, y: host.isFlipped ? y : host.bounds.height - y)
    }

    private func fixture(_ name: String, muted: Bool) throws -> Block {
        let root = URL(fileURLWithPath: #filePath).deletingLastPathComponent().appendingPathComponent("../../../fixtures/blocks")
        let json = try JSONSerialization.jsonObject(with: Data(contentsOf: root.appendingPathComponent("\(name).json")))
        return try JSONDecoder().decode(Block.self, from: JSONSerialization.data(withJSONObject: muted ? json : unmuted(json)))
    }

    private func unmuted(_ json: Any) -> Any {
        if let object = json as? [String: Any] { return object.filter { $0.key != "muted" }.mapValues(unmuted) }
        if let array = json as? [Any] { return array.map(unmuted) }
        return json
    }

    private func fixture(_ name: String) throws -> Block { try fixture(name, muted: true) }

    private func hosted(_ block: Block, width: CGFloat, sent: Sent) -> NSHostingView<AnyView> {
        let height: CGFloat = 800
        let view = BlocksView(block, source: .core, act: { sent.all.append($0) })
            .frame(width: width, height: height, alignment: .topLeading).environment(\.look, Look(still: true))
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

    private func click(_ host: NSView, _ point: CGPoint) async throws {
        let window = try XCTUnwrap(host.window)
        let at = host.convert(point, to: nil)
        for type in [NSEvent.EventType.leftMouseDown, .leftMouseUp] {
            let event = try XCTUnwrap(
                NSEvent.mouseEvent(
                    with: type, location: at, modifierFlags: [], timestamp: ProcessInfo.processInfo.systemUptime,
                    windowNumber: window.windowNumber, context: nil, eventNumber: 0, clickCount: 1, pressure: 1))
            window.sendEvent(event)
            for _ in 0..<10 { await Task.yield() }
        }
    }
}
