import Blocks
import Foundation
import SwiftUI

internal struct FilterPickerTarget: Identifiable, Equatable {
    internal let id = UUID()
    internal let field: FilterField?
    internal let clause: FilterClause?
    internal let editIndex: Int?
}

internal struct AddFilterButton: View {
    @Environment(\.look) private var look
    #if os(iOS)
        @Environment(\.horizontalSizeClass) private var size
    #endif
    internal let fields: [FilterField]
    internal let active: [FilterClause]
    internal let counts: (FilterField) -> [String: Int]
    internal let tones: (FilterField) -> [String: Tone]
    internal let onChange: ([FilterClause]) -> Void
    @State private var open = false

    private var compact: Bool {
        #if os(watchOS)
            true
        #elseif os(iOS)
            size == .compact
        #else
            false
        #endif
    }

    internal var body: some View {
        let trigger = Button { open = true } label: {
            SwiftUI.Text("+ Add filter")
                .ui(Scale.meta, .semibold, look)
                .foregroundStyle(look.palette.link)
                .padding(.horizontal, Token.s2)
                .frame(minHeight: compact ? 44 : Token.ctlFit)
                .background(look.palette.background, in: look.pill)
                .overlay(Capsule().strokeBorder(look.palette.edge, style: StrokeStyle(lineWidth: 1, dash: [4, 3])))
        }
        .buttonStyle(.plain)
        .accessibilityLabel("Add filter")

        if compact {
            trigger.sheet(isPresented: $open) {
                pickerContent
                    #if !os(watchOS)
                        .presentationDetents([.medium, .large])
                        .presentationDragIndicator(.visible)
                    #endif
            }
        } else {
            #if os(watchOS)
                trigger.sheet(isPresented: $open) { pickerContent }
            #else
                trigger.popover(isPresented: $open) { pickerContent }
            #endif
        }
    }

    private var pickerContent: some View {
        FilterPickerView(
            fields: fields,
            initial: fields.count == 1 ? FilterPickerTarget(field: fields[0], clause: nil, editIndex: nil) : nil,
            counts: counts,
            tones: tones,
            onApply: { clause, _ in
                open = false
                onChange(Filter.upsert(active, next: clause))
            },
            onRemove: nil,
            onClose: { open = false }
        )
    }
}

internal struct FilterBarView: View {
    @Environment(\.look) private var look
    #if os(iOS)
        @Environment(\.horizontalSizeClass) private var size
    #endif
    internal let fields: [FilterField]
    internal let active: [FilterClause]
    internal var query: Binding<String>?
    internal var searchPlaceholder: String = "Search…"
    internal var standalone: Bool = false
    internal var countText: String?
    internal var thai: Bool = false
    internal var counts: (FilterField) -> [String: Int] = { _ in [:] }
    internal var tones: (FilterField) -> [String: Tone] = { _ in [:] }
    internal let onChange: ([FilterClause]) -> Void
    internal var onSubmitSearch: (() -> Void)?
    internal let onClear: () -> Void

    private var compact: Bool {
        #if os(watchOS)
            true
        #elseif os(iOS)
            size == .compact
        #else
            false
        #endif
    }

    private var hasAny: Bool { !active.isEmpty || !(query?.wrappedValue.isEmpty ?? true) }

    internal var body: some View {
        Group {
            if compact {
                VStack(alignment: .leading, spacing: Token.s2) {
                    if let query { searchField(query) }
                    if !active.isEmpty {
                        ScrollView(.horizontal) {
                            HStack(spacing: Token.s2) { chips }
                        }
                        .scrollIndicators(.hidden)
                    }
                    HStack(spacing: Token.s2) {
                        if !fields.isEmpty {
                            AddFilterButton(fields: fields, active: active, counts: counts, tones: tones, onChange: onChange)
                        }
                        Spacer(minLength: Token.s2)
                        trail
                    }
                }
            } else {
                PillRow(gap: Token.s2) {
                    if let query { searchField(query).frame(minWidth: Scale.face, maxWidth: Scale.side) }
                    chips
                    if !fields.isEmpty {
                        AddFilterButton(fields: fields, active: active, counts: counts, tones: tones, onChange: onChange)
                    }
                    trail
                }
            }
        }
        .padding(.horizontal, Token.s2)
        .padding(.vertical, Token.s2)
        .background(look.palette.card)
        .overlay(alignment: .bottom) {
            if !standalone { Rectangle().fill(look.palette.line).frame(height: 1) }
        }
        .clipShape(.rect(cornerRadius: standalone ? look.radius(Token.s2) : 0))
        .overlay {
            if standalone {
                RoundedRectangle(cornerRadius: look.radius(Token.s2)).stroke(look.palette.edge, lineWidth: 1)
            }
        }
    }

