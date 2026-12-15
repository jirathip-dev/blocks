import Blocks
import BlocksSnapshot
@testable import BlocksUI
import CoreGraphics
import Foundation
import ImageIO
import SwiftUI
import XCTest

@MainActor
final class CodeLinesTests: XCTestCase {
    private func block(_ part: [String: Any]) throws -> Block {
        let json: [String: Any] = ["type": "text", "id": "f", "parts": [part.merging(["part": "code"]) { a, _ in a }]]
        return try JSONDecoder().decode(Block.self, from: JSONSerialization.data(withJSONObject: json))
    }

    private func nodes(_ n: TreeNode?) -> [TreeNode] {
        guard let n else { return [] }
        return [n] + n.children.flatMap(nodes)
    }

    private func tinted(_ png: Data) throws -> Int {
        let source = try XCTUnwrap(CGImageSourceCreateWithData(png as CFData, nil))
        let image = try XCTUnwrap(CGImageSourceCreateImageAtIndex(source, 0, nil))
        let (w, h) = (image.width, image.height)
        var bytes = [UInt8](repeating: 0, count: w * h * 4)
        bytes.withUnsafeMutableBytes { buf in
            let ctx = CGContext(
                data: buf.baseAddress, width: w, height: h, bitsPerComponent: 8, bytesPerRow: w * 4,
                space: CGColorSpaceCreateDeviceRGB(), bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)
            ctx?.draw(image, in: CGRect(x: 0, y: 0, width: w, height: h))
        }
        return stride(from: 0, to: bytes.count, by: 4).filter { i in
            let c = [Int(bytes[i]), Int(bytes[i + 1]), Int(bytes[i + 2])]
            return (c.max() ?? 0) - (c.min() ?? 0) > 24
        }.count
    }

    func testANumberedFilePassesTheCheckAt390And1440() throws {
        let text = (1...40).map { "let x\($0) = \($0); // \(String(repeating: "long ", count: $0 == 1 ? 40 : 1))" }.joined(separator: "\n")
        let b = try block(["lang": "rust", "text": text, "first": 7, "line": "why", "fold": 0, "mark": 9])
        for size in [CGSize(width: 390, height: 844), CGSize(width: 1440, height: 900)] {
            let run = try Snapshot(b, size: size).run([], check: true)
            XCTAssertEqual(run.faults, [], "\(size)")
        }
    }

    func testALineNumbersTapSendsItsLineOnItsBlock() throws {
        var sent: [BlockAction] = []
        let code = PartCode(first: 7, line: "why", mark: 9, text: "a\nb")
        let g = try XCTUnwrap(ProseCode.gutter(code, block: "f") { sent.append($0) })
        XCTAssertEqual([g.first, g.mark], [7, 9])
        try XCTUnwrap(g.tap)(1234)
        XCTAssertEqual(sent, [BlockAction(action: "why", block: "f", values: ["line": .number(1234)])])
        XCTAssertNil(try XCTUnwrap(ProseCode.gutter(PartCode(first: 1, text: "a"), block: "f") { sent.append($0) }).tap)
        XCTAssertNil(ProseCode.gutter(PartCode(text: "a"), block: "f") { sent.append($0) })
    }

    func testAKnownLangDrawsItsRolesInTintedInkAndAnUnknownOneDrawsNone() throws {
        let words = "fn main() { let s = \"x\"; 42 } // note"
        let shot = { (runs: [[SyntaxRun]]?) throws -> Data in
            let line = CodeBox(shown: words, copy: words, label: nil, caret: nil, highlight: nil, runs: runs).lineText(0, words)
            let r = ImageRenderer(content: line.font(.system(size: 24, design: .monospaced)).foregroundStyle(Palette.defaultDark.foreground).padding().background(Palette.defaultDark.card))
            let image = try XCTUnwrap(r.cgImage)
            let data = NSMutableData()
            let dest = try XCTUnwrap(CGImageDestinationCreateWithData(data, "public.png" as CFString, 1, nil))
            CGImageDestinationAddImage(dest, image, nil)
            CGImageDestinationFinalize(dest)
            return data as Data
        }
        XCTAssertEqual(Palette.defaultLight.syntax[.keyword], Palette(tokens: blocksDefaultLight.tokens, dark: false)?.syntax[.keyword])
        XCTAssertGreaterThan(try tinted(shot(codeLines("rust", words))), 20)
        XCTAssertEqual(try tinted(shot(codeLines("brainfuck", words))), 0)
        XCTAssertEqual(try tinted(shot(nil)), 0)
    }
}
