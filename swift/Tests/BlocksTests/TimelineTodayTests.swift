import AppKit
import Blocks
import BlocksSnapshot
@testable import BlocksUI
import Foundation
import SwiftUI
import XCTest

@MainActor
final class TimelineTodayTests: XCTestCase {
    private let fixtures = URL(fileURLWithPath: #filePath).deletingLastPathComponent()
        .appendingPathComponent("../../../fixtures")

    private func load<T: Decodable>(_ type: T.Type, _ path: String) throws -> T {
        try JSONDecoder().decode(type, from: Data(contentsOf: fixtures.appendingPathComponent(path)))
    }

    private func date(_ iso: String) throws -> Date {
        try Date(iso, strategy: .iso8601)
    }

    private struct AccentMarks: Equatable {
        let axisPixels: Int
        let trackPixels: Int
        let lineColumns: [Int]
    }

    private func accentMarks(from rep: NSBitmapImageRep, height: CGFloat) throws -> AccentMarks {
        let image = try XCTUnwrap(rep.cgImage)
        let (w, h) = (image.width, image.height)
        var data = [UInt8](repeating: 0, count: w * h * 4)
        let info = CGImageAlphaInfo.premultipliedLast.rawValue
        let space = CGColorSpaceCreateDeviceRGB()
        data.withUnsafeMutableBytes { bytes in
            let context = CGContext(
                data: bytes.baseAddress, width: w, height: h, bitsPerComponent: 8, bytesPerRow: w * 4, space: space,
                bitmapInfo: info)
            context?.draw(image, in: CGRect(x: 0, y: 0, width: w, height: h))
        }
        let scale = CGFloat(h) / height
        let axisTop = Int((45 * scale).rounded())
        let trackTop = Int((101 * scale).rounded())
        let trackBottom = max(trackTop, h - Int((20 * scale).rounded()))
        var axisPixels = 0
        var trackPixels = 0
        var colHits = Array(repeating: 0, count: w)
        for y in axisTop..<trackBottom {
            let inTrack = y >= trackTop
            let row = y * w * 4
            for x in 0..<w {
                let i = row + x * 4
                let r = Int(data[i]), g = Int(data[i + 1]), b = Int(data[i + 2]), a = Int(data[i + 3])
                if a > 200 && b - r > 40 && b - g > 25 {
                    if inTrack {
                        trackPixels += 1
                        colHits[x] += 1
                    } else {
                        axisPixels += 1
                    }
                }
            }
        }
        let threshold = max(1, (max(1, trackBottom - trackTop) * 3) / 4)
        let lineColumns = colHits.enumerated().compactMap { $0.element >= threshold ? $0.offset : nil }
        return AccentMarks(axisPixels: axisPixels, trackPixels: trackPixels, lineColumns: lineColumns)
    }

    private func render(_ block: Block, width: CGFloat, now: Date) throws -> AccentMarks {
        var palette = Palette.defaultLight
        palette.lead = Color(red: 0x1d / 255.0, green: 0x4e / 255.0, blue: 0xd8 / 255.0)
        let look = Look(palette: palette, still: true)
        let view = BlocksView(block, source: .core)
            .frame(width: width)
            .environment(\.look, look)
            .environment(\.fixedNow, now)
            .environment(\.colorScheme, .light)
        let host = NSHostingView(rootView: AnyView(view))
        let size = CGSize(width: width, height: max(400, host.fittingSize.height))
        let window = NSWindow(contentRect: CGRect(origin: .zero, size: size), styleMask: [], backing: .buffered, defer: false)
        window.contentView = host
        window.setFrameOrigin(CGPoint(x: -10_000, y: -10_000))
        window.orderFrontRegardless()
        host.frame = CGRect(origin: .zero, size: size)
        for _ in 0..<4 {
            RunLoop.main.run(until: Date(timeIntervalSinceNow: 0.01))
            host.layoutSubtreeIfNeeded()
        }
        CATransaction.flush()
        let rep = try XCTUnwrap(host.bitmapImageRepForCachingDisplay(in: host.bounds))
        host.cacheDisplay(in: host.bounds, to: rep)
        window.orderOut(nil)
        return try accentMarks(from: rep, height: size.height)
    }

    func testTimelineTodayPrecedenceAndRange() throws {
        let block = try load(Block.self, "blocks/timeline.json")
        guard case .timeline(var timeline) = block else { return XCTFail("expected timeline") }
        XCTAssertEqual(timeline.today, "2026-12-08")

        let dec09 = try date("2026-12-09T12:00:00Z")
        let jan01 = try date("2026-01-01T09:00:00Z")

        XCTAssertEqual(timelineToday(timeline, screenToday: "2026-12-03", now: dec09), dayNumber("2026-12-08"))

        timeline.today = nil
        XCTAssertEqual(timelineToday(timeline, screenToday: "2026-12-05", now: dec09), dayNumber("2026-12-05"))
        XCTAssertEqual(timelineToday(timeline, screenToday: nil, now: dec09), dayNumber("2026-12-09"))
        XCTAssertNil(timelineToday(timeline, screenToday: nil, now: jan01))
        XCTAssertNil(timelineToday(timeline, screenToday: "2026-11-30", now: dec09))

        timeline.today = "2026-11-30"
        XCTAssertNil(timelineToday(timeline, screenToday: "2026-12-08", now: dec09))
        timeline.today = "2027-01-01"
        XCTAssertNil(timelineToday(timeline, screenToday: "2026-12-08", now: dec09))
        timeline.today = "not-a-day"
        XCTAssertNil(timelineToday(timeline, screenToday: "2026-12-08", now: dec09))
    }

    func testTimelineTodayFixturePassesSnapshotChecksAtNarrowAndWide() throws {
        let block = try load(Block.self, "blocks/timeline.json")
        let expect = try load(TreeNode.self, "trees/swift/timeline.json")
        for size in [CGSize(width: 390, height: 844), CGSize(width: 1440, height: 900)] {
            let run = try Snapshot(block, size: size).run([], name: "timeline", expect: expect, check: true)
            XCTAssertEqual(run.faults, [], "timeline \(size)")
        }
    }

    func testTimelineTodayDrawsAccentLineAndAxisAcrossSourcesAndOmitsOutOfRange() throws {
        let block = try load(Block.self, "blocks/timeline.json")
        guard case .timeline(let base) = block else { return XCTFail("expected timeline") }

        let jan01 = try date("2026-01-01T09:00:00Z")
        let dec08 = try date("2026-12-08T12:00:00Z")

        func screen(tlToday: String?, locToday: String?) -> Block {
            var tl = base
            tl.today = tlToday
            return .screen(
                Screen(
                    blocks: [.timeline(tl)],
                    id: "tl-today",
                    locale: locToday.map { Blocks.Locale(today: $0) }
                )
            )
        }

        for width: CGFloat in [390, 1440] {
            let own = try render(screen(tlToday: "2026-12-08", locToday: "2026-12-03"), width: width, now: jan01)
            let loc = try render(screen(tlToday: nil, locToday: "2026-12-08"), width: width, now: jan01)
            let clk = try render(screen(tlToday: nil, locToday: nil), width: width, now: dec08)
            let earlier = try render(screen(tlToday: "2026-12-03", locToday: "2026-12-08"), width: width, now: jan01)
            let none = try render(screen(tlToday: nil, locToday: nil), width: width, now: jan01)
            let out = try render(screen(tlToday: "2026-11-30", locToday: "2026-12-08"), width: width, now: jan01)

            XCTAssertGreaterThan(own.axisPixels, 0, "today axis label drawn in accent role at \(width)")
            XCTAssertFalse(own.lineColumns.isEmpty, "today vertical line spans tracks at \(width)")
            XCTAssertGreaterThan(own.trackPixels, none.trackPixels + 200, "accent today line adds track accent pixels at \(width)")
            XCTAssertEqual(loc, own, "locale.today draws same accent marks at \(width)")
            XCTAssertEqual(clk, own, "device clock draws same accent marks at \(width)")
            XCTAssertFalse(earlier.lineColumns.isEmpty, "earlier Timeline.today draws line at \(width)")
            XCTAssertLessThan(earlier.lineColumns[0], own.lineColumns[0], "Timeline.today overrides locale.today column at \(width)")
            XCTAssertEqual(none.axisPixels, 0, "no today omits axis accent at \(width)")
            XCTAssertEqual(none.lineColumns, [], "no today omits vertical line at \(width)")
            XCTAssertEqual(out, none, "out-of-range Timeline.today omits today marks at \(width)")
        }
    }
}
