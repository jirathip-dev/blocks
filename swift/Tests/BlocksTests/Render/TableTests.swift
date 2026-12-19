import Blocks
@testable import BlocksUI
import Foundation
import AppKit
import SwiftUI
import XCTest

extension RenderTests {
    func testATableIsAGridWhenWideAndStackedRowsOnAPhone() throws {
        let table = BlocksView(try fixture("table"), source: .core).environment(\.look, Look(still: true))
        let wide = NSHostingView(rootView: table.frame(width: 1440)).fittingSize.height
        let phone = NSHostingView(rootView: table.frame(width: 390)).fittingSize.height
        XCTAssertGreaterThan(try pixels(BlocksView(try fixture("table"), source: .core)), 0)
        XCTAssertGreaterThan(wide, 6 * 20, "a head, five rows and the totals")
        XCTAssertGreaterThan(phone, wide * 1.4, "each row is a title line and a meta line")
    }

    func testASparkColumnDecodesItsNumbersAndDrawsALineWideAndUnderTheValueOnAPhone() throws {
        let block = try fixture("table-trend")
        guard case .table(let t) = block else { return XCTFail("table-trend is a table") }
        XCTAssertEqual(t.rows.first?.cells["trend"], .list([280, 310, 295, 350, 390, 412]))
        XCTAssertEqual(Column.spark([2, 4, 3]).map { [$0.x, $0.y] }, [[0, 0], [0.5, 1], [1, 0.5]])
        XCTAssertEqual(Column.spark([7, 7]).map(\.y), [0.5, 0.5])
        let view = BlocksView(block, source: .core).environment(\.look, Look(still: true))
        let wide = NSHostingView(rootView: view.frame(width: 1440)).fittingSize.height
        let phone = NSHostingView(rootView: view.frame(width: 390)).fittingSize.height
        XCTAssertGreaterThan(try pixels(BlocksView(block, source: .core)), 0)
        XCTAssertGreaterThan(phone, wide, "each row's spark sits on a line under its value")
    }

    func testACheckColumnDecodesItsTicksAndKeepsEachRowAsShortAsATextRow() throws {
        let block = try fixture("table-requirements")
        guard case .table(let t) = block else { return XCTFail("table-requirements is a table") }
        XCTAssertEqual(t.rows[1].cells["welder"], .bool(false))
        XCTAssertEqual(t.rows[1].cells["rigger"], .bool(true))
        XCTAssertEqual(t.columns[1].parse("true"), .bool(true))
        var plain = t
        plain.columns = t.columns.filter { $0.kind != .check }
        let tall = { (b: Blocks.Table) in
            NSHostingView(rootView: BlocksView(.table(b), source: .core).environment(\.look, Look(still: true)).frame(width: 1440)).fittingSize.height
        }
        XCTAssertGreaterThan(try pixels(BlocksView(block, source: .core)), 0)
        XCTAssertEqual(tall(t), tall(plain), "a tick box is no taller than a line of text")
    }

    func testAPickColumnDrawsItsOptionsLabelsTakesOnlyItsValuesAndACalcReadsTheValue() throws {
        let block = try fixture("table-lines")
        guard case .table(var t) = block else { return XCTFail("table-lines is a table") }
        let unit = t.columns[2]
        XCTAssertEqual(unit.kind, .pick)
        XCTAssertEqual(t.rows[1].cells["unit"], .string("pc"))
        XCTAssertEqual(unit.shown(t.rows[1].cells["unit"], thai: false) { _ in "" }, "piece")
        XCTAssertEqual(t.columns[4].shown(.string("USD"), thai: false) { _ in "" }, "US dollar")
        XCTAssertEqual(unit.parse(" m "), .string("m"))
        XCTAssertNil(unit.parse("metre"))
        XCTAssertNil(unit.parse("kg"))
        XCTAssertTrue(t.editable(unit))
        t.columns.append(Column(id: "code", kind: .text, label: "Code"))
        t.calc = ["code": .cat([.get("qty"), .lit(.string(" ")), .get("unit")])]
        XCTAssertEqual(t.worked(t.rows[1]).cells["code"], .string("4 pc"))
        t.rows[1].cells["unit"] = .string("m")
        XCTAssertEqual(t.worked(t.rows[1]).cells["code"], .string("4 m"))
        XCTAssertGreaterThan(try pixels(BlocksView(block, source: .core), width: 1440), 0)
        XCTAssertGreaterThan(try pixels(BlocksView(block, source: .core)), 0)
    }

