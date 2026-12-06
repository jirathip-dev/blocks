import Blocks
import BlocksUI
import Foundation
import AppKit
import SwiftUI
import XCTest

private final class Faces: @unchecked Sendable {
    var seen: Set<String> = []
}

private struct Recording: FinishStyle {
    let faces: Faces

    func body(_ part: FinishPart) -> some View {
        let variant = part.variant.map { "\($0)" } ?? "-"
        faces.seen.insert("\(variant) \(part.fraction.map { "\($0)" } ?? "-") \(part.text ?? "-")")
        return part.content
    }
}

private struct Same: FinishStyle {
    func body(_ part: FinishPart) -> some View { part.content }
}

extension RenderTests {
    private func gauge(_ value: Int) throws -> Block {
        try block(#"{"type": "gauge", "title": "Battery", "value": \#(value), "marks": [{"label": "LOW", "at": 0}]}"#)
    }

    func testAGaugesRingFillsTheLeadColourByItsValueAndNoneAtZero() throws {
        let lead = try near(Look(still: true).palette.lead)
        let at = { (value: Int) in try self.pixels(BlocksView(try self.gauge(value), source: .core), lead) }
        let (zero, low, high) = (try at(0), try at(20), try at(80))
        XCTAssertGreaterThan(low - zero, 100)
        XCTAssertGreaterThan(high - zero, (low - zero) * 3)
    }

    func testAnAppsGaugeStyleIsHandedEachFaceWithItsFractionAndBlocksRingPaintsNothing() throws {
        let faces = Faces()
        let lead = try near(Look(still: true).palette.lead)
        let plain = { (value: Int) in try self.pixels(BlocksView(try self.gauge(value), source: .core), lead) }
        let styled = { (value: Int) in
            try self.pixels(BlocksView(try self.gauge(value), source: .core).finishStyle(.gauge, Same()), lead)
        }
        let ring = try plain(80) - plain(20)
        XCTAssertLessThan(abs(try styled(80) - styled(20)) * 20, ring)
        _ = try pixels(BlocksView(try fixture("gauge"), source: .core).finishStyle(.gauge, Recording(faces: faces)))
        XCTAssertEqual(faces.seen, ["primary 0.82 82", "- 0.72 -", "- 0.86 -"])
    }
}
