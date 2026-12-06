import Blocks
import Foundation
import XCTest

final class TerminalRulesTests: XCTestCase {
    private let root = URL(fileURLWithPath: #filePath).deletingLastPathComponent().appendingPathComponent("../../..")

    private func read(_ name: String) throws -> JSONValue {
        try JSONDecoder().decode(JSONValue.self, from: Data(contentsOf: root.appendingPathComponent("fixtures/terminal/\(name)")))
    }

    private func screen(_ blocks: [JSONValue]) throws -> Block {
        try JSONValue.object(["type": .string("screen"), "id": .string("s"), "blocks": .array(blocks)]).decode(Block.self)
    }

    func testPaintRunsEveryCaseOrChangesNothing() throws {
        let dir = root.appendingPathComponent("fixtures/terminal")
        let names = try FileManager.default.contentsOfDirectory(atPath: dir.path).filter { $0.hasPrefix("paint-") }.sorted()
        XCTAssertGreaterThanOrEqual(names.count, 10)
        for name in names {
            let c = try read(name)
            let start = try screen([c["block"] ?? .null])
            var got = start
            do {
                try got.apply([try (c["op"] ?? .null).decode(Op.self)])
                XCTAssertEqual(got, try screen([c["want"] ?? .null]), name)
            } catch {
                XCTAssertEqual(c["want"], .null, "\(name): \(error)")
                XCTAssertEqual(got, start, name)
            }
        }
    }

    private func cases(_ name: String) throws -> [JSONValue] { try read(name).list("cases") }

    func testTheRulesGiveEveryCaseTheCratesAnswer() throws {
        for c in try cases("colour.json") {
            XCTAssertEqual(try (c["in"] ?? .null).decode(TermColour.self).shade, try (c["out"] ?? .null).decode(String.self))
        }
        for c in try cases("fit.json") {
            let n = try (c["in"] ?? .null).decode([Double].self)
            let want = try (c["out"] ?? .null).decode(TermSize.self)
            XCTAssertEqual(Terminal.fit(width: n[0], height: n[1], cellW: n[2], cellH: n[3]), want)
        }
        for c in try cases("typed.json") {
            let press = try (c["press"] ?? .null).decode(Press.self)
            let want = c["event"] == .null ? nil : try (c["event"] ?? .null).decode(TermEvent.self)
            XCTAssertEqual(TermEvent.typed(press), want, press.key)
        }
        for c in try cases("batch.json") {
            let events = try (c["in"] ?? .null).decode([TermEvent].self)
            XCTAssertEqual(TermEvent.batch(events), try (c["out"] ?? .null).decode([TermEvent].self))
        }
        let copied = try read("copied.json")
        let rows = try (copied["rows"] ?? .null).decode([TermRow].self)
        for c in copied.list("cases") {
            let (from, to) = (try (c["from"] ?? .null).decode(TermAt.self), try (c["to"] ?? .null).decode(TermAt.self))
            XCTAssertEqual(Terminal.copied(rows, from: from, to: to), try (c["out"] ?? .null).decode(String.self))
        }
    }

    func testTheOutboxSendsWhatEveryCaseSays() throws {
        for c in try cases("outbox.json") {
            var box = TermOutbox()
            var sent: [[TermEvent]] = []
            for s in c.list("steps") {
                let input: TermOutboxIn
                if let e = s["event"] {
                    input = .event(try e.decode(TermEvent.self))
                } else if let a = s["answer"] {
                    input = .answer(ok: a == .string("ok"))
                } else {
                    input = .frame
                }
                if let out = box.post(input) { sent.append(out) }
            }
            XCTAssertEqual(sent, try (c["sent"] ?? .null).decode([[TermEvent]].self))
        }
    }

    private struct Stream: Decodable {
        let start: Block
        let frames: [Frame]
        let end: Block
    }

    func testTheStreamAppliesToTheCratesEndScreenThroughAReplica() throws {
        let path = root.appendingPathComponent("fixtures/terminal/stream.json")
        let s = try JSONDecoder().decode(Stream.self, from: Data(contentsOf: path))
        var r = Replica()
        r.open("/terminal")
        XCTAssertEqual(r.frame(Frame(k: "/terminal", rev: 0, screen: s.start)), .replaced)
        XCTAssertEqual(Set(r.frames(s.frames)), [.patched])
        XCTAssertEqual(r.screen("/terminal"), s.end)
    }
}
