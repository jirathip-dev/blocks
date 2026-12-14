import Blocks
import Foundation
import SwiftUI

extension DateField {
    /// The ISO day `s` as days since 1970-01-01; nil when it is no real day.
    package static func num(_ s: String?) -> Int? {
        day(s).map { Int(($0.timeIntervalSince1970 / 86400).rounded()) }
    }

    /// The ISO day `n` days after 1970-01-01.
    package static func iso(n: Int) -> String {
        iso(Date(timeIntervalSince1970: Double(n) * 86400))
    }

    /// The first day of the month `by` months from the one holding `day`.
    package static func month(_ day: String, by: Int) -> String? {
        let p = day.split(separator: "-").compactMap { Int($0) }
        guard p.count == 3, self.day(day) != nil else { return nil }
        let at = p[0] * 12 + p[1] - 1 + by
        let y = at >= 0 ? at / 12 : (at - 11) / 12
        return String(format: "%04d-%02d-01", y, at - y * 12 + 1)
    }

    /// The days of the month starting on `first`, after one nil for each weekday before it, Sunday first.
    package static func grid(_ first: String) -> [String?] {
        guard let start = num(first), let mon = first.split(separator: "-").dropFirst().first else { return [] }
        let lead = ((start + 4) % 7 + 7) % 7
        let days = (start..<start + 31).map { iso(n: $0) }.filter { $0.split(separator: "-").dropFirst().first == mon }
        return Array(repeating: nil, count: lead) + days
    }

    /// The days from `a` to `b`, both counted; 0 when either does not read.
    package static func span(_ a: String, _ b: String) -> Int {
        guard let x = num(a), let y = num(b) else { return 0 }
        return y - x + 1
    }
}

extension DatePresetToken {
    /// Its word's key.
    package var word: String? {
        let keys: [DatePresetToken: String] = [
            .today: "dpToday", .yesterday: "dpYesterday", .last7Days: "dpLast7", .last30Days: "dpLast30",
            .thisMonth: "dpThisMonth", .lastMonth: "dpLastMonth", .thisQuarter: "dpThisQuarter",
        ]
        return keys[self]
    }

    /// Its first and last day counted from `today`, as days since 1970.
    package func days(_ today: Int) -> (Int, Int)? {
        let p = DateField.iso(n: today).split(separator: "-").compactMap { Int($0) }
        guard p.count == 3 else { return nil }
        let first = { (y: Int, m: Int) in DateField.num(String(format: "%04d-%02d-01", y, m)) }
        switch self {
        case .today: return (today, today)
        case .yesterday: return (today - 1, today - 1)
        case .last7Days: return (today - 6, today)
        case .last30Days: return (today - 29, today)
        case .thisMonth: return first(p[0], p[1]).map { ($0, today) }
        case .lastMonth:
            guard let a = p[1] == 1 ? first(p[0] - 1, 12) : first(p[0], p[1] - 1), let b = first(p[0], p[1]) else { return nil }
            return (a, b - 1)
        case .thisQuarter: return first(p[0], (p[1] - 1) / 3 * 3 + 1).map { ($0, today) }
        default: return nil
        }
    }
}

extension DatePreset {
    /// The first and last ISO day it picks, held inside `min...max`: a built-in one counted from `today` (no today, none), an app's own as written; nil when it falls wholly outside them.
    package func resolve(today: String?, min: String?, max: String?) -> (String, String)? {
        let span: (Int, Int)?
        switch self {
        case .datePresetToken(let t): span = DateField.num(today).flatMap(t.days)
        case .customPreset(let c):
            let p = c.value.split(separator: "/").map(String.init)
            span = DateField.num(p.first).flatMap { a in DateField.num(p.last).map { (a, $0) } }
        }
        guard let (a, b) = span else { return nil }
        let lo = Swift.max(a, DateField.num(min) ?? a)
        let hi = Swift.min(b, DateField.num(max) ?? b)
        return lo <= hi ? (DateField.iso(n: lo), DateField.iso(n: hi)) : nil
    }

    /// Its label: the token's word, else the app's own.
    package var label: String {
        switch self {
        case .datePresetToken(let t): t.word.map { fieldWord($0) } ?? t.rawValue
        case .customPreset(let c): c.label
        }
    }
}

/// A range's calendar: the presets in a rail beside two months on a wide screen, or as chips over one month with a done button on a phone; two taps pick the first and last day.
internal struct RangeCalendar: View {
    @Environment(\.look) private var look
    @State private var first = ""
    @State private var pending: String?
    internal let field: DateField
    internal let ends: (String, String)?
    internal let today: String?
    internal let wide: Bool
    internal let pick: (String) -> Void
    internal let done: () -> Void

    internal var body: some View {
        VStack(alignment: .leading, spacing: Scale.gap * 2) {
            if wide {
                HStack(alignment: .top, spacing: Scale.gap * 2) {
                    VStack(alignment: .leading, spacing: Scale.pad) { presets }.frame(minWidth: Scale.strip)
                    month(first, back: true, on: false)
                    month(DateField.month(first, by: 1) ?? first, back: false, on: true)
                }
            } else {
                ScrollView(.horizontal, showsIndicators: false) { HStack(spacing: Scale.pad) { presets } }
                month(first, back: true, on: true)
            }
            footer
        }
        .ui(Scale.cell, .regular, look).padding(Scale.gap * 2)
        .onAppear {
            let start = ends?.0 ?? today ?? field.min ?? field.max ?? DateField.iso(Date(timeIntervalSinceReferenceDate: 0))
            first = DateField.month(start, by: 0) ?? start
        }
    }

