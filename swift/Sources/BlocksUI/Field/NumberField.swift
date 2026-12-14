import Blocks
import Foundation
import SwiftUI

extension NumberField: FieldKind {
    internal var start: JSONValue? { value.map(JSONValue.number) }
    internal var edit: FieldEdit { .number(self) }

    /// One press or arrow key, as the crate's `NumberField::stride`: `step` when above zero, else 1.
    package var stride: Double { (step ?? 0) > 0 ? step ?? 1 : 1 }

    /// Whether it takes no edit: `disabled` or `read_only`.
    package var still: Bool { disabled == true || read_only == true }

    private var places: Int? { precision.map { Int(Swift.min($0, 6)) } }

    /// `n` held between `min` and `max`, then rounded to `precision` places.
    package func clamp(_ n: Double) -> Double {
        let lo = min ?? -.infinity
        let held = Swift.min(Swift.max(n, lo), Swift.max(lo, max ?? .infinity))
        guard let p = places else { return held }
        let k = pow(10, Double(p))
        return (held * k).rounded() / k
    }

    /// `n` stepped `times` strides (negative steps down), then clamped.
    package func stepped(_ n: Double, _ times: Double) -> Double { clamp(n + stride * times) }

    /// Whether its − (`up` false) or + button can still move `n`.
    package func can(_ n: Double, up: Bool) -> Bool {
        !still && ((up ? max.map { n < $0 } : min.map { n > $0 }) ?? true)
    }

    /// `n` as its box shows it: `precision` places, else only the places it needs.
    package func said(_ n: Double) -> String {
        if let p = places { return String(format: "%.\(p)f", n) }
        let r = (n * 1e6).rounded() / 1e6
        return r == r.rounded() && abs(r) < 1e15 ? String(Int(r)) : String(r)
    }

    /// What typing `text` sends: blank is nil, a number is clamped, anything else keeps `was`.
    package func typed(_ text: String, was: Double?) -> Double? {
        let t = text.trimmingCharacters(in: .whitespaces)
        if t.isEmpty { return nil }
        return Double(t).map(clamp) ?? was
    }
}

/// A number typed or stepped: − and + buttons joined to a box of tabular digits with its prefix and suffix, each button greyed at its end; it clamps what is typed when the box loses focus and sends a number.
internal struct NumberRow: View {
    @Environment(\.look) private var look
    @Environment(\.behaved) private var behaved
    @Environment(\.edit) private var edit
    @State private var text: String?
    @FocusState private var typing: Bool
    internal let field: NumberField
    @Binding internal var edits: [String: JSONValue]

    private var now: Double? {
        if let e = edits[field.name] { return e.number }
        return (behaved.set.contains(field.name) ? behaved.state[field.name]?.json.number : nil) ?? field.value
    }

    private var current: JSONValue? { now.map(JSONValue.number) }

    private var note: (text: String, tint: Color)? {
        let palette = look.palette
        if behaved.edited.contains(field.name), let say = behaved.view.says[field.name] { return (say, palette.red) }
        if let error = field.error { return (error, palette.red) }
        if let def = field.defaultNote(current) { return (def, palette.amber) }
        if let was = field.was { return ("\(fieldWord("was")) \(was)", palette.lead) }
        return field.doc.map { ($0, palette.mute) }
    }

    internal var body: some View {
        let palette = look.palette
        let off = behaved.view.disabled.contains(field.name) || field.disabled == true
        let warn = field.isChanged(current) && field.error == nil
        let label = field.label ?? field.name
        VStack(alignment: .leading, spacing: Scale.pad) {
            FieldBadgeRow(badge: field.badge) {
                Text(field.required == true ? "\(label) *" : label).ui(Scale.cell, .regular, look).foregroundStyle(palette.mute)
            }
            if let note { Text(note.text).ui(Scale.count, .regular, look).foregroundStyle(note.tint) }
            HStack(spacing: 0) {
                cap(up: false, label: label)
                Divider()
                HStack(spacing: Scale.pad) {
                    if let p = field.prefix { Text(p).foregroundStyle(palette.mute) }
                    box(label: label).foregroundStyle(off ? palette.mute : (warn ? palette.amber : palette.foreground))
                    if let s = field.suffix { Text(s).foregroundStyle(palette.mute) }
                }
                .ui(Scale.cell, .regular, look).padding(.horizontal, Scale.gap)
                Divider()
                cap(up: true, label: label)
            }
            .fixedSize(horizontal: false, vertical: true)
            .overlay { RoundedRectangle(cornerRadius: look.radius(Scale.cell)).strokeBorder(warn ? palette.amber : palette.edge, lineWidth: 1) }
        }
        .disabled(off)
    }

    private func box(label: String) -> some View {
        let shown = Binding { text ?? now.map(field.said) ?? "" } set: { text = $0 }
        let input = SwiftUI.TextField(field.placeholder ?? "", text: shown)
            .monospacedDigit().multilineTextAlignment(.trailing).focused($typing)
            .disabled(field.read_only == true).onSubmit(commit)
            .onChange(of: typing) { if !typing { commit() } }
            .accessibilityLabel(label).accessibilityValue(now.map(field.said) ?? "")
            .accessibilityAdjustableAction { by in
                guard let n = now else { return }
                if by == .increment, field.can(n, up: true) { set(field.stepped(n, 1)) }
                if by == .decrement, field.can(n, up: false) { set(field.stepped(n, -1)) }
            }
        #if os(iOS)
            return input.keyboardType(field.precision == 0 ? .numberPad : .decimalPad)
        #elseif os(macOS)
            return input.textFieldStyle(.plain)
                .onKeyPress(.upArrow, phases: .down) { step($0.modifiers.contains(.shift) ? 10 : 1) }
                .onKeyPress(.downArrow, phases: .down) { step($0.modifiers.contains(.shift) ? -10 : -1) }
        #else
            return input
        #endif
    }

    private func cap(up: Bool, label: String) -> some View {
        let base = now ?? field.min ?? 0
        let on = field.can(base, up: up)
        return Button { set(field.stepped(base, up ? 1 : -1)) } label: {
            Image(systemName: up ? "plus" : "minus").frame(minWidth: 44, minHeight: 44).contentShape(.rect)
        }
        .buttonStyle(.plain).foregroundStyle(on ? look.palette.lead : look.palette.mute).disabled(!on)
        .accessibilityLabel(fieldWord(up ? "numInc" : "numDec", ["label": label]))
    }

    #if os(macOS)
        private func step(_ times: Double) -> KeyPress.Result {
            let base = now ?? field.min ?? 0
            guard field.can(base, up: times > 0) else { return .ignored }
            set(field.stepped(base, times))
            return .handled
        }
    #endif

    private func commit() {
        guard let t = text else { return }
        let n = field.typed(t, was: now)
        text = nil
        if n != now { set(n) }
    }

    private func set(_ n: Double?) {
        text = nil
        let v = n.map(JSONValue.number) ?? .null
        edits[field.name] = v
        edit([field.name: Lit(v)])
    }
}
