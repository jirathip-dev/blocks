import AppKit
import Blocks
import BlocksSnapshot
@testable import BlocksUI
import Foundation
import SwiftUI
import XCTest

@MainActor
final class PickSeen {
    var frames: [String: CGRect] = [:]
    var hidden: [String: Bool] = [:]

    func keep(_ blocks: [DrawnBlock], _ proxy: GeometryProxy) -> Color {
        frames = [:]
        hidden = [:]
        func walk(_ b: DrawnBlock) {
            if let id = b.id {
                frames[id] = proxy[b.bounds]
                hidden[id] = b.hidden
            }
            b.children.forEach(walk)
        }
        blocks.forEach(walk)
        return .clear
    }
}

final class PickWindow: NSWindow {
    override var canBecomeKey: Bool { true }
}

@MainActor
final class StatTests: XCTestCase {
    private let queue = [
        ("queued", "4"), ("working", "7"), ("review", "12"), ("fixing", "3"),
        ("ready", "1"), ("blocked", "2"), ("merged", "128"), ("needs you", "0"),
    ]

    private func stat(_ items: ArraySlice<(String, String)>) throws -> Block {
        let tiles = items.map { #"{"label": "\#($0.0)", "value": "\#($0.1)"}"# }.joined(separator: ", ")
        return try JSONDecoder().decode(Block.self, from: Data(#"{"type": "stat", "id": "q", "items": [\#(tiles)]}"#.utf8))
    }

    private func drawn(_ items: ArraySlice<(String, String)>, at width: CGFloat) throws -> (height: CGFloat, seen: [Seen]) {
        let run = try Snapshot(try stat(items), size: CGSize(width: width, height: 844)).run([], name: "q", check: true)
        XCTAssertEqual(run.faults, [], "\(width)")
        let rect = try XCTUnwrap(run.trees["q"]?.rect)
        return (CGFloat(rect[3]), run.seen)
    }

    func testEightTilesFlowToAGridOfOneLineTilesAtPhoneWidths() throws {
        let seam = Tiles.default.seam
        for (width, columns) in [(390.0, 4), (320.0, 3)] {
            let tile = try drawn(queue.prefix(1), at: width).height
            let grid = try drawn(queue[...], at: width)
            let rows = CGFloat((queue.count + columns - 1) / columns)
            XCTAssertEqual(grid.height, rows * tile + (rows - 1) * seam, accuracy: 1, "\(width) pt")
            XCTAssertEqual(grid.seen.filter { $0.rule == "render/truncated" }.map(\.at), [], "\(width) pt")
        }
    }

    func testAnEmptyStatSizesToZero() throws {
        let run = try Snapshot(try stat([][...]), size: CGSize(width: 390, height: 844)).run([], name: "q", check: true)
        let rect = try XCTUnwrap(run.trees["q"]?.rect)
        XCTAssertEqual([rect[2], rect[3]], [0, 0])
    }

    func testFourTilesThatFitAWideRowStayOnOneRow() throws {
        let tile = try drawn(queue.prefix(1), at: 1440).height
        XCTAssertEqual(try drawn(queue.prefix(4), at: 1440).height, tile, accuracy: 0.5)
    }

    func testPickTilesWrapToTwoOrThreePerRowAt390AndStayOnOneRowAt1440() throws {
        let items = [
            ("expired", "Expired", 3, "bad"),
            ("missing", "Missing", 2, "bad"),
            ("soon30", "≤ 30 days", 4, "warn"),
            ("soon90", "≤ 90 days", 7, "info"),
            ("valid", "Valid", 18, "ok"),
            ("none", "No expiry", 5, "mute"),
        ]
        let encode = { (slice: ArraySlice<(String, String, Int, String)>, def: String?) throws -> Block in
            let tiles = slice.map {
                #"{"id": "\#($0.0)", "label": "\#($0.1)", "value": \#($0.2), "tone": "\#($0.3)"}"#
            }.joined(separator: ", ")
            let pick = def.map { #"{"name": "cert", "default": "\#($0)"}"# } ?? #"{"name": "cert"}"#
            return try JSONDecoder().decode(
                Block.self,
                from: Data(#"{"type": "stat", "id": "skills", "items": [\#(tiles)], "pick": \#(pick)}"#.utf8))
        }
        let seam = Tiles.default.seam
        let one = try Snapshot(try encode(items.prefix(1), nil), size: CGSize(width: 390, height: 844))
            .run([], name: "one", check: true)
        XCTAssertEqual(one.faults, [])
        let tileH = CGFloat(try XCTUnwrap(one.trees["one"]?.rect)[3])
        XCTAssertGreaterThanOrEqual(tileH, 44)

        for def in [nil, "expired"] {
            let block = try encode(items[...], def)
            let phone = try Snapshot(block, size: CGSize(width: 390, height: 844)).run([], name: "p", check: true)
            XCTAssertEqual(phone.faults, [], "390 \(def ?? "none")")
            let phoneH = CGFloat(try XCTUnwrap(phone.trees["p"]?.rect)[3])
            XCTAssertEqual(phoneH, 2 * tileH + seam, accuracy: 1, "390 wraps 6 tiles into 2 rows of 3")

            let wide = try Snapshot(block, size: CGSize(width: 1440, height: 900)).run([], name: "w", check: true)
            XCTAssertEqual(wide.faults, [], "1440 \(def ?? "none")")
            let wideH = CGFloat(try XCTUnwrap(wide.trees["w"]?.rect)[3])
            XCTAssertEqual(wideH, tileH, accuracy: 1, "1440 keeps 6 tiles on 1 row")
        }

        var fillStyle = Look(still: true).style
        fillStyle.current = .fill
        let fillLook = Look(palette: .defaultLight, style: fillStyle, still: true)
        let fillRun = try Snapshot(try encode(items[...], "expired"), size: CGSize(width: 390, height: 844), look: fillLook)
            .run([], name: "fill", check: true)
        XCTAssertEqual(fillRun.faults, [])
    }

    func testTappingPickTileTogglesAndClearsSelectionAndFiltersRowsBelow() async throws {
        let json = #"""
            {"type": "screen", "id": "skills", "blocks": [
              {"type": "stat", "id": "counts", "items": [
                {"id": "expired", "label": "Expired", "value": 3, "tone": "bad"},
                {"id": "valid", "label": "Valid", "value": 18, "tone": "ok"}
              ], "pick": {"name": "cert"}},
              {"type": "row", "id": "r-expired", "title": "Ada",
                "show": {"any": [{"eq": [{"get": "cert"}, null]}, {"eq": [{"get": "cert"}, "expired"]}]}},
              {"type": "row", "id": "r-valid", "title": "Ben",
                "show": {"any": [{"eq": [{"get": "cert"}, null]}, {"eq": [{"get": "cert"}, "valid"]}]}}
            ]}
            """#
        let screen = try JSONDecoder().decode(Block.self, from: Data(json.utf8))
        let seen = PickSeen()
        let view = BlocksView(screen, source: .core)
            .frame(width: 390, height: 600, alignment: .topLeading).environment(\.look, Look(still: true)).reportsBlocks()
            .overlayPreferenceValue(DrawnBlocks.self) { blocks in GeometryReader { seen.keep(blocks.blocks, $0) } }
        let host = NSHostingView(rootView: AnyView(view))
        let window = PickWindow(
            contentRect: CGRect(x: 0, y: 0, width: 390, height: 600), styleMask: [], backing: .buffered, defer: false)
        window.contentView = host
        window.setFrameOrigin(CGPoint(x: -10_000, y: -10_000))
        window.orderFrontRegardless()
        window.makeKey()
        defer { window.orderOut(nil) }
        host.layout()
        let counts = try XCTUnwrap(seen.frames["counts"])
        XCTAssertEqual(seen.hidden["r-expired"], false)
        XCTAssertEqual(seen.hidden["r-valid"], false)

        func click(_ at: CGPoint) async throws {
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

        let first = CGPoint(x: counts.minX + counts.width * 0.25, y: counts.midY)
        let second = CGPoint(x: counts.minX + counts.width * 0.75, y: counts.midY)
        try await click(first)
        XCTAssertEqual(seen.hidden["r-expired"], false)
        XCTAssertEqual(seen.hidden["r-valid"], true)
        try await click(second)
        XCTAssertEqual(seen.hidden["r-expired"], true)
        XCTAssertEqual(seen.hidden["r-valid"], false)
        try await click(second)
        XCTAssertEqual(seen.hidden["r-expired"], false)
        XCTAssertEqual(seen.hidden["r-valid"], false)
    }
}
