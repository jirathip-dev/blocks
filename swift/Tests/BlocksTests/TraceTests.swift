import AppKit
import Blocks
import BlocksSnapshot
@testable import BlocksUI
import Foundation
import SwiftUI
import XCTest

@MainActor
final class TraceTests: XCTestCase {
    private let fixtures = URL(fileURLWithPath: #filePath).deletingLastPathComponent()
        .appendingPathComponent("../../../fixtures")

    private func load<T: Decodable>(_ type: T.Type, _ path: String) throws -> T {
        try JSONDecoder().decode(type, from: Data(contentsOf: fixtures.appendingPathComponent(path)))
    }

    private func height(_ view: some View, width: CGFloat = 390) -> CGFloat {
        NSHostingView(rootView: view.frame(width: width).environment(\.look, Look(still: true))).fittingSize.height
    }

    private func pixels(_ view: some View, _ colour: Color) throws -> Int {
        let host = NSHostingView(rootView: view.frame(width: 390).environment(\.look, Look(palette: .defaultLight, still: true)))
        host.frame.size = host.fittingSize
        host.layout()
        let rep = try XCTUnwrap(host.bitmapImageRepForCachingDisplay(in: host.bounds))
        host.cacheDisplay(in: host.bounds, to: rep)
        let want = try XCTUnwrap(NSColor(colour).usingColorSpace(.sRGB))
        let rgb = [want.redComponent, want.greenComponent, want.blueComponent].map { Int($0 * 255) }
        var n = 0
        for x in 0..<rep.pixelsWide {
            for y in 0..<rep.pixelsHigh {
                guard let c = rep.colorAt(x: x, y: y)?.usingColorSpace(.sRGB), c.alphaComponent > 0.8 else { continue }
                let got = [c.redComponent, c.greenComponent, c.blueComponent].map { Int($0 * 255) }
                if zip(got, rgb).allSatisfy({ abs($0 - $1) < 18 }) { n += 1 }
            }
        }
        return n
    }

    func testAutoGroupingBoundariesAndSummary() {
        let mk: (String, String, ToolState, ToolKind?) -> Block = { id, name, state, kind in
            .tool(Tool(id: id, kind: kind, name: name, state: state))
        }
        let settled = Settled(text: "Done")
        let blocks: [Block] = [
            mk("t1", "Read", .done, nil),
            .tool(Tool(id: "t2", name: "Edit", settled: settled, state: .done)),
            mk("t3", "Test", .done, nil),
            mk("t4", "Ship", .done, nil),
            mk("f1", "Lint", .failed, nil),
            mk("s1", "Check", .done, nil),
            mk("th", "Thinking", .done, .thought),
            mk("r1", "Run", .running, nil),
            mk("r2", "Done", .done, nil),
        ]
        let runs = messageRuns(blocks)
        XCTAssertEqual(runs.count, 6)
        XCTAssertEqual(runs[0], MessageRun(start: 0, end: 4, grouped: true))
        XCTAssertFalse(runs[1].grouped)
        XCTAssertFalse(runs[2].grouped)
        XCTAssertFalse(runs[3].grouped)
        XCTAssertFalse(runs[4].grouped)
        XCTAssertFalse(runs[5].grouped)
        XCTAssertEqual(autoGroupSummary(Array(blocks[0..<3])), "Read, Edit, Test · 3 tools")
        XCTAssertEqual(autoGroupSummary(Array(blocks[0..<4])), "Read, Edit, Test… · 4 tools")
    }

    func testTraceSummaryFormattingAndHighlights() {
        let now = Date(timeIntervalSince1970: 1_794_217_210)
        let fourSecAgo = ISO8601DateFormatter().string(from: now.addingTimeInterval(-4))
        let blocks: [Block] = [
            .tool(Tool(duration_ms: 4200, id: "th", kind: .thought, name: "Thinking", state: .done)),
            .tool(Tool(id: "t1", name: "Read", state: .done)),
            .tool(Tool(id: "t2", name: "Edit", state: .done)),
            .tool(Tool(id: "s1", kind: .source, name: "Spec", state: .done)),
            .tool(Tool(
                id: "p1",
                items: [
                    TraceItem(label: "One", state: .done),
                    TraceItem(label: "Two", state: .running),
                ],
                kind: .plan,
                name: "Plan",
                state: .running)),
        ]
        let summary = traceSummary(blocks, now: now)
        XCTAssertTrue(summary.running)
        XCTAssertFalse(summary.failed)
        XCTAssertEqual(summary.head, "Thought 4s · 2 tools · 1 source · Plan 1/2")

        let runningThought: [Block] = [
            .tool(Tool(id: "th-run", kind: .thought, name: "Thinking", since: fourSecAgo, state: .running)),
            .tool(Tool(id: "t-fail", name: "Test", state: .failed)),
        ]
        let live = traceSummary(runningThought, now: now)
        XCTAssertTrue(live.running)
        XCTAssertTrue(live.failed)
        XCTAssertTrue(live.hasRunningSince)
        XCTAssertEqual(live.head, "Thinking 4s · 1 tool")

        let settledThoughtRunningTool: [Block] = [
            .tool(Tool(id: "th-done", kind: .thought, name: "Thought", state: .done)),
            .tool(Tool(id: "t-run", name: "Build", state: .running)),
        ]
        XCTAssertEqual(traceSummary(settledThoughtRunningTool, now: now).head, "Thought · 1 tool")
        XCTAssertEqual(traceSummary([], now: now).head, "Trace")
        XCTAssertEqual(traceStepGlyph(.done, kind: .thought), "◦")
        XCTAssertEqual(traceStepGlyph(.done, kind: .plan), "☑")
        XCTAssertEqual(formatDurationMs(450), "450ms")
        XCTAssertEqual(formatDurationMs(4200), "4s")
        XCTAssertEqual(formatDurationMs(72_000), "1m 12s")
        XCTAssertEqual(highlightSet([0, 2, 2, 5]), [2, 5])
    }

    func testThoughtAndPlanShowBodyByDefaultAndFailedPrecedesRunningOnRail() throws {
        let bareThought = Block.tool(Tool(id: "t-bare", kind: .thought, name: "Thought", state: .done))
        let bodyThought = Block.tool(Tool(
            body: "Checked the retry budget and verified the handler timeout before editing.",
            id: "t-body",
            kind: .thought,
            name: "Thought",
            state: .done))
        XCTAssertGreaterThan(
            height(BlocksView(bodyThought, source: .core)),
            height(BlocksView(bareThought, source: .core)) + 10)

        let barePlan = Block.tool(Tool(id: "p-bare", kind: .plan, name: "Plan", state: .done))
        let fullPlan = Block.tool(Tool(
            id: "p-full",
            items: [
                TraceItem(label: "Update retry backoff", state: .done),
                TraceItem(label: "Run unit tests", state: .done),
            ],
            kind: .plan,
            name: "Plan",
            state: .done))
        XCTAssertGreaterThan(
            height(BlocksView(fullPlan, source: .core)),
            height(BlocksView(barePlan, source: .core)) + 20)

        let mixedRail = TraceRail(
            head: "Thinking · 1 tool",
            running: true,
            failed: true,
            open: false,
            toggle: {},
            blocks: [])
        XCTAssertGreaterThan(try pixels(mixedRail, Palette.defaultLight.red), 0)
        XCTAssertEqual(try pixels(mixedRail, Palette.defaultLight.green), 0)
    }

    func testTraceFixturesPassSnapshotChecksInLightAndDarkAt390And1440() throws {
        for name in ["message-trace", "section-trace", "section-trace-live"] {
            let block = try load(Block.self, "blocks/\(name).json")
            let expect = try load(TreeNode.self, "trees/swift/\(name).json")
            for size in [CGSize(width: 390, height: 844), CGSize(width: 1440, height: 900)] {
                let light = try Snapshot(block, size: size, look: Look(palette: .defaultLight, still: true))
                    .run([], expect: expect, check: true)
                XCTAssertEqual(light.faults, [], "\(name) light at \(size)")
                let dark = try Snapshot(block, size: size, look: Look(palette: .defaultDark, still: true))
                    .run([], expect: expect, check: true)
                XCTAssertEqual(dark.faults, [], "\(name) dark at \(size)")
            }
        }
    }
}
