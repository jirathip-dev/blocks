import AppKit
import Blocks
@testable import BlocksUI
import Foundation
import SwiftUI
import XCTest

final class TimeFieldTests: XCTestCase {
    func testMinutesAndFormatRoundTrip24HourClockAndRejectMalformed() {
        XCTAssertEqual(TimeField.minutes("00:00"), 0)
        XCTAssertEqual(TimeField.minutes("08:00"), 480)
        XCTAssertEqual(TimeField.minutes("19:30"), 1170)
        XCTAssertEqual(TimeField.minutes("23:59"), 1439)
        XCTAssertEqual(TimeField.format(0), "00:00")
        XCTAssertEqual(TimeField.format(480), "08:00")
        XCTAssertEqual(TimeField.format(1439), "23:59")
        for bad in ["", "8:00", "08:0", "24:00", "25:00", "08:60", "08:00:00", "+8:00", "-1:00", "noon"] {
            XCTAssertNil(TimeField.minutes(bad), bad)
        }
    }

    func testSnapRespectsMinMaxAndStepMinutes() throws {
        let json = #"{"type":"time","name":"start","label":"Start","min":"08:00","max":"19:00","step":15}"#
        let field = try JSONDecoder().decode(TimeField.self, from: Data(json.utf8))
        XCTAssertEqual(TimeField.format(field.snap(7 * 60)), "08:00")
        XCTAssertEqual(TimeField.format(field.snap(8 * 60 + 7)), "08:00")
        XCTAssertEqual(TimeField.format(field.snap(8 * 60 + 8)), "08:15")
        XCTAssertEqual(TimeField.format(field.snap(19 * 60 + 30)), "19:00")
        let clock = try XCTUnwrap(TimeField.clock("12:30"))
        XCTAssertEqual(TimeField.format(TimeField.of(clock)), "12:30")
    }

    func testSnapRoundsDownWhenRoundedExceedsMax() throws {
        let json = #"{"type":"time","name":"end","min":"08:00","max":"08:25","step":15}"#
        let field = try JSONDecoder().decode(TimeField.self, from: Data(json.utf8))
        XCTAssertEqual(TimeField.format(field.snap(8 * 60 + 23)), "08:15")
    }

    func testFieldDecodesAsTimeAndTracksDefaultChanges() throws {
        let json = #"{"type":"time","name":"start","label":"Start time","value":"09:00","default":"08:00","min":"06:00","max":"22:00","step":15}"#
        let field = try JSONDecoder().decode(Field.self, from: Data(json.utf8))
        guard case .time(let tf) = field else { return XCTFail("expected .time") }
        XCTAssertEqual(tf.value, "09:00")
        XCTAssertEqual(tf.min, "06:00")
        XCTAssertEqual(tf.max, "22:00")
        XCTAssertEqual(tf.step, 15)
        XCTAssertTrue(field.isChanged(nil))
        XCTAssertEqual(field.defaultNote(nil), "default 08:00")
        XCTAssertFalse(field.isChanged(.string("08:00")))
        if case .time(let edited) = tf.edit {
            XCTAssertEqual(edited.name, "start")
        } else {
            XCTFail("expected .time edit")
        }
    }

    private final class Keyed: NSWindow {
        override var canBecomeKey: Bool { true }
    }

    @MainActor
    func testTimeFieldRowEmptyButtonTapAndDatePickerWriteBack() async throws {
        _ = NSApplication.shared
        var sent: [BlockAction] = []
        let json = #"""
        {"type": "form", "id": "shift", "action": "save",
         "fields": [{"type": "time", "name": "start", "label": "Start", "min": "08:00", "max": "19:00", "step": 15}]}
        """#
        let block = try JSONDecoder().decode(Block.self, from: Data(json.utf8))
        let host = NSHostingView(
            rootView: AnyView(
                BlocksView(block, source: nil, act: { sent.append($0) })
                    .frame(width: 390, height: 120, alignment: .topLeading)))
        let win = Keyed(
            contentRect: CGRect(x: 0, y: 0, width: 390, height: 120), styleMask: [], backing: .buffered, defer: false)
        win.isReleasedWhenClosed = false
        win.contentView = host
        win.setFrameOrigin(CGPoint(x: -10_000, y: -10_000))
        win.orderFrontRegardless()
        win.makeKey()
        defer { win.orderOut(nil); win.close() }
        host.layout()
        for _ in 0..<10 { await Task.yield() }

        func datePickers(in view: NSView) -> [NSDatePicker] {
            ((view as? NSDatePicker).map { [$0] } ?? []) + view.subviews.flatMap(datePickers)
        }

        XCTAssertTrue(datePickers(in: host).isEmpty)
        for type in [NSEvent.EventType.leftMouseDown, .leftMouseUp] {
            let event = try XCTUnwrap(
                NSEvent.mouseEvent(
                    with: type, location: CGPoint(x: 345, y: win.frame.height - 22), modifierFlags: [],
                    timestamp: ProcessInfo.processInfo.systemUptime, windowNumber: win.windowNumber, context: nil,
                    eventNumber: 0, clickCount: 1, pressure: 1))
            win.sendEvent(event)
            for _ in 0..<10 { await Task.yield() }
        }
        host.layout()
        for _ in 0..<10 { await Task.yield() }

        XCTAssertEqual(sent.count, 1)
        XCTAssertEqual(sent.last?.values["start"], .string("08:00"))

        let picker = try XCTUnwrap(datePickers(in: host).first)
        picker.dateValue = try XCTUnwrap(TimeField.clock("12:38"))
        XCTAssertTrue(picker.sendAction(picker.action, to: picker.target))
        host.layout()
        for _ in 0..<10 { await Task.yield() }

        XCTAssertEqual(sent.count, 2)
        XCTAssertEqual(sent.last?.values["start"], .string("12:45"))
    }
}
