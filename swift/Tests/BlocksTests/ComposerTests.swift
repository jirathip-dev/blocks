import AppKit
import Blocks
@testable import BlocksUI
import Foundation
import SwiftUI
import XCTest

final class ComposerTests: XCTestCase {
    @MainActor func testAFailedSendRepeatsItsNonceAndTheNextSendGetsAFreshOne() throws {
        var outbox = Outbox()
        let first = outbox.values("hi", picks: ["model": .string("m1")], q: nil)
        guard case .string(let a) = first["nonce"] else { return XCTFail("a send without a nonce: \(first)") }
        XCTAssertNotNil(UUID(uuidString: a))
        XCTAssertEqual(first.filter { $0.key != "nonce" }, ["model": .string("m1"), "text": .string("hi"), "files": .array([])])
        outbox.settle(false)
        XCTAssertEqual(outbox.values("hi", picks: ["model": .string("m1")], q: nil)["nonce"], .string(a))
        outbox.settle(true)
        let next = outbox.values("hi", picks: ["model": .string("m1")], q: nil)
        guard case .string(let b) = next["nonce"] else { return XCTFail("a send without a nonce") }
        XCTAssertNotEqual(a, b)
        outbox.settle(false)
        outbox.edited()
        XCTAssertNotEqual(outbox.values("hi!", picks: [:], q: nil)["nonce"], .string(b))
    }

    @MainActor func testAQueueCarriesANonceWithItsQ() throws {
        var outbox = Outbox()
        let queued = outbox.values("later", picks: [:], q: 2)
        XCTAssertEqual(queued["q"], .number(2))
        guard case .string(let c) = queued["nonce"] else { return XCTFail("a queue without a nonce") }
        XCTAssertNotNil(UUID(uuidString: c))
    }

    func testADictationSendsTheFieldsTextThenTheWordsHeardAndOnlySendsOnceAWordIsHeard() {
        let on = Dictating(heard: " and the tests pass ", level: 4, send: "dictate-send", stop: "dictate-stop")
        let d = Dictation(on, typed: "Ship it ")
        XCTAssertEqual([d.text, d.heard], ["Ship it and the tests pass", "and the tests pass"])
        XCTAssertEqual(d.level, 1)
        XCTAssertTrue(d.sends)
        let quiet = Dictation(Dictating(heard: "  ", send: "s", stop: "x"), typed: "draft")
        XCTAssertEqual([quiet.text, quiet.level.description], ["draft", "0.0"])
        XCTAssertFalse(quiet.sends)
    }

    func testThePillsLastButtonIsCallWhileTheFieldIsEmptyAndSendOnceTextOrFilesArePresent() {
        let b = Composer(action: "say", acts: ["call": "ring", "mic": "dictate"], look: .pill)
        let empty = PillGo(b, draft: "  \n")
        XCTAssertEqual([empty.said, empty.action], ["Call", "ring"])
        let typed = PillGo(b, draft: "hi")
        XCTAssertEqual([typed.said, typed.action], ["Send", "say"])
        let attached = PillGo(b, draft: "  ", files: 1)
        XCTAssertEqual([attached.said, attached.action], ["Send", "say"])
        let none = PillGo(Composer(action: "say", look: .pill), draft: "")
        XCTAssertEqual([none.said, none.action], ["Send", "say"])
    }

    func testStillThePillSwapsCallAndSendAtFullSizeAndOnlyFadesTheMenu() {
        let moving = PillMotion(still: false), still = PillMotion(still: true)
        XCTAssertEqual([moving.shrunk, moving.seed], [0.6, 0.4])
        XCTAssertEqual([still.shrunk, still.seed], [1, 1])
    }