    @ViewBuilder private var chips: some View {
        ForEach(Array(active.enumerated()), id: \.offset) { idx, clause in
            if let field = fields.first(where: { $0.id == clause.field }) {
                FilterChipPill(
                    field: field,
                    clause: clause,
                    index: idx,
                    fields: fields,
                    thai: thai,
                    compact: compact,
                    counts: counts,
                    tones: tones,
                    onUpdate: { next in
                        var updated = active
                        updated[idx] = next
                        onChange(updated)
                    },
                    onRemove: {
                        var updated = active
                        updated.remove(at: idx)
                        onChange(updated)
                    }
                )
            }
        }
    }

    @ViewBuilder private var trail: some View {
        HStack(spacing: Token.s2) {
            if let countText, !countText.isEmpty {
                SwiftUI.Text(countText).ui(Scale.meta, .regular, look).foregroundStyle(look.palette.mute)
            }
            if hasAny {
                Button("Clear all", action: onClear)
                    .buttonStyle(.plain)
                    .ui(Scale.meta, .semibold, look)
                    .foregroundStyle(look.palette.mute)
                    .frame(minHeight: compact ? 44 : Token.ctlFit)
            }
        }
    }

    private func searchField(_ binding: Binding<String>) -> some View {
        SwiftUI.TextField(searchPlaceholder, text: binding)
            #if !os(watchOS)
                .textFieldStyle(.roundedBorder)
            #endif
            .ui(Scale.meta, .regular, look)
            .onSubmit { onSubmitSearch?() }
            .accessibilityLabel(searchPlaceholder)
    }
}

private struct FilterChipPill: View {
    @Environment(\.look) private var look
    fileprivate let field: FilterField
    fileprivate let clause: FilterClause
    fileprivate let index: Int
    fileprivate let fields: [FilterField]
    fileprivate let thai: Bool
    fileprivate let compact: Bool
    fileprivate let counts: (FilterField) -> [String: Int]
    fileprivate let tones: (FilterField) -> [String: Tone]
    fileprivate let onUpdate: (FilterClause) -> Void
    fileprivate let onRemove: () -> Void
    @State private var editing = false

    fileprivate var body: some View {
        let h: CGFloat = compact ? 44 : Token.ctlFit
        let formatted = field.formatClause(clause, thai: thai)
        let nextOp = Filter.nextCompatibleOp(field: field, clause: clause)
        let pill = HStack(spacing: 0) {
            SwiftUI.Text(field.label)
                .ui(Scale.meta, .semibold, look)
                .foregroundStyle(look.palette.mute)
                .padding(.leading, Token.s2)
                .padding(.trailing, Token.s2)
            Rectangle().fill(look.palette.line).frame(width: 1, height: h)
            Button {
                if let nextOp { onUpdate(nextOp) } else if field.offeredOps.count > 1 { editing = true }
            } label: {
                SwiftUI.Text(clause.op.label)
                    .ui(Scale.meta, .regular, look)
                    .foregroundStyle(look.palette.mute)
                    .padding(.horizontal, Token.s2)
                    .frame(minWidth: compact ? 44 : Scale.icon, minHeight: h)
                    .background(look.palette.card)
            }
            .buttonStyle(.plain)
            .disabled(nextOp == nil && field.offeredOps.count < 2)
            .accessibilityLabel("\(field.label) operator: \(clause.op.label)")
            Rectangle().fill(look.palette.line).frame(width: 1, height: h)
            Button { editing = true } label: {
                SwiftUI.Text(formatted.short)
                    .ui(Scale.meta, .semibold, look)
                    .foregroundStyle(look.palette.foreground)
                    .lineLimit(1)
                    .padding(.horizontal, Token.s2)
                    .frame(minWidth: compact ? 44 : Scale.icon, minHeight: h)
            }
            .buttonStyle(.plain)
            .accessibilityLabel("Edit \(field.label) filter: \(formatted.full)")
            Rectangle().fill(look.palette.line).frame(width: 1, height: h)
            Button(action: onRemove) {
                SwiftUI.Text("×")
                    .ui(Scale.meta, .regular, look)
                    .foregroundStyle(look.palette.mute)
                    .frame(minWidth: compact ? 44 : Token.ctlFit, minHeight: h)
            }
            .buttonStyle(.plain)
            .accessibilityLabel("Remove \(field.label) filter")
        }
        .background(look.palette.background, in: look.pill)
        .overlay(Capsule().strokeBorder(editing ? look.palette.link : look.palette.edge, lineWidth: 1))

        if compact {
            pill.sheet(isPresented: $editing) {
                editor
                    #if !os(watchOS)
                        .presentationDetents([.medium, .large])
                        .presentationDragIndicator(.visible)
                    #endif
            }
        } else {
            #if os(watchOS)
                pill.sheet(isPresented: $editing) { editor }
            #else
                pill.popover(isPresented: $editing) { editor }
            #endif
        }
    }

    private var editor: some View {
        FilterPickerView(
            fields: fields,
            initial: FilterPickerTarget(field: field, clause: clause, editIndex: index),
            counts: counts,
            tones: tones,
            onApply: { next, _ in
                editing = false
                onUpdate(next)
            },
            onRemove: { _ in
                editing = false
                onRemove()
            },
            onClose: { editing = false }
        )
    }
}
