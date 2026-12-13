import AppKit
import Blocks
import BlocksSnapshot
import BlocksUI
import Foundation
import SwiftUI
import XCTest

@MainActor
final class ProseRhythmTests: XCTestCase {
    private func height(_ view: some View, width: CGFloat = 390) -> CGFloat {
        NSHostingView(rootView: view.frame(width: width)).fittingSize.height
    }

    private func pixels(_ view: some View, width: CGFloat) throws -> Int {
        let host = NSHostingView(rootView: view.frame(width: width))
        host.frame.size = host.fittingSize
        host.layout()
        let rep = try XCTUnwrap(host.bitmapImageRepForCachingDisplay(in: host.bounds))
        host.cacheDisplay(in: host.bounds, to: rep)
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
        return stride(from: 0, to: data.count, by: 4).filter { data[$0 + 3] > 0 }.count
    }

    private let repo = URL(fileURLWithPath: #filePath)
        .deletingLastPathComponent()
        .deletingLastPathComponent()
        .deletingLastPathComponent()
        .deletingLastPathComponent()

    func testProseMetricsMatchCanonicalTableAndClamping() {
        let cases: [(ProsePreset, ProseRhythm?, Double, Double, Double, Double, Double, Double, Double, Double, Double, Double)] = [
            (.compact, nil, 14, 13.3, 18.62, 9.31, 0.725, 19.86, 17.35, 15.42, 14.07, 17.62),
            (.body, nil, 14, 14.0, 21.70, 16.275, 0.8625, 22.21, 19.07, 16.66, 14.97, 19.78),
            (.doc, nil, 14, 15.75, 25.9875, 25.9875, 1.0, 26.46, 22.365, 19.215, 17.01, 23.625),
            (.body, .proseKnobs(ProseKnobs(flow: 0.65, preset: .doc)), 14, 15.75, 25.9875, 16.8919, 0.8075, 24.40, 21.09, 18.55, 16.77, 21.6956),
        ]
        for (ctx, rhythm, base, s, l, f, k, h1, h2, h3, h4, indent) in cases {
            let m = ProseMetrics.resolve(base: base, context: ctx, rhythm: rhythm, theme: nil, s1: 4, s2: 8)
            XCTAssertEqual(m.bodySize, s, accuracy: 0.01)
            XCTAssertEqual(m.lineHeight, l, accuracy: 0.01)
            XCTAssertEqual(m.flowUnit, f, accuracy: 0.01)
            XCTAssertEqual(m.headingK, k, accuracy: 0.001)
            XCTAssertEqual(m.headingSize(1), h1, accuracy: 0.02)
            XCTAssertEqual(m.headingSize(2), h2, accuracy: 0.02)
            XCTAssertEqual(m.headingSize(3), h3, accuracy: 0.02)
            XCTAssertEqual(m.headingSize(4), h4, accuracy: 0.02)
            XCTAssertEqual(m.headingSize(6), h4, accuracy: 0.02)
            XCTAssertEqual(m.indent, indent, accuracy: 0.02)
        }

        let doc = ProseMetrics.resolve(base: 14, context: .doc, rhythm: nil, theme: nil, s1: 4, s2: 8)
        XCTAssertEqual(doc.gapBefore(prev: nil, curr: .para), 0)
        XCTAssertEqual(doc.gapBefore(prev: .para, curr: .para), 0.65 * doc.flowUnit, accuracy: 1e-6)
        XCTAssertEqual(doc.gapBefore(prev: .para, curr: .heading(1)), 1.35 * doc.flowUnit, accuracy: 1e-6)
        XCTAssertEqual(doc.gapBefore(prev: .para, curr: .heading(2)), 1.15 * doc.flowUnit, accuracy: 1e-6)
        XCTAssertEqual(doc.gapBefore(prev: .para, curr: .heading(3)), 0.90 * doc.flowUnit, accuracy: 1e-6)
        XCTAssertEqual(doc.gapBefore(prev: .heading(2), curr: .para), 0.38 * doc.flowUnit, accuracy: 1e-6)
        XCTAssertEqual(doc.gapBefore(prev: .para, curr: .code), 0.85 * doc.flowUnit, accuracy: 1e-6)
        XCTAssertEqual(doc.gapBefore(prev: .rule, curr: .para), 1.00 * doc.flowUnit, accuracy: 1e-6)
        XCTAssertEqual(doc.gapBefore(prev: .list, curr: .nestedList), 0.22 * doc.flowUnit, accuracy: 1e-6)
        XCTAssertNotNil(doc.measure)

        let clamped = ProseMetrics.resolve(
            base: 14, context: .body,
            rhythm: .proseKnobs(ProseKnobs(flow: .nan, leading: 0.2, size: 99)),
            theme: nil, s1: 4, s2: 8
        )
        XCTAssertEqual(clamped.size, ProseConstants.sizeMax)
        XCTAssertEqual(clamped.leading, ProseConstants.leadingMin)
        XCTAssertEqual(clamped.flow, ProseConstants.body.flow)

        let unknownDoc = ProseMetrics.resolve(
            base: 14, context: .doc,
            rhythm: .prosePreset(ProsePreset(rawValue: "future")),
            theme: nil, s1: 4, s2: 8
        )
        XCTAssertEqual(unknownDoc.size, ProseConstants.doc.size)
        XCTAssertEqual(unknownDoc.leading, ProseConstants.doc.leading)
        XCTAssertEqual(unknownDoc.flow, ProseConstants.doc.flow)
        XCTAssertNotNil(unknownDoc.measure)

        let unknownCompact = ProseMetrics.resolve(
            base: 14, context: .compact,
            rhythm: .proseKnobs(ProseKnobs(flow: 0.9, preset: ProsePreset(rawValue: "future"))),
            theme: nil, s1: 4, s2: 8
        )
        XCTAssertEqual(unknownCompact.size, ProseConstants.compact.size)
        XCTAssertEqual(unknownCompact.leading, ProseConstants.compact.leading)
        XCTAssertEqual(unknownCompact.flow, 0.9)
        XCTAssertNil(unknownCompact.measure)
    }

    func testTextRhythmAndStyleProseDecodeAndRoundTrip() throws {
        let presetJSON = Data(#"{"type":"text","rhythm":"doc","parts":[{"part":"para","spans":[{"text":"hi"}]}]}"#.utf8)
        let knobJSON = Data(#"{"type":"text","rhythm":{"preset":"doc","flow":0.65},"markdown":"hi"}"#.utf8)
        let plainJSON = Data(#"{"type":"text","text":"legacy"}"#.utf8)
        let b1 = try JSONDecoder().decode(Block.self, from: presetJSON)
        let b2 = try JSONDecoder().decode(Block.self, from: knobJSON)
        let b3 = try JSONDecoder().decode(Block.self, from: plainJSON)
        guard case .text(let t1) = b1, case .text(let t2) = b2, case .text(let t3) = b3 else {
            return XCTFail("expected text blocks")
        }
        XCTAssertEqual(t1.rhythm, .prosePreset(.doc))
        XCTAssertEqual(t2.rhythm, .proseKnobs(ProseKnobs(flow: 0.65, preset: .doc)))
        XCTAssertNil(t3.rhythm)

        let styleJSON = Data(#"{"format":2,"type":"default","radius":1,"surface":"glass","fills":"tint","marks":"symbols","sections":"title","labels":{},"prose":{"compact":{"size":0.9,"leading":1.35,"flow":0.45}}}"#.utf8)
        let style = try JSONDecoder().decode(Style.self, from: styleJSON)
        XCTAssertEqual(style.prose?.compact, ProseTriple(flow: 0.45, leading: 1.35, size: 0.9))
        let themed = ProseMetrics.resolve(base: 14, context: .compact, rhythm: nil, theme: style.prose, s1: 4, s2: 8)
        XCTAssertEqual(themed.size, 0.9)
        XCTAssertEqual(themed.leading, 1.35)
        XCTAssertEqual(themed.flow, 0.45)
    }

    func testProseFixtureRendersInLightAndDarkAndScalesByContainer() throws {
        let data = try Data(contentsOf: repo.appendingPathComponent("fixtures/screens/prose-rhythm.json"))
        let screen = try JSONDecoder().decode(Block.self, from: data)
        for palette in [Palette.defaultLight, Palette.defaultDark] {
            let look = Look(palette: palette, style: .bundled, still: true)
            for width in [390.0, 1440.0] {
                let view = BlocksView(screen, source: .core).environment(\.look, look)
                XCTAssertGreaterThan(try pixels(view, width: width), 0, "empty render at \(width) dark=\(palette.dark)")
            }
        }

        let sampleParts = #"[{"part":"heading","level":2,"spans":[{"text":"Heading"}]},{"part":"para","spans":[{"text":"Body line one"}]},{"part":"para","spans":[{"text":"Body line two"}]}]"#
        let emptyDoc = try JSONDecoder().decode(Block.self, from: Data(#"{"type":"screen","id":"s","bar":false,"blocks":[]}"#.utf8))
        let docBlock = try JSONDecoder().decode(Block.self, from: Data(#"{"type":"screen","id":"s","bar":false,"blocks":[{"type":"text","id":"p","parts":\#(sampleParts)}]}"#.utf8))
        let emptyCard = try JSONDecoder().decode(Block.self, from: Data(#"{"type":"card","id":"c","blocks":[]}"#.utf8))
        let cardBlock = try JSONDecoder().decode(Block.self, from: Data(#"{"type":"card","id":"c","blocks":[{"type":"text","id":"p","parts":\#(sampleParts)}]}"#.utf8))
        let emptyMsg = try JSONDecoder().decode(Block.self, from: Data(#"{"type":"message","id":"m","role":"agent","name":"Scout","blocks":[]}"#.utf8))
        let msgBlock = try JSONDecoder().decode(Block.self, from: Data(#"{"type":"message","id":"m","role":"agent","name":"Scout","blocks":[{"type":"text","id":"p","parts":\#(sampleParts)}]}"#.utf8))
        let look = Look(still: true)
        let deltaDoc = height(BlocksView(docBlock, source: .core).environment(\.look, look)) - height(BlocksView(emptyDoc, source: .core).environment(\.look, look))
        let deltaCard = height(BlocksView(cardBlock, source: .core).environment(\.look, look)) - height(BlocksView(emptyCard, source: .core).environment(\.look, look))
        let deltaMsg = height(BlocksView(msgBlock, source: .core).environment(\.look, look)) - height(BlocksView(emptyMsg, source: .core).environment(\.look, look))
        XCTAssertGreaterThan(deltaDoc, deltaCard, "doc prose delta \(deltaDoc) should exceed card \(deltaCard)")
        XCTAssertGreaterThan(deltaCard, deltaMsg, "card prose delta \(deltaCard) should exceed message \(deltaMsg)")

        let parts1 = #"[{"part":"heading","level":2,"spans":[{"text":"Plan"}]}]"#
        let parts2 = #"[{"part":"heading","level":2,"spans":[{"text":"Plan"}]},{"part":"para","spans":[{"text":"Settled streaming line"}]}]"#
        let parts3 = #"[{"part":"heading","level":2,"spans":[{"text":"Plan"}]},{"part":"para","spans":[{"text":"Settled streaming line"}]},{"part":"list","ordered":false,"items":[[{"text":"Item A"}]]}]"#
        let h1Stream = height(BlocksView(try JSONDecoder().decode(Block.self, from: Data(#"{"type":"text","id":"st","streaming":true,"parts":\#(parts1)}"#.utf8)), source: .core).environment(\.look, look))
        let h1Settled = height(BlocksView(try JSONDecoder().decode(Block.self, from: Data(#"{"type":"text","id":"st","streaming":false,"parts":\#(parts1)}"#.utf8)), source: .core).environment(\.look, look))
        XCTAssertEqual(h1Stream, h1Settled, accuracy: 0.5, "heading caret removal must not shift height")

        let h2Stream = height(BlocksView(try JSONDecoder().decode(Block.self, from: Data(#"{"type":"text","id":"st","streaming":true,"parts":\#(parts2)}"#.utf8)), source: .core).environment(\.look, look))
        let h2Settled = height(BlocksView(try JSONDecoder().decode(Block.self, from: Data(#"{"type":"text","id":"st","streaming":false,"parts":\#(parts2)}"#.utf8)), source: .core).environment(\.look, look))
        XCTAssertEqual(h2Stream, h2Settled, accuracy: 0.5, "para caret removal must not shift height")

        let h3Stream = height(BlocksView(try JSONDecoder().decode(Block.self, from: Data(#"{"type":"text","id":"st","streaming":true,"parts":\#(parts3)}"#.utf8)), source: .core).environment(\.look, look))
        let h3Settled = height(BlocksView(try JSONDecoder().decode(Block.self, from: Data(#"{"type":"text","id":"st","streaming":false,"parts":\#(parts3)}"#.utf8)), source: .core).environment(\.look, look))
        XCTAssertEqual(h3Stream, h3Settled, accuracy: 0.5, "list caret removal must not shift height")

        let metrics = ProseMetrics.resolve(base: 14, context: .body, rhythm: nil, theme: nil, s1: 4, s2: 8)
        let paraOnly = height(BlocksView(try JSONDecoder().decode(Block.self, from: Data(#"{"type":"text","id":"p1","parts":[{"part":"para","spans":[{"text":"Settled streaming line"}]}]}"#.utf8)), source: .core).environment(\.look, look))
        let listOnly = height(BlocksView(try JSONDecoder().decode(Block.self, from: Data(#"{"type":"text","id":"l1","parts":[{"part":"list","ordered":false,"items":[[{"text":"Item A"}]]}]}"#.utf8)), source: .core).environment(\.look, look))
        XCTAssertEqual(h2Settled - h1Settled, paraOnly + CGFloat(metrics.gapBefore(prev: .heading(2), curr: .para)), accuracy: 1.0)
        XCTAssertEqual(h3Settled - h2Settled, listOnly + CGFloat(metrics.gapBefore(prev: .para, curr: .list)), accuracy: 1.0)
    }
}
