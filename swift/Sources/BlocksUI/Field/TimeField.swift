import Blocks
import SwiftUI

extension TimeField: FieldKind {
    internal var start: JSONValue? { value.map(JSONValue.string) }
    internal var edit: FieldEdit { .time(self) }

    private static var utc: Calendar {
        var c = Calendar(identifier: .gregorian)
        c.timeZone = TimeZone(identifier: "UTC") ?? .current
        return c
    }

    /// Minutes since midnight for a 24-hour `HH:MM` string; nil when malformed or out of `00:00..=23:59`.
    internal static func minutes(_ s: String?) -> Int? {
        guard let s else { return nil }
        let b = Array(s.utf8)
        guard b.count == 5, b[2] == 58 else { return nil }
        func d(_ x: UInt8) -> Int? { x >= 48 && x <= 57 ? Int(x - 48) : nil }
        guard let h1 = d(b[0]), let h2 = d(b[1]), let m1 = d(b[3]), let m2 = d(b[4]) else { return nil }
        let hour = h1 * 10 + h2
        let min = m1 * 10 + m2
        return hour < 24 && min < 60 ? hour * 60 + min : nil
    }

    /// The 24-hour `HH:MM` string for minutes since midnight (`0..<1440`).
    internal static func format(_ total: Int) -> String {
        let clamped = Swift.min(Swift.max(total, 0), 23 * 60 + 59)
        return String(format: "%02d:%02d", clamped / 60, clamped % 60)
    }

    /// A reference `Date` at `HH:MM` on 2001-01-01 UTC; nil when `s` is no valid `HH:MM`.
    internal static func clock(_ s: String?) -> Date? {
        minutes(s).map { Date(timeIntervalSinceReferenceDate: Double($0 * 60)) }
    }

    /// Minutes since midnight of a reference `Date` in UTC.
    internal static func of(_ d: Date) -> Int {
        let c = utc.dateComponents([.hour, .minute], from: d)
        return (c.hour ?? 0) * 60 + (c.minute ?? 0)
    }

    /// Snaps `total` minutes onto `step` from `min` (else midnight), clamped within `min...max`.
    internal func snap(_ total: Int) -> Int {
        let lo = TimeField.minutes(min) ?? 0
        let hi = Swift.max(lo, TimeField.minutes(max) ?? (23 * 60 + 59))
        let clamped = Swift.min(Swift.max(total, lo), hi)
        guard let step, step > 1 else { return clamped }
        let s = Int(step)
        let offset = clamped - lo
        let rounded = lo + ((offset + s / 2) / s) * s
        return rounded <= hi ? rounded : lo + (offset / s) * s
    }
}

/// A time of day picked with the platform's own time picker (`DatePicker` with `.hourAndMinute`); it sends 24-hour `HH:MM`.
internal struct TimeFieldRow: View {
    @Environment(\.look) private var look
    @Environment(\.behaved) private var behaved
    @Environment(\.edit) private var edit
    internal let field: TimeField
    @Binding internal var edits: [String: JSONValue]

    private var now: String? {
        edits[field.name]?.string ?? (behaved.set.contains(field.name) ? behaved.state[field.name]?.json.string : nil) ?? field.value
    }

    private var range: ClosedRange<Date> {
        let lo = TimeField.clock(field.min) ?? Date(timeIntervalSinceReferenceDate: 0)
        let hi = TimeField.clock(field.max) ?? Date(timeIntervalSinceReferenceDate: Double((23 * 60 + 59) * 60))
        return lo...Swift.max(lo, hi)
    }

    private var current: JSONValue? { now.map(JSONValue.string) }

    private var note: (text: String, tint: Color)? {
        let palette = look.palette
        if behaved.edited.contains(field.name), let say = behaved.view.says[field.name] { return (say, palette.red) }
        if let error = field.error { return (error, palette.red) }
        if let def = field.defaultNote(current) { return (def, palette.amber) }
        if let was = field.was { return ("\(fieldWords["was"]?.en ?? "was") \(was)", palette.lead) }
        return field.doc.map { ($0, palette.mute) }
    }

    internal var body: some View {
        let palette = look.palette
        let changed = field.isChanged(current)
        let def = field.defaultNote(current)
        let hasError = (behaved.edited.contains(field.name) && behaved.view.says[field.name] != nil) || field.error != nil
        let warn = changed && !hasError
        let hint = changed ? (def ?? fieldWord("changed")) : ""
        HStack {
            VStack(alignment: .leading, spacing: Scale.pad) {
                FieldBadgeRow(badge: field.badge) {
                    Text(field.label ?? field.name).ui(Scale.cell, .regular, look).foregroundStyle(palette.mute)
                }
                if let note { Text(note.text).ui(Scale.count, .regular, look).foregroundStyle(note.tint) }
            }
            Spacer(minLength: Scale.gap)
            if let at = TimeField.clock(now) {
                picker(Binding { at } set: { set(TimeField.format(field.snap(TimeField.of($0)))) }, warn: warn, hint: hint)
            } else {
                Button(fieldWord("time")) { set(TimeField.format(first)) }
                    .buttonStyle(.plain).ui(Scale.cell, .regular, look).foregroundStyle(warn ? palette.amber : palette.lead)
                    .accessibilityLabel(field.label ?? field.name).accessibilityHint(hint)
            }
        }
        .disabled(behaved.view.disabled.contains(field.name))
    }

    private var first: Int {
        field.snap(TimeField.minutes(field.min) ?? 9 * 60)
    }

    private func picker(_ picked: Binding<Date>, warn: Bool, hint: String) -> some View {
        let palette = look.palette
        let p = DatePicker(field.label ?? field.name, selection: picked, in: range, displayedComponents: .hourAndMinute)
            .labelsHidden().accessibilityLabel(field.label ?? field.name).accessibilityHint(hint)
            .tint(warn ? palette.amber : palette.lead)
            .environment(\.timeZone, TimeZone(identifier: "UTC") ?? .current)
        #if os(watchOS)
            return p
        #else
            return p.datePickerStyle(.compact)
        #endif
    }

    private func set(_ time: String) {
        edits[field.name] = .string(time)
        edit([field.name: Lit(.string(time))])
    }
}
