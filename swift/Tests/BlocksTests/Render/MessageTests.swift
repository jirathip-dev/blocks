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

    func testAnOwnerMessageDrawsRightAlignedInATintedBubbleWithTrailingFilesAndTime() throws {
        var palette = Palette.defaultLight
        palette.lead = Color(red: 0, green: 0.4, blue: 1)
        let look = Look(palette: palette, still: true)
        let owner = try fixture("message-owner")
        let agent = try fixture("message")
        let tinted = { (r: UInt8, g: UInt8, b: UInt8, a: UInt8) in
            a > 200 && Int(b) - Int(r) > 25 && r > 180 && b > 220
        }
        for width in [CGFloat(390), CGFloat(1440)] {
            let view = BlocksView(owner, source: .core).environment(\.look, look)
            XCTAssertGreaterThan(try pixels(view, width: width, columns: 0.55...1.0, tinted), 200, "tinted bubble on trailing side at \(width)")
            XCTAssertEqual(try pixels(view, width: width, columns: 0.0...0.2, tinted), 0, "no bubble on leading side at \(width)")
            XCTAssertEqual(try pixels(view, width: width, columns: 0.0...0.15), 0, "files and time stay on trailing side at \(width)")
            let agentView = BlocksView(agent, source: .core).environment(\.look, look)
            XCTAssertEqual(try pixels(agentView, width: width, tinted), 0, "agent keeps untinted look at \(width)")
        }
        guard case .message(var noFiles) = owner else { return XCTFail("no owner message") }
        noFiles.files = nil
        var noTime = noFiles
        noTime.time = nil
        let fullH = height(BlocksView(owner, source: .core).environment(\.look, look))
        let noFilesH = height(BlocksView(.message(noFiles), source: .core).environment(\.look, look))
        let noTimeH = height(BlocksView(.message(noTime), source: .core).environment(\.look, look))
        XCTAssertGreaterThan(fullH, noFilesH + 40, "attachments draw under owner bubble")
        XCTAssertGreaterThan(noFilesH, noTimeH + 8, "time draws under owner bubble")
    }
}
