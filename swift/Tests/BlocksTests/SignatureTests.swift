import Foundation
import ImageIO
import XCTest

@testable import BlocksUI

final class SignatureTests: XCTestCase {
    private func ink(_ url: URL) throws -> (image: CGImage, px: [UInt8]) {
        let data = try Data(contentsOf: url)
        XCTAssertEqual([UInt8](data.prefix(8)), [137, 80, 78, 71, 13, 10, 26, 10])
        let image = try XCTUnwrap(CGImageSourceCreateWithData(data as CFData, nil).flatMap { CGImageSourceCreateImageAtIndex($0, 0, nil) })
        let (w, h) = (image.width, image.height)
        var px = [UInt8](repeating: 0, count: w * h * 4)
        let cx = try XCTUnwrap(
            CGContext(
                data: &px, width: w, height: h, bitsPerComponent: 8, bytesPerRow: w * 4, space: CGColorSpaceCreateDeviceRGB(),
                bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue))
        cx.draw(image, in: CGRect(x: 0, y: 0, width: w, height: h))
        return (image, px)
    }

    func testATypedNameIsAPNGOfBlackInkOnClearWithinTheCap() throws {
        let url = FileManager.default.temporaryDirectory.appendingPathComponent("\(UUID().uuidString).png")
        defer { try? FileManager.default.removeItem(at: url) }
        XCTAssertTrue(Ink.lettered("Ada Lovelace", to: url))
        let (image, px) = try ink(url)
        XCTAssertLessThanOrEqual(image.width, 1200)
        XCTAssertLessThanOrEqual(image.height, 400)
        XCTAssertGreaterThan(image.width, image.height, "one line of text")
        XCTAssertEqual(px[3], 0, "a clear corner")
        let opaque = stride(from: 0, to: px.count, by: 4).filter { px[$0 + 3] > 200 }
        XCTAssertGreaterThan(opaque.count, 50)
        XCTAssertTrue(opaque.allSatisfy { Int(px[$0]) + Int(px[$0 + 1]) + Int(px[$0 + 2]) < 30 }, "black ink only")
        XCTAssertFalse(Ink.lettered("", to: url), "an empty name makes no file")
    }

    func testTheSignatureIsAPNGOfBlackInkOnClearCroppedToTheStrokeWithinTheCap() throws {
        let url = FileManager.default.temporaryDirectory.appendingPathComponent("\(UUID().uuidString).png")
        defer { try? FileManager.default.removeItem(at: url) }
        let stroke = (0...40).map { CGPoint(x: 40 + Double($0) * 20, y: 150 + sin(Double($0) / 3) * 60) }
        XCTAssertTrue(Ink.png([stroke, [CGPoint(x: 500, y: 260)]], to: url))
        let data = try Data(contentsOf: url)
        XCTAssertEqual([UInt8](data.prefix(8)), [137, 80, 78, 71, 13, 10, 26, 10])
        let image = try XCTUnwrap(CGImageSourceCreateWithData(data as CFData, nil).flatMap { CGImageSourceCreateImageAtIndex($0, 0, nil) })
        XCTAssertLessThanOrEqual(image.width, 1200)
        XCTAssertLessThanOrEqual(image.height, 400)
        let (w, h) = (image.width, image.height)
        var px = [UInt8](repeating: 0, count: w * h * 4)
        let cx = try XCTUnwrap(
            CGContext(
                data: &px, width: w, height: h, bitsPerComponent: 8, bytesPerRow: w * 4, space: CGColorSpaceCreateDeviceRGB(),
                bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue))
        cx.draw(image, in: CGRect(x: 0, y: 0, width: w, height: h))
        XCTAssertEqual(px[3], 0, "a clear corner")
        let opaque = stride(from: 0, to: px.count, by: 4).filter { px[$0 + 3] > 200 }
        XCTAssertGreaterThan(opaque.count, 50)
        XCTAssertTrue(opaque.allSatisfy { Int(px[$0]) + Int(px[$0 + 1]) + Int(px[$0 + 2]) < 30 }, "black ink only")
        XCTAssertFalse(Ink.png([], to: url), "an empty pad makes no file")
    }
}