    func testAnEditableGridDrawsGroupsHandlesAndFieldsWideAndASheetRowOnAPhone() throws {
        let grid = BlocksView(try fixture("table-grid"), source: .core).environment(\.look, Look(still: true))
        let wide = NSHostingView(rootView: grid.frame(width: 1440)).fittingSize.height
        let phone = NSHostingView(rootView: grid.frame(width: 390)).fittingSize.height
        XCTAssertGreaterThan(try pixels(BlocksView(try fixture("table-grid"), source: .core)), 0)
        XCTAssertGreaterThan(wide, 11 * 20, "a head, three groups, six items and the totals")
        XCTAssertGreaterThan(phone, wide, "each item is a title line and a meta line")
    }

    func testATableWithMoreAsksForItsNextPageOnceAndARefusalLeavesARetry() async throws {
        var sent: [BlockAction] = []
        let view = BlocksView(try fixture("table-ot"), source: .core, acted: { sent.append($0); return false })
        let host = NSHostingView(rootView: view.frame(width: 1440).environment(\.look, Look(still: true)))
        let window = NSWindow(contentRect: CGRect(x: 0, y: 0, width: 1440, height: 900), styleMask: [], backing: .buffered, defer: false)
        window.contentView = host
        host.layout()
        for _ in 0..<20 where sent.isEmpty { await Task.yield() }
        XCTAssertEqual(sent, [BlockAction(action: "ot-more", block: "ot", values: ["cursor": .string("c:2397")])])
        host.layout()
        for _ in 0..<20 { await Task.yield() }
        XCTAssertEqual(sent.count, 1, "a refusal does not send again by itself")
        let done = try fixture("table-ot")
        guard case .table(var t) = done else { return XCTFail("table-ot is a table") }
        t.more = nil
        let plain = NSHostingView(rootView: BlocksView(.table(t), source: .core).frame(width: 1440).environment(\.look, Look(still: true)))
        XCTAssertGreaterThan(host.fittingSize.height, plain.fittingSize.height + 40, "the retry row sits under the last row")
    }

    private func hosted(_ block: Block, width: CGFloat, acted: @escaping @MainActor (BlockAction) -> Void = { _ in }) -> (NSWindow, NSHostingView<AnyView>) {
        let view = BlocksView(block, source: .core, act: { acted($0) }, acted: { acted($0); return true }).frame(width: width).environment(\.look, Look(still: true))
        let host = NSHostingView(rootView: AnyView(view))
        let window = TableWindow(contentRect: CGRect(origin: .zero, size: host.fittingSize), styleMask: [], backing: .buffered, defer: false)
        window.contentView = host
        window.setFrameOrigin(CGPoint(x: -10_000, y: -10_000))
        window.orderFrontRegardless()
        window.makeKey()
        host.layout()
        return (window, host)
    }

    private func fields(_ view: NSView) -> [NSTextField] {
        view.subviews.flatMap { sub in (sub as? NSTextField).map { [$0] } ?? fields(sub) }
    }

    private func keys(_ host: NSView) -> [NSView] {
        host.subviews.filter { "\(type(of: $0))".contains("KeyViewProxy") && $0.frame.width == Scale.icon && $0.frame.height == Scale.icon }
    }

    private func toggles(_ t: Blocks.Table, width: CGFloat) -> [CGRect] {
        var plain = t
        plain.rows = t.rows.map { var r = $0; r.fold = nil; return r }
        let before = Set(keys(hosted(.table(plain), width: width).1).map { "\($0.frame)" })
        return keys(hosted(.table(t), width: width).1).map(\.frame).filter { !before.contains("\($0)") }.sorted { $0.minY < $1.minY }
    }

    private func press(_ window: NSWindow, _ host: NSView, _ rect: CGRect) async throws {
        let at = host.convert(CGPoint(x: rect.midX, y: rect.midY), to: nil)
        for type in [NSEvent.EventType.leftMouseDown, .leftMouseUp] {
            let event = try XCTUnwrap(
                NSEvent.mouseEvent(
                    with: type, location: at, modifierFlags: [], timestamp: ProcessInfo.processInfo.systemUptime, windowNumber: window.windowNumber, context: nil,
                    eventNumber: 0, clickCount: 1, pressure: 1))
            window.sendEvent(event)
            for _ in 0..<10 { await Task.yield() }
        }
    }

