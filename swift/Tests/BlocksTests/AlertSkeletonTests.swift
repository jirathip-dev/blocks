import AppKit
import Blocks
@testable import BlocksUI
import Foundation
import SwiftUI
import XCTest

@MainActor
final class AlertSkeletonTests: XCTestCase {
    private func block(_ json: String) throws -> Block { try JSONDecoder().decode(Block.self, from: Data(json.utf8)) }

    private func view(_ json: String, look: Look = Look(still: true)) throws -> some View {
        BlocksView(try block(json), source: .core).frame(width: 390).environment(\.look, look)
    }

    private func image(_ v: some View) throws -> (CGSize, Data) {
        let host = NSHostingView(rootView: v)
        host.frame.size = host.fittingSize
        host.layout()
        let rep = try XCTUnwrap(host.bitmapImageRepForCachingDisplay(in: host.bounds))
        host.cacheDisplay(in: host.bounds, to: rep)
        return (host.frame.size, try XCTUnwrap(rep.tiffRepresentation))
    }

    private func count(_ v: some View, _ colour: Color) throws -> Int {
        let rgb = try XCTUnwrap(NSColor(colour).usingColorSpace(.sRGB))
        let want = [rgb.redComponent, rgb.greenComponent, rgb.blueComponent].map { Int($0 * 255) }
        let (_, tiff) = try image(v)
        let rep = try XCTUnwrap(NSBitmapImageRep(data: tiff))
        var n = 0
        for x in 0..<rep.pixelsWide {
            for y in 0..<rep.pixelsHigh {
                guard let c = rep.colorAt(x: x, y: y)?.usingColorSpace(.sRGB), c.alphaComponent > 0.8 else { continue }
                let got = [c.redComponent, c.greenComponent, c.blueComponent].map { Int($0 * 255) }
                if zip(got, want).allSatisfy({ abs($0 - $1) < 12 }) { n += 1 }
            }
        }
        return n
    }

    func testAnAlertMarksItsToneAndGrowsWithItsBodyAndActions() throws {
        let palette = Look(still: true).palette
        let bad = try view(#"{"type": "alert", "title": "Dispatch failed", "tone": "bad"}"#)
        let ok = try view(#"{"type": "alert", "title": "Saved", "tone": "ok"}"#)
        XCTAssertGreaterThan(try count(bad, palette.red), 0, "the bad badge is red")
        XCTAssertEqual(try count(bad, palette.green), 0)
        XCTAssertGreaterThan(try count(ok, palette.green), 0, "the ok badge is green")
        let bare = try image(bad).0.height
        let full = try image(try view(
            #"{"type": "alert", "title": "Dispatch failed", "tone": "bad", "body": "Runner **mini-2** stopped.", "actions": [{"label": "Retry", "action": "retry"}]}"#
        )).0.height
        XCTAssertGreaterThan(full, bare + 30, "the body and the actions row add height")
        XCTAssertGreaterThanOrEqual(bare, 44, "the banner keeps a tap-sized height")
    }

    func testAnAlertsNameIsItsTitleAndOnlyABadOneIsAnAlertRole() throws {
        let bad = try block(#"{"type": "alert", "title": "Dispatch failed", "tone": "bad"}"#)
        let warn = try block(#"{"type": "alert", "title": "Offline", "tone": "warn", "dismiss": "hide"}"#)
        XCTAssertEqual(bad.a11y.role, "alert")
        XCTAssertEqual(bad.a11y.name, "Dispatch failed")
        XCTAssertEqual(warn.a11y.role, "status")
    }

    func testASkeletonIsNamedLoadingAndItsPresetsAndCountsSetItsHeight() throws {
        XCTAssertEqual(try block(#"{"type": "skeleton"}"#).a11y.name, "Loading…")
        XCTAssertEqual(try block(#"{"type": "skeleton", "label": "Loading lanes"}"#).a11y.name, "Loading lanes")
        let h = { (json: String) in try self.image(try self.view(json)).0.height }
        let line = try h(#"{"type": "skeleton"}"#)
        let text = try h(#"{"type": "skeleton", "variant": "text"}"#)
        let six = try h(#"{"type": "skeleton", "variant": "text", "lines": 6}"#)
        let list = try h(#"{"type": "skeleton", "variant": "list", "rows": 3}"#)
        let table = try h(#"{"type": "skeleton", "variant": "table", "rows": 3}"#)
        XCTAssertGreaterThan(line, 0)
        XCTAssertGreaterThan(text, line)
        XCTAssertGreaterThan(six, text)
        XCTAssertGreaterThanOrEqual(list, 3 * 44)
        XCTAssertGreaterThanOrEqual(table, 4 * 44, "a header row over its 3 rows")
        let rect = try h(#"{"type": "skeleton", "variant": "rect", "height": "xl"}"#)
        XCTAssertGreaterThan(rect, try h(#"{"type": "skeleton", "variant": "rect"}"#))
    }

    func testReduceMotionAStillLookOrZeroMotionStopsTheShimmer() throws {
        let moving = Look()
        XCTAssertTrue(moving.shimmers(reduceMotion: false))
        XCTAssertFalse(moving.shimmers(reduceMotion: true))
        XCTAssertFalse(Look(still: true).shimmers(reduceMotion: false))
        var calm = Look()
        calm.style.motion = 0
        XCTAssertFalse(calm.shimmers(reduceMotion: false))
    }
}