    func testACaretTakesItsThreadsSeriesColourInEachPaletteAndNoneKeepsTheTheme() {
        let teal = Composer(action: "say", caret: .seriesHue(.teal)).caret
        let rose = Composer(action: "say", caret: .int(19)).caret
        XCTAssertNil(Composer(action: "say").caret)
        for p in [Palette.defaultLight, Palette.defaultDark] {
            XCTAssertEqual(teal.flatMap(p.series), p.series(1))
            XCTAssertEqual(rose.flatMap(p.series), p.series(7))
            XCTAssertNotEqual(teal.flatMap(p.series), rose.flatMap(p.series))
        }
        XCTAssertNotEqual(teal.flatMap(Palette.defaultLight.series), teal.flatMap(Palette.defaultDark.series))
    }

    @MainActor func testPickedFilesUploadThroughOnFileAndSendAsValuesFiles() async throws {
        let dir = FileManager.default.temporaryDirectory.appendingPathComponent("composer-test-\(UUID().uuidString)", isDirectory: true)
        try FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
        defer { try? FileManager.default.removeItem(at: dir) }
        let png = dir.appendingPathComponent("shot.png")
        let pdf = dir.appendingPathComponent("note.pdf")
        try Data([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a]).write(to: png)
        try Data("%PDF-1.4".utf8).write(to: pdf)

        let files = ComposerFiles()
        var outbox = Outbox()
        let composer = Composer(action: "say", id: "say")
        var handed: [BlocksUI.Picked] = []
        var gates: [CheckedContinuation<FileRef, Error>] = []

        files.add([png, pdf], screen: "chat-1", block: "say") { _, about in
            handed.append(about)
            about.progress(0.5)
            return try await withCheckedThrowingContinuation { gates.append($0) }
        }

        while gates.count < 2 { await Task.yield() }
        XCTAssertTrue(files.uploading)
        XCTAssertEqual(files.rows.map(\.state), [.uploading(0.5), .uploading(0.5)])
        XCTAssertNil(outbox.send(block: composer, draft: "hi", picks: [:], files: files, editing: nil))

        XCTAssertEqual(handed.map(\.screen), ["chat-1", "chat-1"])
        XCTAssertEqual(handed.map(\.block), ["say", "say"])
        XCTAssertEqual(handed.map(\.field), ["files", "files"])
        XCTAssertEqual(handed.map(\.name), ["shot.png", "note.pdf"])
        XCTAssertEqual(handed.map(\.mime), ["image/png", "application/pdf"])
        XCTAssertEqual(handed.map(\.size), [6, 8])

        gates[0].resume(returning: FileRef("f-1", src: "https://x.test/f-1.png"))
        gates[1].resume(returning: FileRef("f-2", name: "notes.pdf", src: nil))
        while files.uploading { await Task.yield() }

        let sent = try XCTUnwrap(outbox.send(block: composer, draft: "", picks: [:], files: files, editing: nil))
        XCTAssertEqual(sent.action, "say")
        XCTAssertEqual(sent.values["text"], .string(""))
        XCTAssertEqual(
            sent.values["files"],
            .array([
                .object(["id": .string("f-1"), "name": .string("shot.png"), "src": .string("https://x.test/f-1.png")]),
                .object(["id": .string("f-2"), "name": .string("notes.pdf"), "src": .null]),
            ]))
        let encoded = String(decoding: try JSONEncoder().encode(sent.values), as: UTF8.self)
        XCTAssertFalse(encoded.contains("data:"), encoded)
        files.clear()
        XCTAssertTrue(files.rows.isEmpty)
    }