    func testAHighlightedColumnIsTintedAndAFigureOpensItsJobsInPlaceAndSendsFoldWideAndOnAPhone() async throws {
        guard case .table(let t) = try fixture("table-commission") else { return XCTFail("table-commission is a table") }
        var plain = t
        plain.columns = t.columns.map { var c = $0; c.highlight = nil; return c }
        var shut = t
        shut.rows = t.rows.map { var r = $0; r.detail = r.detail?.map { var d = $0; d.open = nil; return d }; return r }
        for width: CGFloat in [1440, 390] {
            XCTAssertNotEqual(try image(t, width: width), try image(plain, width: width), "the invoiced column is tinted at \(width)")
            let tall = { (b: Blocks.Table) in NSHostingView(rootView: BlocksView(.table(b), source: .core).frame(width: width).environment(\.look, Look(still: true))).fittingSize.height }
            XCTAssertGreaterThan(tall(t), tall(shut) + 3 * 20, "Somchai's invoiced jobs draw under his row at \(width)")
            let marks = hosted(.table(t), width: width).1.subviews.filter { "\(type(of: $0))".contains("KeyViewProxy") && $0.frame.height == Scale.icon }
                .map(\.frame).sorted { ($0.minY, $0.minX) < ($1.minY, $1.minX) }
            XCTAssertEqual(marks.count, 4, "Somchai's sold and invoiced, Nattaya's invoiced and Arthit's row at \(width)")
            for (at, want) in [
                (0, ["row": JSONValue.string("somchai"), "column": .string("sold"), "open": .bool(true)]),
                (1, ["row": .string("somchai"), "column": .string("invoiced"), "open": .bool(false)]),
                (3, ["row": .string("arthit"), "open": .bool(true)]),
            ] {
                var sent: [BlockAction] = []
                let (window, host) = hosted(.table(t), width: width) { sent.append($0) }
                defer { window.orderOut(nil) }
                guard marks.indices.contains(at) else { continue }
                try await press(window, host, marks[at])
                for _ in 0..<20 where sent.isEmpty { await Task.yield() }
                XCTAssertEqual(sent, [BlockAction(action: "fold", block: "commission", values: want)], "\(at) at \(width)")
            }
        }
    }

    private func image(_ b: Blocks.Table, width: CGFloat = 1440) throws -> Data {
        let host = NSHostingView(rootView: BlocksView(.table(b), source: .core).frame(width: width).environment(\.look, Look(still: true)))
        host.frame.size = host.fittingSize
        host.layout()
        let rep = try XCTUnwrap(host.bitmapImageRepForCachingDisplay(in: host.bounds))
        host.cacheDisplay(in: host.bounds, to: rep)
        return try XCTUnwrap(rep.tiffRepresentation)
    }

    func testAFoldedGroupHidesItsItemsAndItsToggleIsNamedAndSendsFoldWideAndOnAPhone() async throws {
        guard case .table(let t) = try fixture("table-grid") else { return XCTFail("table-grid is a table") }
        let pipe = try XCTUnwrap(t.rows.first { $0.id == "g-pipe" })
        let valve = try XCTUnwrap(t.rows.first { $0.id == "g-valve" })
        XCTAssertEqual(t.folding(pipe)?.name, "Collapse Pipework")
        XCTAssertEqual(t.folding(pipe)?.state, "expanded")
        XCTAssertEqual(t.folding(valve)?.name, "Expand Valves")
        XCTAssertEqual(t.folding(valve)?.state, "collapsed")
        XCTAssertNil(t.folding(try XCTUnwrap(t.rows.first { $0.id == "g-lab" })), "a group with no fold has no toggle")
        let names = fields(hosted(.table(t), width: 1440).1).compactMap(\.placeholderString)
        XCTAssertTrue(names.contains("Item, Steel pipe 2in, sch 40"), "an open group's items are drawn")
        XCTAssertFalse(names.contains { $0.contains("Gate valve 3in") || $0.contains("Ball valve 2in") }, "a folded group's items are not drawn")
        var open = t
        open.rows = t.rows.map { var r = $0; r.fold = r.fold.map { _ in SectionFold(open: true) }; return r }
        let tall = { (b: Blocks.Table) in NSHostingView(rootView: BlocksView(.table(b), source: .core).frame(width: 390).environment(\.look, Look(still: true))).fittingSize.height }
        XCTAssertGreaterThan(tall(open), tall(t) + 2 * 40, "on a phone the folded group's two items are not drawn")
        for width: CGFloat in [1440, 390] {
            let marks = toggles(t, width: width)
            XCTAssertEqual(marks.count, 2, "a toggle on Pipework and Valves at \(width)")
            for (at, want) in [(1, ["row": JSONValue.string("g-valve"), "open": .bool(true)]), (0, ["row": .string("g-pipe"), "open": .bool(false)])] {
                var sent: [BlockAction] = []
                let (window, host) = hosted(.table(t), width: width) { sent.append($0) }
                defer { window.orderOut(nil) }
                guard marks.indices.contains(at) else { continue }
                try await press(window, host, marks[at])
                for _ in 0..<20 where sent.isEmpty { await Task.yield() }
                XCTAssertEqual(sent, [BlockAction(action: "fold", block: "grid", values: want)], "\(width)")
            }
        }
    }

