import Blocks
@testable import BlocksUI
import Foundation
import AppKit
import SwiftUI
import XCTest

extension RenderTests {
    func testASplitScreenDrawsItsSidebarAsAPlainScreenDoesInTheRailAt1440AndTheTabBarAt390() throws {
        let split = try fixture("screen-rail")
        guard case .screen(var plain) = split else { return XCTFail("not a screen") }
        plain.blocks = plain.blocks?.map { b in
            guard case .section(var s) = b else { return b }
            s.side = nil
            return .section(s)
        }
        let blue = { (r: UInt8, g: UInt8, b: UInt8, a: UInt8) in a > 200 && r < 60 && (90...130).contains(g) && b > 210 }
        let drawn = { (b: Block, width: CGFloat, columns: ClosedRange<Double>) in
            try self.pixels(BlocksView(b, source: .core), width: width, columns: columns, blue)
        }
        let rail = 0...(64.0 / 1440)
        XCTAssertGreaterThanOrEqual(try drawn(split, 1440, rail), 24 * 24, "the image icon in the rail")
        XCTAssertEqual(try drawn(split, 1440, rail), try drawn(.screen(plain), 1440, rail), "the rail at 1440")
        XCTAssertEqual(try drawn(split, 390, 0...1), try drawn(.screen(plain), 390, 0...1), "the tab bar at 390")
    }