    @ViewBuilder private var presets: some View {
        let palette = look.palette
        ForEach(Array((field.presets ?? []).enumerated()), id: \.offset) { _, p in
            let span = p.resolve(today: today, min: field.min, max: field.max)
            let on = span.map { $0 == ends?.0 && $1 == ends?.1 } ?? false
            Button(p.label) { if let (a, b) = span { pick("\(a)/\(b)") } }
                .buttonStyle(.plain).padding(.horizontal, Scale.gap).padding(.vertical, Scale.pad)
                .foregroundStyle(span == nil ? palette.mute : (on ? palette.lead : palette.foreground))
                .background(on ? palette.lead.opacity(Scale.rest) : .clear, in: .capsule)
                .disabled(span == nil).accessibilityAddTraits(on ? .isSelected : [])
        }
    }

    private func month(_ start: String, back: Bool, on next: Bool) -> some View {
        let palette = look.palette
        let cols = Array(repeating: GridItem(.flexible(), spacing: Scale.pad), count: 7)
        return VStack(spacing: Scale.gap) {
            HStack {
                if back { arrow("chevron.left", "dtPrev", -1) }
                Spacer()
                Text(heading(start)).fontWeight(.semibold)
                Spacer()
                if next { arrow("chevron.right", "dtNext", 1) }
            }
            LazyVGrid(columns: cols, spacing: Scale.pad) {
                ForEach(Array(fieldWord("dtWeek").split(separator: " ").enumerated()), id: \.offset) { _, w in
                    Text(w).ui(Scale.count, .regular, look).foregroundStyle(palette.mute)
                }
                ForEach(Array(DateField.grid(start).enumerated()), id: \.offset) { _, d in
                    if let d { cell(d) } else { Color.clear }
                }
            }
        }
        .frame(minWidth: Scale.face * 2 - Scale.strip)
    }

    private func arrow(_ glyph: String, _ word: String, _ by: Int) -> some View {
        Button { first = DateField.month(first, by: by) ?? first } label: { Image(systemName: glyph).frame(minWidth: 44, minHeight: 44) }
            .buttonStyle(.plain).foregroundStyle(look.palette.lead).accessibilityLabel(fieldWord(word))
    }

    private func cell(_ d: String) -> some View {
        let palette = look.palette
        let fits = (field.min.map { d >= $0 } ?? true) && (field.max.map { d <= $0 } ?? true)
        let cap = pending.map { $0 == d } ?? (ends.map { $0.0 == d || $0.1 == d } ?? false)
        let inside = pending == nil && (ends.map { $0.0 <= d && d <= $0.1 } ?? false)
        return Button { tap(d) } label: {
            Text(String(Int(d.suffix(2)) ?? 0)).monospacedDigit().frame(maxWidth: .infinity, minHeight: Scale.avatar)
                .foregroundStyle(cap ? palette.background : (fits ? palette.foreground : palette.mute))
                .background(cap ? palette.lead : (inside ? palette.lead.opacity(Scale.rest) : .clear), in: .rect(cornerRadius: look.radius(Scale.cell)))
                .overlay { if d == today, !cap { RoundedRectangle(cornerRadius: look.radius(Scale.cell)).strokeBorder(palette.lead, lineWidth: 1) } }
        }
        .buttonStyle(.plain).disabled(!fits)
        .accessibilityLabel(said(d, .dateTime.day().month(.wide).year()))
        .accessibilityAddTraits(cap || inside ? .isSelected : [])
    }

    private var footer: some View {
        let palette = look.palette
        return HStack(spacing: Scale.gap) {
            if let (a, b) = ends {
                Text("\(shown(a)) – \(shown(b)) · \(fieldWord("dtDays", ["n": String(DateField.span(a, b))]))").foregroundStyle(palette.mute)
            }
            Spacer()
            Button(fieldWord("dtClear")) { pick("") }.buttonStyle(.plain).foregroundStyle(palette.lead).disabled(ends == nil)
            if !wide { Button(fieldWord("dtDone"), action: done).buttonStyle(.borderedProminent).tint(palette.lead) }
        }
    }

    private func tap(_ d: String) {
        guard let s = pending else {
            pending = d
            return
        }
        pending = nil
        pick(s <= d ? "\(s)/\(d)" : "\(d)/\(s)")
    }

    private func said(_ d: String, _ style: Date.FormatStyle) -> String {
        var style = style
        style.timeZone = TimeZone(identifier: "UTC") ?? .current
        return DateField.day(d).map { style.format($0) } ?? d
    }

    private func heading(_ d: String) -> String { said(d, .dateTime.month(.abbreviated).year()) }

    private func shown(_ d: String) -> String { said(d, .dateTime.day().month(.abbreviated).year()) }
}
