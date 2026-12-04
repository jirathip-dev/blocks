import Blocks
import BlocksUI
import Foundation
import SwiftUI
import XCTest

extension RenderTests {
    func testASrcWithNoSchemeDrawsThePictureFromTheHostBundleElseTheAltBox() throws {
        let red = { (r: UInt8, g: UInt8, b: UInt8, a: UInt8) in r > 200 && g < 40 && b < 40 && a > 200 }
        func drawn(_ json: String) throws -> Int {
            try pixels(BlocksView(try block(json), source: .core).environment(\.pictureBundle, .module), red)
        }
        let kinds = [
            #"{"type": "images", "id": "i", "items": [{"src": "NAME", "alt": "a"}]}"#,
            #"{"type": "media", "id": "m", "src": "NAME", "alt": "a", "width": 64, "height": 64}"#,
            #"{"type": "choice", "id": "c", "action": "pick", "options": [{"value": "a", "label": "A", "src": "NAME"}]}"#,
        ]
        for json in kinds {
            XCTAssertGreaterThan(try drawn(json.replacingOccurrences(of: "NAME", with: "bundled-red")), 400, json)
            XCTAssertGreaterThan(try drawn(json.replacingOccurrences(of: "NAME", with: "bundled-red.png")), 400, json)
            XCTAssertEqual(try drawn(json.replacingOccurrences(of: "NAME", with: "no-such-picture")), 0, json)
        }
    }
}
