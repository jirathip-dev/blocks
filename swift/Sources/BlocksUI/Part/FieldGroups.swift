import Blocks
import SwiftUI

internal enum GroupTriState: Equatable {
    case off
    case mixed
    case all

    internal var symbol: String {
        switch self {
        case .all: "checkmark.square.fill"
        case .mixed: "minus.square.fill"
        case .off: "square"
        }
    }

    internal var a11y: String {
        switch self {
        case .all: "checked"
        case .mixed: "mixed"
        case .off: "unchecked"
        }
    }
}

extension FieldGroup {
    internal var groupKey: String {
        if let id, !id.isEmpty { return id }
        return label
    }

    internal func triState(edits: [String: JSONValue], hidden: Set<String>) -> GroupTriState? {
        let toggles = fields.compactMap { f -> ToggleField? in
            guard case .toggle(let t) = f, !hidden.contains(t.name) else { return nil }
            return t
        }
        guard !toggles.isEmpty else { return nil }
        let on = toggles.filter { t in (edits[t.name] ?? t.start)?.bool == true }.count
        if on == toggles.count { return .all }
        return on > 0 ? .mixed : .off
    }

    internal func togglePatch(next: Bool, hidden: Set<String>, disabled: Set<String>) -> [String: JSONValue] {
        fields.reduce(into: [:]) { out, f in
            guard case .toggle(let t) = f, !hidden.contains(t.name), !disabled.contains(t.name) else { return }
            out[t.name] = .bool(next)
        }
    }
}

internal struct FieldGroupView: View {
    @Environment(\.look) private var look
    @Environment(\.behaved) private var behaved
    @Environment(\.act) private var act
    internal let block: Blocks.Form
    internal let group: FieldGroup
    internal let edits: Binding<[String: JSONValue]>
    internal let onToggle: ([String: JSONValue]) -> Void

    internal var body: some View {
        let state = group.triState(edits: edits.wrappedValue, hidden: behaved.view.hidden)
        let patch = state.map { group.togglePatch(next: $0 != .all, hidden: behaved.view.hidden, disabled: behaved.view.disabled) } ?? [:]
        VStack(alignment: .leading, spacing: Token.s2) {
            HStack(spacing: Token.s2) {
                if let state {
                    Button {
                        if !patch.isEmpty { onToggle(patch) }
                    } label: {
                        Image(systemName: state.symbol).font(.system(size: Scale.glyph))
                            .foregroundStyle(state == .off ? look.palette.mute : look.palette.link)
                            .frame(width: 44, height: 44).contentShape(.rect)
                    }
                    .buttonStyle(.plain)
                    .disabled(patch.isEmpty)
                    .accessibilityLabel(group.label)
                    .accessibilityValue(state.a11y)
                }
                header
            }
            if group.fold?.open != false {
                VStack(alignment: .leading, spacing: Token.s2) {
                    ForEach(Array(group.fields.enumerated()), id: \.offset) { _, field in
                        if !behaved.view.hidden.contains(field.kind.name) {
                            if (try? JSONValue(field))?["divider"]?.bool == true { Divider() }
                            FieldRow(field: field.kind, edits: edits)
                        }
                    }
                }
                .padding(.leading, Token.s4)
            }
        }
    }

    @ViewBuilder private var header: some View {
        if let open = group.fold?.open {
            Button {
                act(BlockAction(action: "fold", block: block.id, values: ["group": .string(group.groupKey), "open": .bool(!open)]))
            } label: {
                HStack(spacing: Scale.gap) {
                    titleText
                    Spacer(minLength: Scale.gap)
                    Image(systemName: open ? "chevron.down" : "chevron.right").imageScale(.small)
                        .foregroundStyle(look.palette.mute)
                }
                .frame(maxWidth: .infinity, minHeight: 44, alignment: .leading).contentShape(.rect)
            }
            .buttonStyle(.plain)
            .accessibilityValue(open ? "expanded" : "collapsed")
            .modifier(Identified(id: "fold", action: true))
        } else {
            titleText.frame(maxWidth: .infinity, alignment: .leading)
        }
    }

    private var titleText: some View {
        HStack(alignment: .firstTextBaseline, spacing: Scale.gap) {
            Text(group.label).ui(Scale.cell, .semibold, look).foregroundStyle(look.palette.foreground)
            if let meta = group.meta, !meta.isEmpty {
                Text(meta).ui(Scale.meta, .regular, look).foregroundStyle(look.palette.mute)
            }
        }
    }
}
