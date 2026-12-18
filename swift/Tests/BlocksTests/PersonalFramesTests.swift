import Blocks
import BlocksSnapshot
import BlocksUI
import Foundation
import XCTest

@MainActor
final class PersonalFramesTests: XCTestCase {
    private let frames = [CGSize(width: 390, height: 844), CGSize(width: 1440, height: 900)]

    private func say(_ id: String, _ role: Role, _ text: String, _ blocks: [Block] = []) -> Block {
        .message(.init(blocks: [.text(.init(id: "\(id)-t", text: text))] + blocks, id: id, name: role == .owner ? "Me" : "Pip", role: role, time: "14:1\(id.suffix(1))"))
    }

    private var screen: Block {
        let tools: [Block] = [
            .tool(.init(id: "t1", name: "Search", state: .done)),
            .tool(.init(id: "t2", name: "Read", state: .done)),
            .tool(.init(id: "t3", name: "Run", state: .failed)),
        ]
        let composer = Block.composer(
            .init(
                action: "say", acts: ["call": "call", "mic": "dictate", "stop": "stop", "voice": "voice"],
                add: Act(label: "More", menu: [Act(action: "photo", label: "Photo")]), id: "say", look: .pill,
                placeholder: "Message", working: .init(since: "2026-01-01T08:59:00Z")))
        return .screen(
            .init(
                blocks: [say("m1", .owner, "Check the harbour run"), say("m2", .agent, "Two stops moved.", tools), composer],
                id: "chat", title: "Pip"))
    }

    private func personal(_ voice: VoiceBar?) -> Conversation {
        var conversation = Conversation()
        conversation.personal = true
        conversation.voice = voice
        return conversation
    }

    private func shoot(_ name: String, _ size: CGSize, _ conversation: Conversation?) throws -> Data {
        var snapshot = Snapshot(screen, size: size)
        if let conversation { snapshot = snapshot.conversation(conversation) }
        let run = try snapshot.run([], name: name, check: true)
        XCTAssertEqual(run.faults, [], name)
        let png = try XCTUnwrap(run.pngs[name], name)
        let out = URL(fileURLWithPath: ProcessInfo.processInfo.environment["DROVER_SCRATCH_TARGET"] ?? NSTemporaryDirectory())
            .appendingPathComponent("personal-frames")
        try FileManager.default.createDirectory(at: out, withIntermediateDirectories: true)
        try png.write(to: out.appendingPathComponent("\(name)-\(Int(size.width)).png"))
        return png
    }

    func testPersonalTranscriptComposerAndRecordingBarDrawCleanAtPhoneAndDesktopWidths() throws {
        let held = VoiceBar(time: "0:04", levels: [0.2, 0.8, 0.5], locked: false, stopped: false)
        let locked = VoiceBar(time: "0:09", levels: [0.2, 0.8, 0.5], locked: true, stopped: false)
        for size in frames {
            let plain = try shoot("default", size, nil)
            let chat = try shoot("personal", size, personal(nil))
            let hold = try shoot("hold", size, personal(held))
            let lock = try shoot("locked", size, personal(locked))
            XCTAssertEqual(Set([plain, chat, hold, lock]).count, 4, "\(size)")
        }
    }
}
