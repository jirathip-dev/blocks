import Blocks
import BlocksUI
import Foundation
import AppKit
import SwiftUI
import XCTest

extension RenderTests {
    func testASecondMessageBySameSpeakerDrawsNoHead() throws {
        let pair = { (second: String) in
            try self.block(
                #"{"type": "section", "id": "s", "blocks": [{"type": "message", "id": "a", "role": "agent", "name": "Scout", "blocks": [{"type": "text", "id": "x", "text": "hi"}]}, {"type": "message", "id": "b", "role": "agent", "name": "\#(second)", "blocks": [{"type": "text", "id": "y", "text": "hi"}]}]}"#)
        }
        let same = height(BlocksView(try pair("Scout"), source: .core))
        let other = height(BlocksView(try pair("Mira"), source: .core))
        XCTAssertGreaterThan(other, same + 10)
    }

    func testAnAppViewStandsInTheAvatarSlotElseTheStillAvatarDraws() throws {
        var seen: [JSONValue] = []
        let red = { (r: UInt8, g: UInt8, b: UInt8, a: UInt8) in r > 200 && g < 40 && b < 40 && a > 200 }
        let bird = try AppBlocks([:], avatar: { json in
            seen.append(json)
            return AnyView(Color(red: 1, green: 0, blue: 0).frame(width: 20, height: 20))
        })
        let working = try fixture("message-activity")
        XCTAssertEqual(try pixels(BlocksView(working, source: .core).appBlocks(bird), red), 400)
        XCTAssertEqual(seen.last?["activity"]?["phrase"], .string("Reading both files"))
        XCTAssertEqual(try pixels(BlocksView(working, source: .core), red), 0)
        XCTAssertGreaterThan(try pixels(BlocksView(working, source: .core), width: 28), 0, "the still avatar")
    }

    func testAWorkingMessageDrawsItsPhraseAsTheBodysLastLine() throws {
        let working = try fixture("message-activity")
        guard case .message(var quiet) = working else { return XCTFail("no message") }
        quiet.activity = nil
        XCTAssertGreaterThan(height(BlocksView(working, source: .core)), height(BlocksView(.message(quiet), source: .core)) + 10)
    }
}