    @MainActor func testFailedUploadCanRetryAndRemovingAnUploadingStagedFileCancelsAndCleansUp() async throws {
        struct Boom: Error {}
        let dir = FileManager.default.temporaryDirectory.appendingPathComponent("composer-retry-\(UUID().uuidString)", isDirectory: true)
        try FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
        defer { try? FileManager.default.removeItem(at: dir) }
        let file = dir.appendingPathComponent("doc.txt")
        try Data("hello".utf8).write(to: file)

        let files = ComposerFiles()
        var outbox = Outbox()
        let composer = Composer(action: "say", id: "say")

        files.add([file], screen: nil, block: "say") { _, _ in throw Boom() }
        while files.uploading { await Task.yield() }
        XCTAssertEqual(files.rows.map(\.state), [.failed])
        XCTAssertNil(outbox.send(block: composer, draft: "", picks: [:], files: files, editing: nil))

        files.retry(try XCTUnwrap(files.rows.first), screen: nil, block: "say") { _, _ in FileRef("f-9") }
        while files.uploading { await Task.yield() }
        XCTAssertEqual(files.done, [.object(["id": .string("f-9"), "name": .string("doc.txt"), "src": .null])])

        let stagedDir = FileManager.default.temporaryDirectory.appendingPathComponent("composer-staged-\(UUID().uuidString)", isDirectory: true)
        try FileManager.default.createDirectory(at: stagedDir, withIntermediateDirectories: true)
        let stagedPhoto = stagedDir.appendingPathComponent("photo.jpg")
        try Data([0xff, 0xd8, 0xff]).write(to: stagedPhoto)

        let (wait, release) = AsyncStream<Void>.makeStream()
        var started = false
        var cancelled = false
        files.add([stagedPhoto], screen: nil, block: "say", onFile: { _, _ in
            started = true
            await withTaskCancellationHandler {
                for await _ in wait {}
            } onCancel: {
                release.finish()
            }
            cancelled = Task.isCancelled
            throw CancellationError()
        }, staged: true)

        while !started { await Task.yield() }
        let row = try XCTUnwrap(files.rows.last)
        files.remove(row)
        while !cancelled { await Task.yield() }
        XCTAssertTrue(cancelled)
        XCTAssertFalse(FileManager.default.fileExists(atPath: stagedDir.path))
    }

    @MainActor func testComposerCapsAttachmentsAtTenAndIgnoresAddWithoutOnFile() async throws {
        let dir = FileManager.default.temporaryDirectory.appendingPathComponent("composer-cap-\(UUID().uuidString)", isDirectory: true)
        try FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
        defer { try? FileManager.default.removeItem(at: dir) }
        let urls = try (0..<12).map { i -> URL in
            let url = dir.appendingPathComponent("f-\(i).txt")
            try Data("x".utf8).write(to: url)
            return url
        }

        let files = ComposerFiles()
        files.add(urls, screen: nil, block: "say", onFile: nil)
        XCTAssertTrue(files.rows.isEmpty)

        var count = 0
        files.add(urls, screen: nil, block: "say") { _, about in
            count += 1
            return FileRef("id-\(count)", name: about.name)
        }
        while files.uploading { await Task.yield() }
        XCTAssertEqual(files.rows.count, 10)
        XCTAssertEqual(count, 10)
    }

    @MainActor func testPlusExposesPhotoAndFilePickersOnBoxAndBarePillAndDisablesWithoutOnFile() {
        final class Seen { var menus: [DrawnMenu] = [] }
        let menusOf = { (block: Block, withFile: Bool) -> [DrawnMenu] in
            let seen = Seen()
            let base = BlocksView(block, source: .core).environment(\.look, Look(still: true))
            let view = withFile ? AnyView(base.onFile { _, about in FileRef(about.name) }) : AnyView(base)
            let host = NSHostingView(
                rootView: view.reportsBlocks()
                    .overlayPreferenceValue(DrawnMenus.self) { menus in
                        seen.menus = menus
                        return Color.clear
                    }
                    .frame(width: 390))
            host.frame = CGRect(x: 0, y: 0, width: 390, height: max(120, host.fittingSize.height))
            host.layoutSubtreeIfNeeded()
            return seen.menus
        }

        let box = Block.composer(Composer(action: "say", id: "say", placeholder: "message"))
        let boxOn = menusOf(box, true).first { $0.key == "say attach" }
        XCTAssertEqual(boxOn?.said, "Attach")
        XCTAssertEqual(boxOn?.entries.map(\.label), ["Photo", "File"])
        XCTAssertEqual(boxOn?.entries.map(\.off), [false, false])

        let boxOff = menusOf(box, false).first { $0.key == "say attach" }
        XCTAssertEqual(boxOff?.entries.map(\.label), ["Photo", "File"])
        XCTAssertEqual(boxOff?.entries.map(\.off), [true, true])

        let pillBare = Block.composer(Composer(action: "say", id: "pill", look: .pill, placeholder: "Message"))
        let pillOn = menusOf(pillBare, true).first { $0.key == "pill attach" }
        XCTAssertEqual(pillOn?.said, "Attach")
        XCTAssertEqual(pillOn?.entries.map(\.label), ["Photo", "File"])
        XCTAssertEqual(pillOn?.entries.map(\.off), [false, false])

        let pillOff = menusOf(pillBare, false).first { $0.key == "pill attach" }
        XCTAssertEqual(pillOff?.entries.map(\.off), [true, true])

        let pillMenu = Block.composer(
            Composer(action: "say", add: Act(label: "More", menu: [Act(action: "poll", label: "Poll")]), id: "pm", look: .pill))
        XCTAssertNil(menusOf(pillMenu, true).first { $0.key == "pm attach" })
    }