    func testASidebarDrawsAnImageIconAndAGlyphIconInTheRailAt1440AndInTheTabBarAt390() throws {
        let side = try fixture("sidebar")
        guard case .sidebar(let sample) = side else { return XCTFail("not a sidebar") }
        let image = try XCTUnwrap(sample.groups.first?.links.first?.image)
        let links = { (glyph: String) in
            try self.block(
                ##"{"type": "sidebar", "id": "side", "label": "agents", "groups": [{"links": [{"label": "Scout", "href": "#scout", "image": "\##(image)"}, {"label": "Mira", "href": "#mira", "icon": "\##(glyph)"}]}]}"##)
        }
        let blue = { (r: UInt8, g: UInt8, b: UInt8, a: UInt8) in a > 200 && r < 60 && (90...130).contains(g) && b > 210 }
        let grounds = [0xff, 0xf6, 0x1f, 0x16]
        let ink = { (r: UInt8, g: UInt8, b: UInt8, a: UInt8) in
            a > 200 && !blue(r, g, b, a) && !grounds.contains { n in [r, g, b].allSatisfy { abs(Int($0) - n) < 4 } }
        }
        let rail = { (b: Block) in BlocksView(b, source: .core) }
        let drawer = { (b: Block) in BlocksView(b, source: .core).opened(["sidebar:side"]) }
        let icon = 24 * 24
        let inRail = 0...(64.0 / 1440)

        let shown = try pixels(rail(links("⚑")), width: 1440, blue)
        XCTAssertGreaterThanOrEqual(shown, icon, "the image icon fills the rail's icon box")
        XCTAssertEqual(try pixels(rail(links("⚑")), width: 1440, columns: inRail, blue), shown, "inside the rail")
        XCTAssertGreaterThan(
            try pixels(rail(links("⚑")), width: 1440, columns: inRail, ink),
            try pixels(rail(links(" ")), width: 1440, columns: inRail, ink), "the glyph draws in the rail")

        XCTAssertGreaterThanOrEqual(try pixels(rail(links("⚑")), blue), icon, "the image icon in the tab bar at 390")
        XCTAssertGreaterThan(try pixels(rail(links("⚑")), ink), try pixels(rail(links(" ")), ink), "the glyph in the tab bar")
        XCTAssertEqual(try pixels(drawer(links("⚑")), blue), try pixels(rail(links("⚑")), blue), "two links leave nothing behind More")

        XCTAssertGreaterThanOrEqual(try pixels(rail(side), width: 1440, blue), icon, "the sample's image link in the rail")
        XCTAssertGreaterThanOrEqual(try pixels(rail(side), blue), icon, "the sample's image link in the tab bar")
    }

    func testANamedIconDrawsAsALineIconInTheRowsColourAndAnUnknownNameAsItsText() throws {
        let links = { (icon: String, current: Bool) in
            try self.block(
                ##"{"type": "sidebar", "id": "side", "label": "main", "groups": [{"links": [{"label": "Settings", "href": "#settings", "icon": "\##(icon)", "current": \##(current)}]}]}"##)
        }
        let near = { (ns: [Int]) in
            { (r: UInt8, g: UInt8, b: UInt8, a: UInt8) in a > 200 && ns.contains { n in [r, g, b].allSatisfy { abs(Int($0) - n) < 4 } } }
        }
        let (text, lead) = (near([0x1c, 0xec]), near([0x3d, 0xd6]))
        let inRail = 0...(64.0 / 1440)
        let rail = { (b: Block, match: @escaping (UInt8, UInt8, UInt8, UInt8) -> Bool) in
            try self.pixels(BlocksView(b, source: .core), width: 1440, columns: inRail, match)
        }
        let entry = { (icon: String) in Entry(NavLink(href: "#a", icon: icon, label: "A")).symbol }
        XCTAssertEqual(entry("gear"), "gearshape", "a built-in name draws its SF Symbol")
        for (name, symbol) in [("mic", "mic"), ("phone", "phone"), ("send", "arrow.up")] {
            XCTAssertEqual(entry(name), symbol, "\(name) draws its SF Symbol")
            XCTAssertNotNil(NSImage(systemSymbolName: symbol, accessibilityDescription: nil), "\(symbol) is an SF Symbol")
        }
        XCTAssertNil(entry("gears"), "an unknown name keeps its glyph")
        XCTAssertNil(entry("⚙"), "a glyph stays a glyph")
        XCTAssertNotEqual(try rail(links("gear", false), lead), try rail(links("gears", false), lead), "an unknown name draws as its text, not the icon")
        XCTAssertEqual(try rail(links("gear", false), text), 0, "a plain row's icon stays in the lead colour")
        XCTAssertGreaterThan(try rail(links("gear", true), text), 0, "the selected row's icon in the text colour")
        let tab = { (b: Block, match: @escaping (UInt8, UInt8, UInt8, UInt8) -> Bool) in try self.pixels(BlocksView(b, source: .core), match) }
        XCTAssertGreaterThan(try tab(links("gear", false), lead), 0, "the tab's line icon at 390")
        XCTAssertEqual(try tab(links("gear", false), text), 0, "a plain tab's icon stays in the lead colour")
        XCTAssertGreaterThan(try tab(links("gear", true), text), 0, "the current tab recolours its icon to the text colour")
    }

    func testAScreensPinnedSidebarDrawsLabelledAt1440UntilTheUsersOwnPinAndStaysTheBarAt390() throws {
        guard case .sidebar(let plain) = try fixture("sidebar") else { return XCTFail("not a sidebar") }
        var asks = plain
        asks.pinned = true
        let key = "sidebar:side"
        UserDefaults.standard.removeObject(forKey: key)
        defer { UserDefaults.standard.removeObject(forKey: key) }
        let grounds = [0xff, 0xf6, 0x1f, 0x16]
        let ink = { (r: UInt8, g: UInt8, b: UInt8, a: UInt8) in
            a > 200 && !grounds.contains { n in [r, g, b].allSatisfy { abs(Int($0) - n) < 4 } }
        }
        let labels = (64.0 / 1440)...(224.0 / 1440)
        let wide = { (s: Nav) in try self.pixels(BlocksView(.sidebar(s), source: .core), width: 1440, columns: labels, ink) }
        let phone = { (s: Nav) in try self.pixels(BlocksView(.sidebar(s), source: .core), ink) }

        let rail = try wide(plain)
        let pinned = try wide(asks)
        XCTAssertGreaterThan(pinned, rail + 500, "the screen's pin draws the labels beside the icons")
        XCTAssertEqual(try phone(asks), try phone(plain), "the phone keeps its bar")
        UserDefaults.standard.set("0", forKey: key)
        XCTAssertEqual(try wide(asks), rail, "a stored unpin beats the screen")
        UserDefaults.standard.set("1", forKey: key)
        XCTAssertEqual(try wide(plain), pinned, "a stored pin beats its absence")
    }

    func testThePhoneBarHoldsEveryLinkUpToFiveElseFourAndMoreWhichUnfoldsOnlyTheRest() throws {
        let side = { (n: Int) in
            let links = (0..<(n - 1)).map { ##"{"label": "P\##($0)", "href": "#p\##($0)", "icon": "•"}"## }
            return try self.block(
                ##"{"type": "sidebar", "id": "side", "label": "main", "groups": [{"links": [\##(links.joined(separator: ","))]}], "footer": [{"label": "Help", "href": "#help", "icon": "?"}]}"##)
        }
        for (n, tabs, rest) in [(4, ["P0", "P1", "P2", "Help"], [String]()), (5, ["P0", "P1", "P2", "P3", "Help"], []), (6, ["P0", "P1", "P2", "P3"], ["P4", "Help"]), (9, ["P0", "P1", "P2", "P3"], ["P4", "P5", "P6", "P7", "Help"])] {
            guard case .sidebar(let s) = try side(n) else { return XCTFail("not a sidebar") }
            let cut = SidebarBlock.cut(s)
            XCTAssertEqual(cut.tabs.map(\.label), tabs, "\(n) links")
            XCTAssertEqual(cut.rest.map(\.label), rest, "\(n) links")
        }
        let ink = { (r: UInt8, g: UInt8, b: UInt8, a: UInt8) in a > 200 && [r, g, b].allSatisfy { $0 < 128 } }
        let shut = try pixels(BlocksView(try side(9), source: .core), ink)
        let open = try pixels(BlocksView(try side(9), source: .core).opened(["sidebar:side"]), ink)
        XCTAssertGreaterThan(open, shut, "More unfolds the links behind it")
        XCTAssertEqual(try pixels(BlocksView(try side(5), source: .core).opened(["sidebar:side"]), ink), try pixels(BlocksView(try side(5), source: .core), ink), "five links leave nothing behind More")
    }

    func testAWideOnlyGroupStaysOutOfThePhoneBarAndMore() throws {
        let links = { (ls: [String]) in ls.map { ##"{"label": "\##($0)", "href": "#\##($0)", "icon": "•"}"## }.joined(separator: ",") }
        guard case .sidebar(let s) = try block(
            ##"{"type": "sidebar", "id": "side", "label": "main", "groups": [{"links": [\##(links(["Inbox", "Queue", "Board", "Fleets"]))]}, {"title": "Recent threads", "wide": true, "links": [\##(links(["T1", "T2", "T3", "T4", "T5", "T6"]))]}], "footer": [\##(links(["Code", "Load", "Settings"]))]}"##)
        else { return XCTFail("not a sidebar") }
        let cut = SidebarBlock.cut(s)
        XCTAssertEqual(cut.tabs.map(\.label), ["Inbox", "Queue", "Board", "Fleets"])
        XCTAssertEqual(cut.rest.map(\.label), ["Code", "Load", "Settings"])
    }

    func testAFooterItemWithAMenuDrawsInTheRailThePhoneBarAndOverflowAndBehaveSeesItsActs() throws {
        let make = { (n: Int) -> Block in
            let links = (0..<n).map { ##"{"label": "P\##($0)", "href": "#p\##($0)", "icon": "•"}"## }
            return try self.block(
                ##"{"type": "sidebar", "id": "side", "label": "main", "groups": [{"links": [\##(links.joined(separator: ","))]}], "footer": [{"label": "Account", "icon": "user", "menu": [{"label": "Settings", "tap": {"url": "#settings"}}, {"label": "OneDrive · connected", "action": "onedrive", "enabled": {"get": "ok"}}, {"label": "Sign out", "action": "signout", "tone": "bad"}]}]}"##)
        }
        guard case .sidebar(let few) = try make(3), case .sidebar(let full) = try make(6) else { return XCTFail("not a sidebar") }
        let fewCut = SidebarBlock.cut(few)
        XCTAssertEqual(fewCut.tabs.map(\.label), ["P0", "P1", "P2", "Account"])
        XCTAssertEqual(fewCut.tabs.last?.menu.map(\.label), ["Settings", "OneDrive · connected", "Sign out"])
        XCTAssertTrue(fewCut.rest.isEmpty)
        let fullCut = SidebarBlock.cut(full)
        XCTAssertEqual(fullCut.tabs.map(\.label), ["P0", "P1", "P2", "P3"])
        XCTAssertEqual(fullCut.rest.map(\.label), ["P4", "P5", "Account"])
        XCTAssertEqual(fullCut.rest.last?.menu.map(\.label), ["Settings", "OneDrive · connected", "Sign out"])

        let grounds = [0xff, 0xf6, 0x1f, 0x16]
        let ink = { (r: UInt8, g: UInt8, b: UInt8, a: UInt8) in
            a > 200 && !grounds.contains { n in [r, g, b].allSatisfy { abs(Int($0) - n) < 4 } }
        }
        let inRail = 0...(64.0 / 1440)
        XCTAssertGreaterThan(try pixels(BlocksView(.sidebar(full), source: .core), width: 1440, columns: inRail, ink), 0, "footer menu draws in the rail")
        let shut = try pixels(BlocksView(.sidebar(full), source: .core), ink)
        let open = try pixels(BlocksView(.sidebar(full), source: .core).opened(["sidebar:side"]), ink)
        XCTAssertGreaterThan(shut, 0, "tab bar draws at 390")
        XCTAssertGreaterThan(open, shut, "More unfolds the footer menu behind it")
        XCTAssertGreaterThan(try pixels(BlocksView(.sidebar(few), source: .core), ink), 0, "footer menu tab draws in the bar when <= 5")

        let raw = try JSONEncoder().encode(Block.screen(Screen(blocks: [.sidebar(full)], id: "s", title: "Home")))
        let json = try JSONDecoder().decode(JSONValue.self, from: raw)
        let off = Behaviour(json, state: ["ok": .bool(false)])
        let on = Behaviour(json, state: ["ok": .bool(true)])
        XCTAssertTrue(off.acts.contains("onedrive"), "disabled footer menu act is listed in acts")
        XCTAssertFalse(on.acts.contains("onedrive"), "enabled footer menu act is not disabled")

        final class Seen { var menus: [DrawnMenu] = [] }
        let menusOf = { (view: AnyView, width: CGFloat) -> [DrawnMenu] in
            let seen = Seen()
            let root = view.frame(width: width, height: 600, alignment: .topLeading).reportsBlocks()
                .overlayPreferenceValue(DrawnMenus.self) { menus in
                    seen.menus = menus
                    return Color.clear
                }
            _ = ImageRenderer(content: root).cgImage
            return seen.menus
        }
        let screenOf = { (s: Nav) in
            Block.screen(Screen(blocks: [.sidebar(s)], id: "s", state: ["ok": .bool(false)], title: "Home"))
        }
        for (label, found) in [
            ("rail", menusOf(AnyView(BlocksView(screenOf(full), source: .core)), 1440)),
            ("bar", menusOf(AnyView(BlocksView(screenOf(few), source: .core)), 390)),
            ("overflow", menusOf(AnyView(BlocksView(screenOf(full), source: .core).opened(["sidebar:side"])), 390)),
        ] {
            XCTAssertEqual(found.count, 1, label)
            let menu = try XCTUnwrap(found.first, label)
            XCTAssertEqual(menu.said, "Account", label)
            XCTAssertEqual(menu.entries.map(\.label), ["Settings", "OneDrive · connected", "Sign out"], label)
            XCTAssertEqual(menu.entries.map(\.off), [false, true, false], label)
            XCTAssertEqual(menu.entries.map { $0.sent?.action }, [nil, "onedrive", "signout"], label)
            XCTAssertEqual(menu.entries.compactMap { $0.sent?.block }, ["side", "side"], label)
        }
    }
}
