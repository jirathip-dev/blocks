import Blocks
import BlocksSnapshot
import BlocksUI
import Foundation
import XCTest

@MainActor
final class PinnedTests: XCTestCase {
    private let fixtures = URL(fileURLWithPath: #filePath).deletingLastPathComponent()
        .appendingPathComponent("../../../fixtures")

    private func drawn(_ name: String, _ extra: String) throws -> (png: Data, tree: Data, seen: Data) {
        let out = FileManager.default.temporaryDirectory.appendingPathComponent("pinned-\(name)-\(UUID().uuidString)")
        let screen = fixtures.appendingPathComponent("blocks/button.json").path
        let run = #"{"name": "button", "screen": "\#(screen)", "size": "390x844", "css": [], "scripts": [], "kinds": [], "steps": [], "probes": true}"#
        let json = #"{"out": "\#(out.path)", \#(extra) "runs": [\#(run)]}"#
        try Snapshot.plan(JSONDecoder().decode(Plan.self, from: Data(json.utf8)))
        let dir = out.appendingPathComponent("button")
        return (
            try Data(contentsOf: dir.appendingPathComponent("button.png")),
            try Data(contentsOf: dir.appendingPathComponent("button.tree.json")),
            try Data(contentsOf: out.appendingPathComponent("seen.json"))
        )
    }

    func testAPlansThemeIsWornAndItsBannerIsDrawnInNoTreeAndSeenByNoRule() throws {
        let theme = fixtures.appendingPathComponent("theme-repo/gen/acme.json").path
        let plain = try drawn("plain", "")
        let themed = try drawn("themed", #""theme": {"css": "", "json": "\#(theme)"},"#)
        let bannered = try drawn("bannered", #""banner": "no theme pinned: Blocks' default look","#)
        XCTAssertNotEqual(themed.png, plain.png)
        XCTAssertNotEqual(bannered.png, plain.png)
        XCTAssertEqual(themed.tree, plain.tree)
        XCTAssertEqual(bannered.tree, plain.tree)
        XCTAssertEqual(bannered.seen, plain.seen)
    }

    func testLookPinnedReadsTheResolvedThemeInEachMode() throws {
        let json = try Data(contentsOf: fixtures.appendingPathComponent("theme-repo/gen/acme.night.json"))
        let resolved = try XCTUnwrap(JSONSerialization.jsonObject(with: json) as? [String: Any])
        let schemes = try XCTUnwrap(resolved["schemes"] as? [String: [String: Any]])
        for dark in [false, true] {
            let look = try Look(pinned: json, dark: dark)
            let tokens = try XCTUnwrap(schemes[dark ? "dark" : "light"]?["tokens"] as? [String: String])
            XCTAssertEqual(look.palette.dark, dark)
            XCTAssertEqual(look.palette.lead, Palette(tokens: tokens, dark: dark)?.lead)
            XCTAssertEqual(look.family, "Inter")
            XCTAssertEqual(look.tiles?.radius, 6)
        }
        XCTAssertThrowsError(try Look(pinned: Data(#"{"schemes": {}, "style": {}}"#.utf8), dark: true))
        let clean = try Data(contentsOf: fixtures.appendingPathComponent("theme-repo/gen/clean.neutral.json"))
        let look = try Look(pinned: clean, dark: false)
        XCTAssertEqual(look.style.surface, .glass)
        XCTAssertEqual(look.style.current, .fill)
        XCTAssertEqual(look.style.frames, .fill)
        XCTAssertEqual(look.style.figures, .tabular)
        XCTAssertEqual(look.style.corners, .nested)
        XCTAssertEqual(look.style.sizes, .readable)
        XCTAssertEqual(look.style.buttons, .filled)
        XCTAssertEqual(look.style.page, .plain)
    }

    func testLookPinnedDecodesAndResolvesExtraTones() throws {
        let base = try Data(contentsOf: fixtures.appendingPathComponent("theme-repo/gen/acme.json"))
        var obj = try XCTUnwrap(JSONSerialization.jsonObject(with: base) as? [String: Any])
        var schemes = try XCTUnwrap(obj["schemes"] as? [String: [String: Any]])
        schemes["light"]?["tones"] = ["orange": "#c2410c"]
        schemes["dark"]?["tones"] = ["orange": "#fb923c"]
        obj["schemes"] = schemes
        let data = try JSONSerialization.data(withJSONObject: obj)
        let light = try Look(pinned: data, dark: false)
        let dark = try Look(pinned: data, dark: true)
        XCTAssertNotNil(light.palette.tones["orange"])
        XCTAssertNotNil(dark.palette.tones["orange"])
        XCTAssertNotEqual(light.palette.tones["orange"], dark.palette.tones["orange"])
    }
}