    func testAGroupRowDrawsItsOwnFigureOverTheSubtotalAndItsEditableCellSendsTheGroupsEdit() async throws {
        guard case .table(let t) = try fixture("table-grid") else { return XCTFail("table-grid is a table") }
        var subtotal = t
        subtotal.rows[0].cells["final"] = .number(24100)
        XCTAssertNotEqual(try image(t), try image(subtotal), "Pipework's own final is drawn, not the subtotal of its items")
        var sent: [BlockAction] = []
        let (window, host) = hosted(.table(t), width: 1440) { sent.append($0) }
        defer { window.orderOut(nil) }
        let field = try XCTUnwrap(fields(host).first { $0.placeholderString == "Margin, Pipework" }, "the group's margin is a field")
        XCTAssertEqual(field.stringValue, "20")
        XCTAssertTrue(window.makeFirstResponder(field))
        for _ in 0..<5 { await Task.yield() }
        let editor = try XCTUnwrap(field.currentEditor() as? NSTextView)
        editor.selectAll(nil)
        editor.insertText("25", replacementRange: editor.selectedRange())
        for _ in 0..<5 { await Task.yield() }
        editor.doCommand(by: #selector(NSResponder.insertNewline(_:)))
        for _ in 0..<20 where sent.isEmpty { await Task.yield() }
        XCTAssertEqual(
            sent, [BlockAction(action: "set-cell", block: "grid", values: ["cell": .object(["row": .string("g-pipe"), "column": .string("margin"), "value": .number(25)])])])
    }

    func testAToneRowIsTintedAnEstimatedCellIsWarnAndHideDropsTheCountAndColumnsMenu() throws {
        let block = try fixture("table-costs")
        guard case .table(let t) = block else { return XCTFail("table-costs is a table") }
        var plain = t
        plain.rows = t.rows.map { var r = $0; r.tone = nil; r.estimated = nil; return r }
        var toned = plain
        toned.rows[1].tone = .warn
        var guessed = plain
        guessed.rows[2].estimated = ["actual"]
        let amber = try near(Look(still: true).palette.amber)
        let warm = { (b: Blocks.Table) in try self.pixels(BlocksView(.table(b), source: .core), width: 1440, amber) }
        XCTAssertEqual(try warm(plain), 0, "no tone, no estimate: no warn colour")
        XCTAssertGreaterThan(try warm(toned), 20, "the warn row's start bar")
        XCTAssertGreaterThan(try warm(guessed), 0, "the estimated actual is drawn in warn")
        XCTAssertGreaterThan(try warm(t), try warm(toned))
        let hides = { (parts: [TablePart]?) in var b = t; b.hide = parts; return try self.image(b) }
        XCTAssertEqual(try hides([.count, .columns]), try image(t))
        XCTAssertNotEqual(try hides([.columns]), try image(t), "without hide count the rows count is drawn")
        XCTAssertNotEqual(try hides([.count]), try image(t), "without hide columns the columns menu is drawn")
        XCTAssertNotEqual(try hides(nil), try hides([.count]))
    }

    func testAPhoneGridTableKeepsItsGridAtPhoneWidthWithTonedCells() throws {
        let block = try fixture("table-matrix")
        guard case .table(let t) = block else { return XCTFail("table-matrix is a table") }
        XCTAssertEqual(t.phone, .grid)
        var cards = t
        cards.phone = .cards
        let tall = { (b: Blocks.Table, width: CGFloat) in
            NSHostingView(rootView: BlocksView(.table(b), source: .core).environment(\.look, Look(still: true)).frame(width: width)).fittingSize.height
        }
        XCTAssertEqual(tall(t, 390), tall(t, 1440), "phone: grid keeps the grid at phone width")
        XCTAssertGreaterThan(tall(cards, 390), tall(t, 390) * 1.2, "phone: cards stacks each row into lines")
        XCTAssertGreaterThan(try pixels(BlocksView(block, source: .core), width: 390), 0)
        let amber = try near(Look(still: true).palette.amber)
        XCTAssertGreaterThan(try pixels(BlocksView(block, source: .core), width: 390, amber), 0, "the warn cell label draws at phone width")
    }

    func testACellBadgeDrawsOnTextAndEditableMoneyWideAndOnAPhoneWithoutShrinkingInputs() async throws {
        let block = try fixture("table-badges")
        guard case .table(let t) = block else { return XCTFail("table-badges is a table") }
        XCTAssertEqual(t.rows[0].cells["rate"]?.badge?.text, "AUTO")
        XCTAssertEqual(t.rows[0].cells["rate"]?.badge?.tone, .info)
        XCTAssertEqual(t.rows[0].cells["rate"]?.badge?.hint, "Filled from position-rate catalogue")
        XCTAssertEqual(t.rows[1].cells["role"]?.badge?.text, "MANUAL")
        XCTAssertEqual(t.worked(t.rows[0]).cells["total"], .number(12000))
        var badgedCalc = t.rows[0]
        let calcBadge = CellBadge(hint: "Calculated", text: "AUTO", tone: .info)
        badgedCalc.cells["total"] = .dressedCell(DressedCell(badge: calcBadge, sub: "from the rate", value: .number(0)))
        XCTAssertEqual(t.worked(badgedCalc).cells["total"], .dressedCell(DressedCell(badge: calcBadge, sub: "from the rate", value: .number(12000))))
        XCTAssertEqual(t.columns[2].total(t.rows)?.value, "8,850.00")
        XCTAssertEqual(
            t.start(.cell(row: "w1", column: "rate")),
            .cell(CellEdit(row: "w1", column: "rate", value: .number(2400)))
        )
        var stripped = t
        stripped.rows = t.rows.map { r in
            var copy = r
            copy.cells = r.cells.mapValues { Cell.of($0.plain) }
            return copy
        }
        XCTAssertNotEqual(try image(t, width: 1440), try image(stripped, width: 1440), "badges paint at 1440")
        XCTAssertNotEqual(try image(t, width: 390), try image(stripped, width: 390), "badges paint on phone cards at 390")
        var sent: [BlockAction] = []
        let (window, host) = hosted(.table(t), width: 1440) { sent.append($0) }
        defer { window.orderOut(nil) }
        let rate = try XCTUnwrap(fields(host).first { $0.placeholderString == "Daily rate, Somchai P." })
        let rate2 = try XCTUnwrap(fields(host).first { $0.placeholderString == "Daily rate, Nattaya K." })
        let worker = try XCTUnwrap(fields(host).first { $0.placeholderString == "Worker, Nattaya K." })
        XCTAssertGreaterThanOrEqual(rate.frame.width, 44)
        XCTAssertGreaterThanOrEqual(worker.frame.width, 44)
        let y1 = rate.convert(rate.bounds, to: host).midY
        let y2 = rate2.convert(rate2.bounds, to: host).midY
        XCTAssertGreaterThanOrEqual(abs(y1 - y2), 44)
        XCTAssertTrue(window.makeFirstResponder(rate))
        for _ in 0..<5 { await Task.yield() }
        let editor = try XCTUnwrap(rate.currentEditor() as? NSTextView)
        editor.selectAll(nil)
        editor.insertText("2600", replacementRange: editor.selectedRange())
        for _ in 0..<5 { await Task.yield() }
        editor.doCommand(by: #selector(NSResponder.insertNewline(_:)))
        for _ in 0..<20 where sent.isEmpty { await Task.yield() }
        XCTAssertEqual(
            sent, [BlockAction(action: "set-cell", block: "badges", values: ["cell": .object(["row": .string("w1"), "column": .string("rate"), "value": .number(2600)])])])
        let sheetView = TableSheet(block: t, row: t.rows[0], rows: t.rows, thai: false, grid: .constant(GridState())).frame(width: 390, height: 420).environment(\.look, Look(still: true))
        let sheetHost = NSHostingView(rootView: sheetView)
        let sheetWin = TableWindow(contentRect: CGRect(x: 0, y: 0, width: 390, height: 420), styleMask: [], backing: .buffered, defer: false)
        sheetWin.contentView = sheetHost
        sheetWin.setFrameOrigin(CGPoint(x: -10_000, y: -10_000))
        sheetWin.orderFrontRegardless()
        sheetWin.makeKey()
        defer { sheetWin.orderOut(nil) }
        sheetHost.layoutSubtreeIfNeeded()
        for _ in 0..<10 { await Task.yield() }
        let sheetRate = try XCTUnwrap(fields(sheetHost).first { $0.placeholderString == "Daily rate, Somchai P." || $0.stringValue == "2400" })
        let sheetDays = try XCTUnwrap(fields(sheetHost).first { $0.placeholderString == "Days, Somchai P." || $0.stringValue == "5" })
        XCTAssertGreaterThanOrEqual(sheetRate.frame.width, 44)
        let rateFrame = sheetRate.accessibilityFrame()
        let daysFrame = sheetDays.accessibilityFrame()
        XCTAssertGreaterThanOrEqual(abs(rateFrame.midY - daysFrame.midY), 44)
        let rateInHost = sheetRate.convert(sheetRate.bounds, to: sheetHost)
        let rep = try XCTUnwrap(sheetHost.bitmapImageRepForCachingDisplay(in: sheetHost.bounds))
        sheetHost.cacheDisplay(in: sheetHost.bounds, to: rep)
        let info = try near(try XCTUnwrap(Look(still: true).palette.tone("info")))
        let sx = CGFloat(rep.pixelsWide) / sheetHost.bounds.width
        let sy = CGFloat(rep.pixelsHigh) / sheetHost.bounds.height
        let topY = sheetHost.isFlipped ? rateInHost.minY : sheetHost.bounds.height - rateInHost.maxY
        let botY = sheetHost.isFlipped ? rateInHost.maxY : sheetHost.bounds.height - rateInHost.minY
        var minBadgeX: CGFloat?
        for py in max(0, Int(floor(topY * sy)))..<min(rep.pixelsHigh, Int(ceil(botY * sy))) {
            for px in 0..<rep.pixelsWide {
                guard let c = rep.colorAt(x: px, y: py)?.usingColorSpace(.sRGB) else { continue }
                let (r, g, b, a) = (UInt8(c.redComponent * 255), UInt8(c.greenComponent * 255), UInt8(c.blueComponent * 255), UInt8(c.alphaComponent * 255))
                if info(r, g, b, a) {
                    let ptX = CGFloat(px) / sx
                    minBadgeX = minBadgeX.map { min($0, ptX) } ?? ptX
                }
            }
        }
        let badgeMinX = try XCTUnwrap(minBadgeX, "AUTO badge did not paint on TableSheet rate row")
        XCTAssertGreaterThanOrEqual(badgeMinX, rateInHost.maxX - 1)
    }

    func testAGroupHeadDrawsItsLabelAndMetaAndASubLinePaintsUnderItsValueWideAndOnAPhone() throws {
        guard case .table(let t) = try fixture("table-request") else { return XCTFail("table-request is a table") }
        XCTAssertEqual(t.rows[3].head, GroupHead(label: "2. Gas detector", meta: "L100306"))
        XCTAssertEqual(t.name(t.rows[3]), "2. Gas detector")
        XCTAssertEqual(t.rows[1].cells["line"]?.sub, "Site B, night shift")
        XCTAssertEqual(t.rows[1].cells["line"]?.plain, .string("Compressor hire"))
        XCTAssertNil(t.rows[2].cells["line"]?.sub)
        var bare = t
        bare.rows = t.rows.map { r in
            var copy = r
            copy.cells = r.cells.mapValues { Cell.of($0.plain) }
            copy.head = r.head.map { GroupHead(label: $0.label) }
            return copy
        }
        for width in [1440, 390] {
            XCTAssertNotEqual(try image(t, width: CGFloat(width)), try image(bare, width: CGFloat(width)), "sub lines and meta paint at \(width)")
            let tall = NSHostingView(rootView: BlocksView(.table(t), source: .core).environment(\.look, Look(still: true)).frame(width: CGFloat(width))).fittingSize.height
            let short = NSHostingView(rootView: BlocksView(.table(bare), source: .core).environment(\.look, Look(still: true)).frame(width: CGFloat(width))).fittingSize.height
            XCTAssertGreaterThan(tall, short, "a sub line sits under its value at \(width)")
        }
    }

    func testColumnFillDefaultsOnRespectsGroupsOptOutAndDrawsWideAndPhone() throws {
        let block = try fixture("table-rates")
        guard case .table(var t) = block else { return XCTFail("table-rates is a table") }
        let worker = try XCTUnwrap(t.columns.first { $0.id == "worker" })
        let rate = try XCTUnwrap(t.columns.first { $0.id == "rate" })
        let allowance = try XCTUnwrap(t.columns.first { $0.id == "allowance" })
        let fuel = try XCTUnwrap(t.columns.first { $0.id == "fuel" })
        XCTAssertFalse(t.fillable(worker))
        XCTAssertNil(t.fillScope(worker))
        XCTAssertTrue(t.fillable(rate))
        XCTAssertEqual(t.fillScope(rate), "group")
        XCTAssertEqual(t.fillScope(allowance), "group")
        XCTAssertEqual(t.fillScope(fuel), "all")
        XCTAssertEqual(t.fillTargets(in: t.rows, row: "w1", column: "worker"), [])
        XCTAssertEqual(t.fillTargets(in: t.rows, row: "w1", column: "rate"), ["w2", "w3"])
        XCTAssertEqual(t.fillTargets(in: t.rows, row: "w4", column: "rate"), ["w5"])
        XCTAssertEqual(t.fillTargets(in: t.rows, row: "w1", column: "allowance"), ["w2", "w3"])
        XCTAssertEqual(t.fillTargets(in: t.rows, row: "w1", column: "fuel"), ["w2", "w3", "w4", "w5"])
        XCTAssertEqual(t.fillTargets(in: t.rows, row: "g-con", column: "rate"), [])
        XCTAssertEqual(t.fillTargets(in: t.rows, row: "w6", column: "rate"), [])
        XCTAssertEqual(
            Blocks.Table.fillStatus(rate, .number(1000), count: 4),
            "1,000 → 4 rows · release to fill · Escape cancels")
        XCTAssertEqual(
            Blocks.Table.fillStatus(rate, .number(1000), count: 1),
            "1,000 → 1 row · release to fill · Escape cancels")
        var st = GridState()
        st.fill = GridFill(row: "w1", column: "rate", value: .number(1000), rows: ["w2", "w3"])
        XCTAssertEqual(st.rows(t).first { $0.id == "w2" }?.cells["rate"], .number(1000))
        XCTAssertEqual(st.rows(t).first { $0.id == "w4" }?.cells["rate"], .number(650))
        t.rows[4].fold = SectionFold(open: false)
        XCTAssertEqual(t.fillTargets(in: t.rows, row: "w1", column: "fuel"), ["w2", "w3"])
        let ungrouped = t.rows.filter { $0.group != true }
        XCTAssertEqual(t.fillTargets(in: ungrouped, row: "w1", column: "rate"), ["w2", "w3", "w4", "w5"])
        var drag = FillSession()
        let ys: [String: CGFloat] = ["w2": 180, "w3": 270]
        XCTAssertEqual(drag.drag(targets: ["w2", "w3"], locationY: 190, translationY: 100, rowYs: ys), ["w2"])
        XCTAssertEqual(drag.drag(targets: ["w2", "w3"], locationY: 280, translationY: 160, rowYs: ys), ["w2", "w3"])
        XCTAssertTrue(drag.cancel())
        XCTAssertEqual(drag.phase, .idle)
        XCTAssertNil(drag.drag(targets: ["w2", "w3"], locationY: 280, translationY: 160, rowYs: ys))
        XCTAssertEqual(drag.end(), [])
        XCTAssertEqual(drag.drag(targets: ["w2", "w3"], locationY: 280, translationY: 160, rowYs: ys), ["w2", "w3"])
        XCTAssertEqual(drag.end(), ["w2", "w3"])
        let w1 = try XCTUnwrap(t.rows.first { $0.id == "w1" })
        st.typed = CellEdit(row: "w1", column: "rate", value: .number(1200))
        XCTAssertEqual(st.value(for: w1, column: rate), .number(1200))
        st.typed = nil
        st.out[GridState.key("w1", "rate")] = .number(1300)
        XCTAssertEqual(st.value(for: w1, column: rate), .number(1300))
        let view = BlocksView(block, source: .core).environment(\.look, Look(still: true))
        let wide = NSHostingView(rootView: view.frame(width: 1440)).fittingSize.height
        let phone = NSHostingView(rootView: view.frame(width: 390)).fittingSize.height
        XCTAssertGreaterThan(try pixels(BlocksView(block, source: .core), width: 1440), 0)
        XCTAssertGreaterThan(try pixels(BlocksView(block, source: .core), width: 390), 0)
        XCTAssertGreaterThan(phone, wide)
    }

    func testAnActColumnDecodesClaimsPhoneValueDrawsWideAndPhoneAndIsolatesItsTap() async throws {
        let block = try fixture("table-deliveries")
        guard case .table(let t) = block else { return XCTFail("table-deliveries is a table") }
        let next = try XCTUnwrap(t.columns.first { $0.id == "next" })
        XCTAssertEqual(next.kind, .act)
        guard case .act(let firstAct) = t.rows[0].cells["next"] else { return XCTFail("PO-4102 next is an act") }
        XCTAssertEqual(firstAct.label, "Add invoice")
        XCTAssertEqual(firstAct.action, "add-invoice")
        XCTAssertEqual(firstAct.values?["po"], .string("PO-4102"))
        XCTAssertNil(t.rows[4].cells["next"])
        XCTAssertEqual(next.shown(t.rows[0].cells["next"], thai: false) { _ in "" }, "Add invoice")
        XCTAssertEqual(Blocks.Table.roles(t.columns).last, .value)
        let defaulted = [
            Column(id: "name", kind: .text, label: "Name"),
            Column(id: "amount", kind: .money, label: "Amount"),
            Column(id: "next", kind: .act, label: "Next"),
        ]
        XCTAssertEqual(Blocks.Table.roles(defaulted), [.title, .meta, .value])
        XCTAssertGreaterThan(try pixels(BlocksView(block, source: .core), width: 1440), 0)
        XCTAssertGreaterThan(try pixels(BlocksView(block, source: .core), width: 390), 0)
        var withoutNext = t
        withoutNext.columns = t.columns.filter { $0.kind != .act }
        XCTAssertNotEqual(try image(t, width: 1440), try image(withoutNext, width: 1440))
        XCTAssertNotEqual(try image(t, width: 390), try image(withoutNext, width: 390))

        for width: CGFloat in [1440, 390] {
            var sent: [BlockAction] = []
            var opened: [String] = []
            let view = BlocksView(
                block,
                source: .core,
                act: { sent.append($0) },
                open: { opened.append($0) },
                acted: { sent.append($0); return true }
            ).frame(width: width).environment(\.look, Look(still: true))
            let host = NSHostingView(rootView: AnyView(view))
            let window = TableWindow(contentRect: CGRect(origin: .zero, size: host.fittingSize), styleMask: [], backing: .buffered, defer: false)
            window.contentView = host
            window.setFrameOrigin(CGPoint(x: -10_000, y: -10_000))
            window.orderFrontRegardless()
            window.makeKey()
            defer { window.orderOut(nil) }
            host.layout()
            for _ in 0..<10 { await Task.yield() }
            let allRects = proxies(host).map(\.frame)
            let actRects = allRects
                .filter { $0.height >= 28 && $0.minX > 100 }
                .sorted { $0.minY < $1.minY }
            XCTAssertEqual(actRects.count, 4, "four act buttons at \(width), flipped=\(host.isFlipped): \(allRects)")
            guard actRects.count == 4 else { return }
            let firstRect = actRects[0]
            if width == 390 {
                XCTAssertGreaterThanOrEqual(firstRect.height, 44, "phone act button height")
            }
            try await press(window, host, firstRect)
            for _ in 0..<20 where sent.isEmpty { await Task.yield() }
            XCTAssertEqual(sent, [BlockAction(action: "add-invoice", block: "deliveries", values: ["po": .string("PO-4102")])], "act fired at \(width)")
            XCTAssertEqual(opened, [], "button press must not open row at \(width)")
            let rowRect = try XCTUnwrap(allRects.first { $0.minX < 80 && abs($0.midY - firstRect.midY) < 20 }, "PO-4102 row button at \(width): \(allRects)")
            try await press(window, host, rowRect)
            for _ in 0..<20 where opened.isEmpty { await Task.yield() }
            XCTAssertEqual(opened, ["/po/PO-4102"], "row tap opens row at \(width)")
            XCTAssertEqual(sent.count, 1, "row tap must not fire act button at \(width)")
        }
    }

    private func proxies(_ host: NSView) -> [NSView] {
        host.subviews.filter { "\(type(of: $0))".contains("KeyViewProxy") }
    }
}

private final class TableWindow: NSWindow {
    override var canBecomeKey: Bool { true }
}
