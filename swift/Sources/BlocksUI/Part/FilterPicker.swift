import Blocks
import Foundation
import SwiftUI

internal struct FilterPickerView: View {
    @Environment(\.look) private var look
    internal let fields: [FilterField]
    internal let initial: FilterPickerTarget?
    internal let counts: (FilterField) -> [String: Int]
    internal let tones: (FilterField) -> [String: Tone]
    internal let onApply: (FilterClause, Int?) -> Void
    internal let onRemove: ((Int) -> Void)?
    internal let onClose: () -> Void

    @State private var chosen: FilterField?
    @State private var op: FilterOp = .is
    @State private var picks: Set<String> = []
    @State private var valA = ""
    @State private var valB = ""
    @State private var search = ""
    @State private var error = ""

    internal var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            if let field = chosen {
                valueStep(field)
            } else {
                fieldStep
            }
        }
        .frame(minWidth: Scale.side, maxWidth: Scale.peek)
        .background(look.palette.background)
        .onAppear {
            if let f = initial?.field { select(f, clause: initial?.clause) }
        }
    }

    private func select(_ field: FilterField, clause: FilterClause?) {
        chosen = field
        op = clause?.op ?? field.defaultOp
        let vals = clause?.values ?? []
        picks = Set(vals)
        if field.kind == .bool, picks.isEmpty { picks = ["true"] }
        valA = vals.first ?? ""
        valB = vals.count > 1 ? vals[1] : ""
        search = ""
        error = ""
    }

    private var fieldStep: some View {
        let q = search.trimmingCharacters(in: .whitespacesAndNewlines).lowercased()
        let shown = fields.filter { q.isEmpty || $0.label.lowercased().contains(q) || $0.id.lowercased().contains(q) }
        return VStack(alignment: .leading, spacing: Token.s2) {
            HStack {
                SwiftUI.Text("Add filter").ui(Scale.cell, .semibold, look)
                Spacer()
                Button("×", action: onClose).buttonStyle(.plain).accessibilityLabel("Close")
            }
            .padding(.horizontal, Token.s2).padding(.top, Token.s2)
            if fields.count > 4 {
                SwiftUI.TextField("Search fields", text: $search)
                    #if !os(watchOS)
                        .textFieldStyle(.roundedBorder)
                    #endif
                    .padding(.horizontal, Token.s2)
            }
            ScrollView {
                VStack(alignment: .leading, spacing: Token.ring) {
                    ForEach(shown, id: \.id) { f in
                        Button { select(f, clause: nil) } label: {
                            HStack {
                                SwiftUI.Text(f.label).ui(Scale.meta, .semibold, look).foregroundStyle(look.palette.foreground)
                                Spacer()
                                SwiftUI.Text(f.kind.rawValue).ui(Scale.count, .regular, look).foregroundStyle(look.palette.mute)
                            }
                            .padding(.horizontal, Token.s2).frame(minHeight: Scale.faces.row).contentShape(.rect)
                        }
                        .buttonStyle(.plain)
                    }
                }
                .padding(.horizontal, Token.s2).padding(.bottom, Token.s2)
            }
            .frame(maxHeight: Scale.fold)
        }
    }

    private func valueStep(_ field: FilterField) -> some View {
        let ops = field.offeredOps
        let hasOpts = (field.kind == .pick || (field.kind == .text && (op == .is || op == .isNot))) && !(field.options?.isEmpty ?? true)
        return VStack(alignment: .leading, spacing: Token.s2) {
            HStack(spacing: Token.s2) {
                if initial == nil, fields.count > 1 {
                    Button("‹ Fields") { chosen = nil }.buttonStyle(.plain).foregroundStyle(look.palette.link).ui(Scale.meta, .semibold, look)
                }
                SwiftUI.Text(field.label).ui(Scale.cell, .semibold, look).lineLimit(1)
                Spacer()
                Button("×", action: onClose).buttonStyle(.plain).accessibilityLabel("Close")
            }
            .padding(.horizontal, Token.s2).padding(.top, Token.s2)
            if ops.count > 1 {
                HStack(spacing: Token.s2) {
                    SwiftUI.Text("Operator").ui(Scale.count, .regular, look).foregroundStyle(look.palette.mute)
                    Spacer()
                    HStack(spacing: Token.ring) {
                        ForEach(ops, id: \.rawValue) { o in
                            Button(o.label) { op = o; error = "" }
                                .buttonStyle(.plain)
                                .ui(Scale.count, .semibold, look)
                                .padding(.horizontal, Token.s2).frame(minHeight: Scale.avatar)
                                .foregroundStyle(op == o ? look.palette.background : look.palette.mute)
                                .background(op == o ? look.palette.link : .clear, in: look.pill)
                        }
                    }
                    .padding(Token.ring).background(look.palette.card, in: look.pill)
                }
                .padding(.horizontal, Token.s2)
            }
            if hasOpts {
                optionsList(field)
            } else {
                inputsView(field)
            }
            if !error.isEmpty {
                SwiftUI.Text(error).ui(Scale.count, .regular, look).foregroundStyle(look.palette.red).padding(.horizontal, Token.s2)
            }
            HStack {
                if let idx = initial?.editIndex, let onRemove {
                    Button("Remove") { onRemove(idx) }.buttonStyle(.plain).foregroundStyle(look.palette.mute).ui(Scale.meta, .semibold, look)
                }
                Spacer()
                Button("Apply") { submit(field, hasOpts: hasOpts) }
                    .buttonStyle(.plain)
                    .ui(Scale.meta, .semibold, look)
                    .foregroundStyle(look.palette.background)
                    .padding(.horizontal, Token.s2).frame(minHeight: Scale.faces.row)
                    .background(look.palette.link, in: look.pill)
            }
            .padding(Token.s2).background(look.palette.card)
        }
    }

    private func optionsList(_ field: FilterField) -> some View {
        let all = field.options ?? []
        let q = search.trimmingCharacters(in: .whitespacesAndNewlines).lowercased()
        let shown = all.filter { q.isEmpty || $0.label.lowercased().contains(q) || $0.value.lowercased().contains(q) }
        let cnts = counts(field)
        let tns = tones(field)
        return VStack(alignment: .leading, spacing: Token.s2) {
            if all.count > 6 {
                SwiftUI.TextField("Search \(field.label.lowercased())", text: $search)
                    #if !os(watchOS)
                        .textFieldStyle(.roundedBorder)
                    #endif
                    .padding(.horizontal, Token.s2)
            }
            ScrollView {
                VStack(alignment: .leading, spacing: Token.ring) {
                    ForEach(shown, id: \.value) { opt in
                        let on = picks.contains(opt.value)
                        Button {
                            if on { picks.remove(opt.value) } else { picks.insert(opt.value) }
                            error = ""
                        } label: {
                            HStack(spacing: Token.s2) {
                                Image(systemName: on ? "checkmark.square.fill" : "square").foregroundStyle(on ? look.palette.link : look.palette.mute)
                                if let t = tns[opt.value] ?? tns[opt.label] { PhaseDot(tone: t) }
                                SwiftUI.Text(opt.label).ui(Scale.meta, .regular, look).foregroundStyle(look.palette.foreground).lineLimit(1)
                                Spacer()
                                if let c = cnts[opt.value] ?? cnts[opt.label] {
                                    SwiftUI.Text("\(c)").ui(Scale.count, .regular, look).foregroundStyle(look.palette.mute)
                                }
                            }
                            .padding(.horizontal, Token.s2).frame(minHeight: Scale.faces.row).contentShape(.rect)
                        }
                        .buttonStyle(.plain)
                    }
                }
                .padding(.horizontal, Token.s2)
            }
            .frame(maxHeight: Scale.fold)
        }
    }

    @ViewBuilder private func inputsView(_ field: FilterField) -> some View {
        if field.kind == .bool {
            HStack(spacing: Token.s2) {
                ForEach(["true", "false"], id: \.self) { v in
                    let on = picks.contains(v)
                    Button(v == "true" ? "Yes" : "No") { picks = [v]; error = "" }
                        .buttonStyle(.plain)
                        .frame(maxWidth: .infinity, minHeight: Scale.faces.row)
                        .foregroundStyle(on ? look.palette.background : look.palette.foreground)
                        .background(on ? look.palette.link : look.palette.card, in: look.pill)
                }
            }
            .padding(.horizontal, Token.s2)
        } else {
            VStack(alignment: .leading, spacing: Token.s2) {
                SwiftUI.TextField(op == .between ? "Min" : field.kind == .date ? "YYYY-MM-DD" : "Value", text: $valA)
                    #if !os(watchOS)
                        .textFieldStyle(.roundedBorder)
                    #endif
                if op == .between {
                    SwiftUI.TextField(field.kind == .date ? "YYYY-MM-DD" : "Max", text: $valB)
                        #if !os(watchOS)
                            .textFieldStyle(.roundedBorder)
                        #endif
                }
            }
            .padding(.horizontal, Token.s2)
        }
    }

    private func submit(_ field: FilterField, hasOpts: Bool) {
        if field.kind == .bool {
            let v = picks.first ?? "true"
            onApply(FilterClause(field: field.id, op: op, values: [v]), initial?.editIndex)
            return
        }
        if hasOpts {
            let vals = picks.sorted()
            guard !vals.isEmpty else { error = "Select at least one option."; return }
            onApply(FilterClause(field: field.id, op: op, values: vals), initial?.editIndex)
            return
        }
        let a = valA.trimmingCharacters(in: .whitespacesAndNewlines)
        let b = valB.trimmingCharacters(in: .whitespacesAndNewlines)
        if op == .between {
            guard !a.isEmpty, !b.isEmpty else { error = "Enter both start and end values."; return }
            if field.kind == .number {
                guard let na = Filter.parseNumber(a), let nb = Filter.parseNumber(b) else { error = "Enter valid numbers."; return }
                guard na <= nb else { error = "Minimum must be ≤ maximum."; return }
            } else if field.kind == .date {
                guard Filter.isISO(a), Filter.isISO(b), a <= b else { error = "Use valid YYYY-MM-DD dates."; return }
            }
            onApply(FilterClause(field: field.id, op: op, values: [a, b]), initial?.editIndex)
            return
        }
        guard !a.isEmpty else { error = "Enter a value."; return }
        if field.kind == .number, Filter.parseNumber(a) == nil { error = "Enter a valid number."; return }
        if field.kind == .date, !Filter.isISO(a) { error = "Use a YYYY-MM-DD date."; return }
        onApply(FilterClause(field: field.id, op: op, values: [a]), initial?.editIndex)
    }
}
