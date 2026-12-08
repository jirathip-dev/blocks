import Blocks
import BlocksSnapshot
import BlocksUI
import Foundation
import ImageIO
import SwiftUI
import XCTest

@MainActor
final class TerminalTests: XCTestCase {
    private let root = URL(fileURLWithPath: #filePath).deletingLastPathComponent().appendingPathComponent("../../..")
    private let sizes = [CGSize(width: 390, height: 844), CGSize(width: 1440, height: 900)]

    private func fixture(_ kind: String) throws -> JSONValue {
        try JSONDecoder().decode(JSONValue.self, from: Data(contentsOf: root.appendingPathComponent("fixtures/blocks/\(kind).json")))
    }

    private func screen(_ kind: String) throws -> Block {
        try JSONValue.object(["type": .string("screen"), "id": .string("s"), "title": .string("Terminal"), "blocks": .array([try fixture(kind)])])
            .decode(Block.self)
    }

    private func steps(_ id: String) throws -> [Step] {
        let json = """
            [{"clock": {"ms": 300}}, {"type": {"id": "\(id)", "text": "ls"}}, {"key": {"id": "\(id)", "key": "enter"}},
             {"key": {"id": "\(id)", "key": "c", "ctrl": true}}, {"key": {"id": "\(id)", "key": "up", "shift": true}},
             {"paste": {"id": "\(id)", "text": "echo one\\necho two"}},
             {"frame": {"k": "s", "from": 1, "rev": 2, "ops": [{"op": "paint", "id": "\(id)",
               "rows": [{"at": 2, "runs": [{"text": "Cargo.toml", "fg": 2}]}], "cursor": {"row": 3, "col": 0}}]}},
             {"type": {"id": "\(id)", "text": "d"}}, {"key": {"id": "\(id)", "key": "esc", "via": "row"}}, {"shot": {"name": "end"}}]
            """
        return try JSONDecoder().decode([Step].self, from: Data(json.utf8))
    }

    private func rgba(_ png: Data) throws -> (Int, [UInt8]) {
        let source = try XCTUnwrap(CGImageSourceCreateWithData(png as CFData, nil))
        let image = try XCTUnwrap(CGImageSourceCreateImageAtIndex(source, 0, nil))
        let (w, h) = (image.width, image.height)
        var data = [UInt8](repeating: 0, count: w * h * 4)
        data.withUnsafeMutableBytes { bytes in
            let context = CGContext(
                data: bytes.baseAddress, width: w, height: h, bitsPerComponent: 8, bytesPerRow: w * 4,
                space: CGColorSpaceCreateDeviceRGB(), bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)
            context?.draw(image, in: CGRect(x: 0, y: 0, width: w, height: h))
        }
        return (w, data)
    }

    private func count(_ png: Data, x: ClosedRange<Double>, y: ClosedRange<Double>, _ hit: ([Int]) -> Bool) throws -> Int {
        let (w, data) = try rgba(png)
        var n = 0
        for py in Int(y.lowerBound * 2)..<Int(y.upperBound * 2) {
            for px in Int(x.lowerBound * 2)..<Int(x.upperBound * 2) {
                let at = (py * w + px) * 4
                if hit([Int(data[at]), Int(data[at + 1]), Int(data[at + 2])]) { n += 1 }
            }
        }
        return n
    }

    private func near(_ rgb: [Int]) -> ([Int]) -> Bool { { px in zip(px, rgb).allSatisfy { abs($0 - $1) < 12 } } }

    func testTheFixturesDrawAsTheHTMLShotsDoAt390And1440InLightAndDark() throws {
        for (kind, height) in [("terminal", 402.0), ("terminal-watch", 230.0)] {
            let expect = try JSONDecoder().decode(
                TreeNode.self, from: Data(contentsOf: root.appendingPathComponent("fixtures/trees/swift/\(kind).json")))
            for size in sizes {
                for palette in [Palette.defaultLight, .defaultDark] {
                    let run = try Snapshot(try fixture(kind).decode(Block.self), size: size, look: Look(palette: palette, still: true))
                        .run([], expect: expect, check: true)
                    XCTAssertEqual(run.faults, [], "\(kind) \(size)")
                    let block = try JSONValue(XCTUnwrap(run.trees["shot"]))
                    XCTAssertEqual(block.string("drawn"), "native")
                    XCTAssertEqual(block["rect"]?.items.map(\.number), [16, 16, size.width - 32, height], "\(kind) \(size)")
                }
            }
        }
    }

    func testRunsSitOnTheGridInTheirColoursAndAWideRunTakesItsCells() throws {
        let run = try Snapshot(try fixture("terminal").decode(Block.self), look: Look(palette: .defaultLight, still: true)).run([])
        let png = try XCTUnwrap(run.pngs["shot"])
        let (cell, top, left) = (13.0 * 1266 / 2048, 25.0, 25.0)
        let row = { (n: Double) in (top + n * 16)...(top + n * 16 + 16) }
        let cols = { (a: Double, b: Double) in (left + a * cell)...(left + b * cell) }
        let ink = { (px: [Int]) in px.allSatisfy { $0 < 90 } }
        XCTAssertGreaterThan(try count(png, x: cols(12, 13), y: row(7), ink), 10, "the box edge after 日本語 (6 cells) and 한글 (4 cells) is in column 12")
        XCTAssertEqual(try count(png, x: cols(13, 30), y: row(7), ink), 0, "nothing after the box edge")
        XCTAssertGreaterThan(try count(png, x: cols(0, 2), y: row(6), near([0, 128, 255])), 100, "an [r, g, b] background")
        XCTAssertGreaterThan(try count(png, x: cols(0, 60), y: row(2), near([167, 89, 83])), 20, "index 1 is the scheme's red")
        XCTAssertGreaterThan(try count(png, x: cols(0, 40), y: row(4), near([28, 28, 28])), 400, "inverse paints the foreground behind")
    }

    func testAStageScriptSendsItsFitTypingKeysWithModifiersAndAPasteAsTheADRShapesThem() throws {
        for (size, wide) in zip(sizes, [false, true]) {
            let run = try Snapshot(try screen("terminal"), size: size).run(try steps("term"))
            let sent = run.report.sent
            XCTAssertGreaterThan(sent.count, 1)
            for a in sent { XCTAssertEqual([a.screen, a.block, a.action], ["s", "term", "type"]) }
            let events: [TermEvent] = try sent.flatMap { try XCTUnwrap($0.values?["events"]).decode([TermEvent].self) }
            guard case .resize(let first)? = events.first else { return XCTFail("\(events)") }
            XCTAssertEqual(first.rows, 24)
            XCTAssertTrue(wide ? first.cols > 60 : first.cols < 60, "\(first)")
            let fit = TermEvent.resize(first)
            let want: [TermEvent] = [
                    fit, .focus(TermEventFocus()), fit, .text(TermEventText(text: "ls")), .key(TermKey(key: "enter")),
                    .key(TermKey(ctrl: true, key: "c")), .key(TermKey(key: "up", shift: true)),
                .paste(TermEventPaste(text: "echo one\necho two")), .text(TermEventText(text: "d")),
            ]
            XCTAssertEqual(events, want)
            XCTAssertEqual(sent.count, 7, "the first fit alone, then focus, fit and ls in one action, then one action per step")
            XCTAssertEqual(run.report.dropped, ["key esc"])
        }
    }

    func testAReadOnlyTerminalSendsNothingTypedPressedPastedOrSized() throws {
        let run = try Snapshot(try screen("terminal-watch")).run(try steps("watch"))
        XCTAssertEqual(run.report.sent, [])
        XCTAssertEqual(run.report.dropped.sorted(), ["key c", "key enter", "key esc", "key up", "paste watch", "type watch", "type watch"])
    }
}
