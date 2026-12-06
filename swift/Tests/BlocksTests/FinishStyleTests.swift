import Blocks
import BlocksSnapshot
import BlocksUI
import CoreGraphics
import Foundation
import ImageIO
import SwiftUI
import XCTest

private final class Calls: @unchecked Sendable {
    var finishes: Set<String> = []
}

private struct Recording: FinishStyle {
    let calls: Calls

    func body(_ part: FinishPart) -> some View {
        calls.finishes.insert(part.finish.rawValue)
        return part.content
    }
}

private struct Same: FinishStyle {
    func body(_ part: FinishPart) -> some View { part.content }
}

private struct Flat: FinishStyle {
    func body(_ part: FinishPart) -> some View {
        part.content.background(part.isPressed ? Color(red: 0, green: 1, blue: 0) : Color(red: 1, green: 0, blue: 1))
    }
}

private typealias Pixel = (r: UInt8, g: UInt8, b: UInt8)

@MainActor
final class FinishStyleTests: XCTestCase {
    private let root = URL(fileURLWithPath: #filePath).deletingLastPathComponent().appendingPathComponent("../../..")
    private static let magenta = { (p: Pixel) in p.r > 240 && p.g < 15 && p.b > 240 }
    private static let green = { (p: Pixel) in p.r < 15 && p.g > 240 && p.b < 15 }

    private func fixtures() throws -> [(String, Block)] {
        let dir = root.appendingPathComponent("fixtures/blocks")
        return try FileManager.default.contentsOfDirectory(atPath: dir.path).filter { $0.hasSuffix(".json") }.sorted().map {
            ($0, try JSONDecoder().decode(Block.self, from: Data(contentsOf: dir.appendingPathComponent($0))))
        }
    }

    private func fixture(_ name: String) throws -> Block {
        try JSONDecoder().decode(Block.self, from: Data(contentsOf: root.appendingPathComponent("fixtures/blocks/\(name).json")))
    }

    private func pixels(_ png: Data?) throws -> (Int, [UInt8]) {
        let source = try XCTUnwrap(CGImageSourceCreateWithData(try XCTUnwrap(png) as CFData, nil))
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

    private func count(_ png: Data?, _ match: (Pixel) -> Bool) throws -> Int {
        let data = try pixels(png).1
        return stride(from: 0, to: data.count, by: 4).filter { match((data[$0], data[$0 + 1], data[$0 + 2])) }.count
    }

    private func pixel(_ png: Data?, x: Double, y: Double) throws -> Pixel {
        let (w, data) = try pixels(png)
        let i = (Int(y * 2) * w + Int(x * 2)) * 4
        return (data[i], data[i + 1], data[i + 2])
    }

    func testEveryPartThatWearsAFinishDrawsThroughTheAppsStyleForThatFinish() throws {
        for (file, block) in try fixtures() {
            let calls = Calls()
            var shot = Snapshot(block)
            for finish in Finish.allCases { shot = shot.finishStyle(finish, Recording(calls: calls)) }
            let worn = try shot.run([]).report.worn ?? [:]
            XCTAssertEqual(calls.finishes, worn.values.reduce(into: Set()) { $0.formUnion($1) }, file)
        }
    }

    func testASurfaceStyleReplacesTheCardsPaintAndKeepsItsTreeAndContent() throws {
        let card = try fixture("card")
        let plain = try Snapshot(card).run([])
        let styled = try Snapshot(card).finishStyle(.surface, Flat()).run([])
        XCTAssertEqual(styled.trees, plain.trees)
        XCTAssertEqual(try count(plain.pngs["shot"], Self.magenta), 0)
        let rect = try XCTUnwrap(styled.trees["shot"]?.rect)
        let inside = try pixel(styled.pngs["shot"], x: rect[0] + 1.5, y: rect[1] + rect[3] / 2)
        XCTAssertTrue(Self.magenta(inside), "the stripe or glass is drawn over the app's ground: \(inside)")
    }

    func testALabelOrMarkStyleThatKeepsTheContentDrawsThePlainRunsPixels() throws {
        let lettered = Finish.allCases.filter { $0.rawValue.hasSuffix("-label") || $0 == .mark }
        var styled = 0
        for (file, block) in try fixtures() {
            let plain = try Snapshot(block).run([])
            guard let worn = plain.report.worn, worn.values.joined().contains(where: lettered.map(\.rawValue).contains)
            else { continue }
            var shot = Snapshot(block)
            for finish in lettered { shot = shot.finishStyle(finish, Same()) }
            XCTAssertTrue(try pixels(shot.run([]).pngs["shot"]) == pixels(plain.pngs["shot"]), file)
            styled += 1
        }
        XCTAssertGreaterThan(styled, 10)
    }

    func testAHeldButtonHandsThePressToTheAppsGroundAndElseBlocksDimsIt() throws {
        let run = try fixture("run")
        let rest = try Snapshot(run).finishStyle(.button, Flat()).run([])
        let held = try Snapshot(run).finishStyle(.button, Flat()).held(["approve"]).run([])
        XCTAssertEqual(try count(rest.pngs["shot"], Self.green), 0)
        XCTAssertGreaterThan(try count(rest.pngs["shot"], Self.magenta), 400)
        XCTAssertGreaterThan(try count(held.pngs["shot"], Self.green), 400)
        XCTAssertEqual(try count(held.pngs["shot"], Self.magenta), 0)

        let unstyled = try Snapshot(run).finishStyle(.surface, Same()).run([])
        let dimmed = try Snapshot(run).finishStyle(.surface, Same()).held(["approve"]).run([])
        XCTAssertEqual(unstyled.trees, dimmed.trees)
        XCTAssertFalse(try pixels(unstyled.pngs["shot"]) == pixels(dimmed.pngs["shot"]))
    }
}