    @MainActor func testPickedImageDecodesThumbnailAndRemovedFileIsNotSent() async throws {
        let dir = FileManager.default.temporaryDirectory.appendingPathComponent("composer-thumb-\(UUID().uuidString)", isDirectory: true)
        try FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
        defer { try? FileManager.default.removeItem(at: dir) }

        let png = dir.appendingPathComponent("shot.png")
        let pdf = dir.appendingPathComponent("notes.pdf")
        let pngData = try XCTUnwrap(Data(base64Encoded: "iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAD0lEQVR4nGNg+M8AQhAKABvyA/1tVLjHAAAAAElFTkSuQmCC"))
        try pngData.write(to: png)
        try Data("%PDF-1.4".utf8).write(to: pdf)

        let files = ComposerFiles()
        var outbox = Outbox()
        let composer = Composer(action: "say", id: "say")
        var gates: [CheckedContinuation<FileRef, Error>] = []

        files.add([png, pdf], screen: "s", block: "say") { _, _ in
            try await withCheckedThrowingContinuation { gates.append($0) }
        }
        while gates.count < 2 { await Task.yield() }

        let imageRow = try XCTUnwrap(files.rows.first { $0.name == "shot.png" })
        let pdfRow = try XCTUnwrap(files.rows.first { $0.name == "notes.pdf" })
        XCTAssertNotNil(files.thumbs[imageRow.key])
        XCTAssertNil(files.thumbs[pdfRow.key])

        gates[0].resume(returning: FileRef("f-1", name: "shot.png", src: nil))
        gates[1].resume(returning: FileRef("f-2", name: "notes.pdf", src: nil))
        while files.uploading { await Task.yield() }

        XCTAssertNotNil(files.thumbs[imageRow.key])
        files.remove(imageRow)
        XCTAssertNil(files.thumbs[imageRow.key])
        XCTAssertEqual(files.rows.map(\.name), ["notes.pdf"])

        let sent = try XCTUnwrap(outbox.send(block: composer, draft: "", picks: [:], files: files, editing: nil))
        XCTAssertEqual(sent.values["files"], .array([.object(["id": .string("f-2"), "name": .string("notes.pdf"), "src": .null])]))

        files.remove(pdfRow)
        XCTAssertTrue(files.rows.isEmpty)
        XCTAssertNil(outbox.send(block: composer, draft: "", picks: [:], files: files, editing: nil))
    }
}

extension ComposerTests {
    func testCommandSearchIncludesNestedSkillsAndIgnoresEmptyParents() {
        let skill = Act(action: "use", label: "Memory", values: ["name": .string("memory")])
        let acts = [Act(label: "More", menu: [skill]), Act(label: "Missing"), Act(action: "stop", label: "Stop")]
        XCTAssertEqual(Conversation.matches(acts, draft: "/me"), [skill])
        XCTAssertEqual(Conversation.matches(acts, draft: "/ME"), [skill])
        XCTAssertTrue(Conversation.matches(acts, draft: "/unknown").isEmpty)
    }
}
