import Blocks
import SwiftUI

extension DateField: FieldKind {
    internal var start: JSONValue? { value.map(JSONValue.string) }
    internal var edit: FieldEdit { .date(self) }

    private static var utc: Calendar {
        var c = Calendar(identifier: .gregorian)
        c.timeZone = TimeZone(identifier: "UTC") ?? .current
        return c
    }

    /// The ISO day `s` as a date at midnight UTC; nil when it is no real day.
    internal static func day(_ s: String?) -> Date? {
        let p = (s ?? "").split(separator: "-").compactMap { Int($0) }
        guard p.count == 3, let d = utc.date(from: DateComponents(year: p[0], month: p[1], day: p[2])) else { return nil }
        return iso(d) == s ? d : nil
    }

    /// The ISO day of a date at midnight UTC: `2026-12-09`.
    internal static func iso(_ d: Date) -> String {
        let c = utc.dateComponents([.year, .month, .day], from: d)
        return String(format: "%04d-%02d-%02d", c.year ?? 0, c.month ?? 0, c.day ?? 0)
    }

    /// The day it starts on, as the crate's `DateField::start`: `value`, else with `today` the screen's today.
    internal func begins(_ today: String?) -> String? {
        value ?? (self.today == true ? today : nil)
    }
}

/// A calendar day picked with the platform's own date picker, drawn in the device's locale and calendar; it sends an ISO day, or with `range` an ISO interval of a first and a last day.
internal struct DateRow: View {
    @Environment(\.look) private var look
    @Environment(\.behaved) private var behaved
    @Environment(\.edit) private var edit
    @Environment(\.today) private var today
    #if os(iOS)
        @Environment(\.horizontalSizeClass) private var size
    #endif
    @State private var open = false
    internal let field: DateField
    @Binding internal var edits: [String: JSONValue]

    private var now: String? {
        edits[field.name]?.string ?? (behaved.set.contains(field.name) ? behaved.state[field.name]?.json.string : nil) ?? field.begins(today)
    }

    private var range: ClosedRange<Date> {
        let lo = DateField.day(field.min) ?? .distantPast
        return lo...Swift.max(lo, DateField.day(field.max) ?? .distantFuture)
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
            if field.range == true, let e = ends {
                HStack(spacing: Scale.pad) {
                    picker(Binding { e.from } set: { set("\(DateField.iso($0))/\(DateField.iso(Swift.max($0, e.to)))") }, warn: warn, hint: hint)
                    Text("–").foregroundStyle(palette.mute)
                    picker(Binding { e.to } set: { set("\(DateField.iso(Swift.min(e.from, $0)))/\(DateField.iso($0))") }, label: fieldWord("to"), warn: warn, hint: hint)
                    calendar
                }
            } else if field.range != true, let day = DateField.day(now) {
                picker(Binding { day } set: { set(DateField.iso($0)) }, warn: warn, hint: hint)
            } else if field.range == true, field.presets != nil {
                calendar
            } else {
                Button(fieldWord("day")) { set(field.range == true ? "\(DateField.iso(first))/\(DateField.iso(first))" : DateField.iso(first)) }
                    .buttonStyle(.plain).ui(Scale.cell, .regular, look).foregroundStyle(warn ? palette.amber : palette.lead)
                    .accessibilityLabel(field.label ?? field.name).accessibilityHint(hint)
            }
        }
        .disabled(behaved.view.disabled.contains(field.name))
        .onAppear { if edits[field.name] == nil, field.value == nil, let day = field.begins(today) { edits[field.name] = .string(day) } }
    }

    private var calendar: some View {
        #if os(iOS)
            let wide = size == .regular
        #elseif os(watchOS)
            let wide = false
        #else
            let wide = true
        #endif
        let p = (now ?? "").split(separator: "/").map(String.init)
        let picked = p.count == 2 ? (p[0], p[1]) : nil
        let cal = RangeCalendar(field: field, ends: picked, today: today, wide: wide, pick: { day in
            set(day)
            if wide || day.isEmpty { open = false }
        }, done: { open = false })
        return Button { open = true } label: { Image(systemName: "calendar").frame(minWidth: 44, minHeight: 44) }
            .buttonStyle(.plain).foregroundStyle(look.palette.lead).accessibilityLabel(fieldWord("day"))
        #if os(watchOS)
            .sheet(isPresented: $open) { cal }
        #else
            .popover(isPresented: $open) { cal.presentationCompactAdaptation(.sheet) }
        #endif
    }

    private var ends: (from: Date, to: Date)? {
        let p = (now ?? "").split(separator: "/").map(String.init)
        guard p.count == 2, let a = DateField.day(p[0]), let b = DateField.day(p[1]) else { return nil }
        return (from: a, to: b)
    }

    private var first: Date {
        let near = DateField.day(today) ?? DateField.day(field.min) ?? DateField.day(field.max) ?? Date(timeIntervalSinceReferenceDate: 0)
        return Swift.min(Swift.max(near, range.lowerBound), range.upperBound)
    }

    private func picker(_ picked: Binding<Date>, label: String? = nil, warn: Bool, hint: String) -> some View {
        let palette = look.palette
        let p = DatePicker(label ?? field.label ?? field.name, selection: picked, in: range, displayedComponents: .date)
            .labelsHidden().accessibilityLabel(label ?? field.label ?? field.name).accessibilityHint(hint)
            .tint(warn ? palette.amber : palette.lead)
            .environment(\.timeZone, TimeZone(identifier: "UTC") ?? .current)
        #if os(watchOS)
            return p
        #else
            return p.datePickerStyle(.compact)
        #endif
    }

    private func set(_ day: String) {
        edits[field.name] = .string(day)
        edit([field.name: Lit(.string(day))])
    }
}
