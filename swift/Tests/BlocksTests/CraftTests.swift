import AppKit
import Blocks
import BlocksSnapshot
@testable import BlocksUI
import Foundation
import SwiftUI
import XCTest

@MainActor
final class CraftTests: XCTestCase {
    func testWireRoundTripForFigureTileInsetSectionAndEmptyStates() throws {
        let json = """
        {
          "type": "screen",
          "id": "craft",
          "title": "Craft",
          "blocks": [
            {
              "type": "stat",
              "id": "kpis",
              "items": [
                { "label": "Healthy", "value": 12, "tone": "ok", "figure": { "icon": "grid", "state": "ok" } },
                { "label": "Warn", "value": 2, "figure": { "icon": "gear", "tile": "warn" } },
                { "label": "Bare", "value": 3, "figure": { "icon": "send", "tile": false } }
              ]
            },
            {
              "type": "section",
              "id": "grp",
              "header": "Services",
              "frame": "inset",
              "blocks": [
                { "type": "card", "id": "c1", "title": "Primary" },
                {
                  "type": "list",
                  "id": "plain",
                  "rows": [],
                  "empty": "Nothing yet"
                }
              ]
            },
            {
              "type": "table",
              "id": "rich",
              "columns": [{ "id": "k", "label": "Key", "kind": "text" }],
              "rows": [],
              "empty": {
                "icon": "inbox",
                "tone": "info",
                "title": "All caught up",
                "detail": "Nothing waiting.",
                "action": { "label": "Refresh", "action": "refresh", "style": "primary" }
              }
            }
          ]
        }
        """
        let decoded = try JSONDecoder().decode(Block.self, from: Data(json.utf8))
        guard case let .screen(screen) = decoded, let blocks = screen.blocks else {
            return XCTFail("expected screen")
        }
        guard case let .stat(stat) = blocks[0], let items = stat.items else {
            return XCTFail("expected stat")
        }
        XCTAssertEqual(items[0].figure?.icon, "grid")
        XCTAssertNil(items[0].figure?.tile)
        XCTAssertEqual(items[1].figure?.tile, .tone(.warn))
        XCTAssertEqual(items[2].figure?.tile, .bool(false))
        XCTAssertNil(IconTile(figure: Figure(avatar: "MI", icon: "grid")))

        guard case let .section(section) = blocks[1] else {
            return XCTFail("expected section")
        }
        XCTAssertEqual(section.frame, .inset)
        guard case let .list(plain) = section.blocks[1] else {
            return XCTFail("expected list")
        }
        XCTAssertEqual(plain.empty, .string("Nothing yet"))

        guard case let .table(table) = blocks[2] else {
            return XCTFail("expected table")
        }
        guard case let .richEmpty(rich) = table.empty else {
            return XCTFail("expected rich empty")
        }
        XCTAssertEqual(rich.icon, "inbox")
        XCTAssertEqual(rich.tone, .info)
        XCTAssertEqual(rich.title, "All caught up")
        XCTAssertEqual(rich.detail, "Nothing waiting.")
        XCTAssertEqual(rich.action?.style, .primary)

        let reencoded = try JSONEncoder().encode(plain)
        let text = try XCTUnwrap(String(data: reencoded, encoding: .utf8))
        XCTAssertTrue(text.contains(#""empty":"Nothing yet""#), text)
    }

    private func rect(_ node: TreeNode?, _ id: String) -> [Double]? {
        guard let node else { return nil }
        if node.id == id { return node.rect }
        for child in node.children {
            if let found = rect(child, id) { return found }
        }
        return nil
    }

    private func renderPng(_ block: Block, width: CGFloat, height: CGFloat = 400) throws -> Data {
        let run = try Snapshot(block, size: CGSize(width: width, height: height)).run([], name: "s", check: true)
        XCTAssertEqual(run.faults, [], "width \(width)")
        return try XCTUnwrap(run.pngs["s"])
    }

    private func pressCta(_ block: Block, width: CGFloat = 600) async throws -> [BlockAction] {
        var sent: [BlockAction] = []
        let view = BlocksView(block, source: .core, act: { sent.append($0) }).frame(width: width).environment(\.look, Look(still: true))
        let host = NSHostingView(rootView: AnyView(view))
        let window = CraftWindow(contentRect: CGRect(origin: .zero, size: host.fittingSize), styleMask: [], backing: .buffered, defer: false)
        window.contentView = host
        window.setFrameOrigin(CGPoint(x: -10_000, y: -10_000))
        window.orderFrontRegardless()
        window.makeKey()
        host.layout()
        defer { window.orderOut(nil) }
        let btn = try XCTUnwrap(host.subviews.first { "\(type(of: $0))".contains("KeyViewProxy") }, "rich empty CTA button")
        let at = host.convert(CGPoint(x: btn.frame.midX, y: btn.frame.midY), to: nil)
        for type in [NSEvent.EventType.leftMouseDown, .leftMouseUp] {
            let event = try XCTUnwrap(
                NSEvent.mouseEvent(
                    with: type, location: at, modifierFlags: [], timestamp: ProcessInfo.processInfo.systemUptime, windowNumber: window.windowNumber, context: nil,
                    eventNumber: 0, clickCount: 1, pressure: 1))
            window.sendEvent(event)
            for _ in 0..<10 { await Task.yield() }
        }
        return sent
    }

    func testCraftFixtureRendersWithoutFaultsAtPhoneAndWideWidths() async throws {
        let root = URL(fileURLWithPath: #filePath)
            .deletingLastPathComponent()
            .deletingLastPathComponent()
            .deletingLastPathComponent()
            .deletingLastPathComponent()
        let data = try Data(contentsOf: root.appendingPathComponent("fixtures/guard/ok/ok-craft.json"))
        let screen = try JSONDecoder().decode(Block.self, from: data)
        var tableHeights: [Double: Double] = [:]
        for width in [390.0, 1440.0] {
            let run = try Snapshot(screen, size: CGSize(width: width, height: 1200))
                .run([], name: "craft-\(Int(width))", check: true)
            XCTAssertEqual(run.faults, [], "width \(width)")
            let tree = run.trees["craft-\(Int(width))"]
            let tableBox = try XCTUnwrap(rect(tree, "findings-table"), "width \(width)")
            tableHeights[width] = tableBox[3]
            XCTAssertGreaterThanOrEqual(tableBox[3], 120, "empty table keeps full framed height at width \(width)")
            let insetBox = try XCTUnwrap(rect(tree, "services"), "width \(width)")
            let cardBox = try XCTUnwrap(rect(tree, "summary-card"), "width \(width)")
            XCTAssertGreaterThan(cardBox[0], insetBox[0] + 8, "inset section pads child card at width \(width)")
        }
        XCTAssertGreaterThan(try XCTUnwrap(tableHeights[1440.0]), try XCTUnwrap(tableHeights[390.0]) + 15, "desktop empty table adds column header row above empty body")

        let listJson = """
        {
          "type": "list",
          "id": "alerts",
          "rows": [],
          "empty": {
            "icon": "inbox",
            "tone": "info",
            "title": "No active alerts",
            "detail": "All monitors are within threshold.",
            "action": { "label": "Add monitor", "action": "add", "style": "primary" }
          }
        }
        """
        let listBlock = try JSONDecoder().decode(Block.self, from: Data(listJson.utf8))
        let listSent = try await pressCta(listBlock)
        XCTAssertEqual(listSent.map(\.action), ["add"])
        XCTAssertEqual(listSent.map(\.block), ["alerts"])

        let tableA = try JSONDecoder().decode(
            Block.self,
            from: Data(
                """
                {
                  "type": "table",
                  "id": "deploys",
                  "columns": [{ "id": "env", "label": "Env", "kind": "text" }],
                  "rows": [],
                  "empty": {
                    "icon": "grid",
                    "tone": "accent",
                    "title": "No scheduled deploys",
                    "action": { "label": "Schedule", "action": "schedule", "style": "plain" }
                  }
                }
                """.utf8))
        let tableB = try JSONDecoder().decode(
            Block.self,
            from: Data(
                """
                {
                  "type": "table",
                  "id": "deploys",
                  "columns": [{ "id": "env", "label": "Target Environment", "kind": "text" }],
                  "rows": [],
                  "empty": {
                    "icon": "grid",
                    "tone": "accent",
                    "title": "No scheduled deploys",
                    "action": { "label": "Schedule", "action": "schedule", "style": "plain" }
                  }
                }
                """.utf8))
        XCTAssertNotEqual(try renderPng(tableA, width: 1440), try renderPng(tableB, width: 1440), "desktop empty table renders column headers")
        XCTAssertEqual(try renderPng(tableA, width: 390), try renderPng(tableB, width: 390), "phone empty table omits desktop column headers")
        let tableRun = try Snapshot(tableA, size: CGSize(width: 1440, height: 400))
            .run([], ids: DrawnIdList(blocks: ["deploys"], actions: ["schedule"]), check: true)
        XCTAssertEqual(tableRun.faults, [])
        let tableSent = try await pressCta(tableA, width: 1440)
        XCTAssertEqual(tableSent.map(\.action), ["schedule"])
        XCTAssertEqual(tableSent.map(\.block), ["deploys"])

        let tiledRow = Block.row(Row(figure: Figure(icon: "grid", state: .ok), id: "r1", title: "API"))
        let bareRow = Block.row(Row(figure: Figure(icon: "grid", state: .ok, tile: .bool(false)), id: "r1", title: "API"))
        XCTAssertNotEqual(try renderPng(tiledRow, width: 390, height: 120), try renderPng(bareRow, width: 390, height: 120), "default tinted IconTile differs from tile:false opt-out")

        let insetSec = Block.section(Blocks.Section(blocks: [tiledRow], frame: .inset, header: "Services", id: "s1"))
        let flatSec = Block.section(Blocks.Section(blocks: [tiledRow], header: "Services", id: "s1"))
        XCTAssertNotEqual(try renderPng(insetSec, width: 390, height: 200), try renderPng(flatSec, width: 390, height: 200), "inset section frame renders distinct surface container")
    }
}

private final class CraftWindow: NSWindow {
    override var canBecomeKey: Bool { true }
}
