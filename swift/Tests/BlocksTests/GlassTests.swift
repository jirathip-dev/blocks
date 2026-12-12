import Blocks
import BlocksSnapshot
import BlocksUI
import CoreGraphics
import Foundation
import ImageIO
import XCTest

private struct CleanLook: Decodable {
    struct Mode: Decodable { let tokens: [String: String] }
    struct Schemes: Decodable { let dark: Mode }
    let schemes: Schemes
    let style: Style
}

private struct Looks: Decodable { let clean: CleanLook }

@MainActor
final class GlassTests: XCTestCase {
    private let root = URL(fileURLWithPath: #filePath).deletingLastPathComponent().appendingPathComponent("../../..")

    private func cleanLook() throws -> CleanLook {
        try JSONDecoder().decode(Looks.self, from: Data(contentsOf: root.appendingPathComponent("site/looks.json"))).clean
    }

    private func clean(_ surface: Surface = .glass, opaque: Bool = false) throws -> Look {
        let clean = try cleanLook()
        var style = clean.style
        style.surface = surface
        let palette = try XCTUnwrap(Palette(tokens: clean.schemes.dark.tokens, dark: true))
        var look = Look(palette: palette, style: style, still: true, tiles: Tiles(tokens: clean.schemes.dark.tokens))
        look.opaque = opaque
        return look
    }

    private func find(_ n: TreeNode?, _ id: String) -> TreeNode? {
        guard let n else { return nil }
        return n.id == id ? n : n.children.lazy.compactMap { self.find($0, id) }.first
    }

    private func ground(_ look: Look, width: CGFloat) throws -> [Double] {
        let screen = try JSONDecoder().decode(
            Block.self, from: Data(contentsOf: root.appendingPathComponent("fixtures/screens/glass.json")))
        let run = try Snapshot(screen, size: CGSize(width: width, height: 4000), look: look).run([])
        let rect = try XCTUnwrap(find(run.trees["shot"], "ask-pill")?.rect)
        let source = try XCTUnwrap(CGImageSourceCreateWithData(try XCTUnwrap(run.pngs["shot"]) as CFData, nil))
        let image = try XCTUnwrap(CGImageSourceCreateImageAtIndex(source, 0, nil))
        let (w, h) = (image.width, image.height)
        let scale = Double(w) / width
        let (x, y) = (Int((rect[0] + 4) * scale), Int((rect[1] + rect[3] / 2) * scale))
        XCTAssertTrue(x < w && y < h, "the pill at \(rect) is outside the \(w)x\(h) shot")
        var data = [UInt8](repeating: 0, count: w * h * 4)
        data.withUnsafeMutableBytes { bytes in
            let context = CGContext(
                data: bytes.baseAddress, width: w, height: h, bitsPerComponent: 8, bytesPerRow: w * 4,
                space: CGColorSpaceCreateDeviceRGB(), bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)
            context?.draw(image, in: CGRect(x: 0, y: 0, width: w, height: h))
        }
        let i = (min(y, h - 1) * w + min(x, w - 1)) * 4
        XCTAssertEqual(data[i + 3], 255, "the sampled point is not painted")
        let px = Array(data[i..<i + 4])
        return px.prefix(3).map { Double($0) }
    }

    private func rgb(_ hex: String) -> [Double] {
        let v = UInt32(hex.dropFirst(), radix: 16) ?? 0
        return [Double((v >> 16) & 0xff), Double((v >> 8) & 0xff), Double(v & 0xff)]
    }

    private func contrast(_ a: [Double], _ b: [Double]) -> Double {
        let linear = { (v: Double) -> Double in
            let s = v / 255
            return s <= 0.03928 ? s / 12.92 : pow((s + 0.055) / 1.055, 2.4)
        }
        let lum = { (c: [Double]) -> Double in 0.2126 * linear(c[0]) + 0.7152 * linear(c[1]) + 0.0722 * linear(c[2]) }
        let (x, y) = (lum(a), lum(b))
        return (max(x, y) + 0.05) / (min(x, y) + 0.05)
    }

    private func near(_ a: [Double], _ b: [Double]) -> Bool { zip(a, b).allSatisfy { abs($0 - $1) <= 3 } }

    func testCleanDarksComposerPillIsGlassAt390And1440AndItsTextKeepsContrast() throws {
        let look = try clean()
        let tokens = try cleanLook().schemes.dark.tokens
        let card = rgb(tokens["--card"] ?? ""), fg = rgb(tokens["--fg"] ?? "")
        for width in [390.0, 1440.0] {
            let glass = try ground(look, width: width)
            XCTAssertFalse(near(glass, card), "\(width): the pill draws the tiled card, not glass: \(glass)")
            XCTAssertGreaterThanOrEqual(contrast(glass, fg), 4.5, "\(width): \(glass)")
        }
    }

    func testReducedTransparencyAndASolidSurfaceDrawThePillAsTheOpaqueCard() throws {
        let tokens = try cleanLook().schemes.dark.tokens
        let card = rgb(tokens["--card"] ?? "")
        for width in [390.0, 1440.0] {
            let opaque = try ground(try clean(opaque: true), width: width)
            XCTAssertTrue(near(opaque, card), "\(width): reduced transparency: \(opaque) vs \(card)")
            let solid = try ground(try clean(.solid), width: width)
            XCTAssertTrue(near(solid, card), "\(width): surface solid: \(solid) vs \(card)")
        }
    }
}
