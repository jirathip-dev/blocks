import Blocks
import SwiftUI

extension ColourField: FieldKind {
    internal var start: JSONValue? { value.map { .string($0.rawValue) } }
    internal var edit: FieldEdit { .pick(swatches.map(\.hue.rawValue)) }

    /// The swatches it draws, as the crate's `ColourField::swatches`: each hue's palette slot and the hue, `palette`'s known hues, else all twelve.
    internal var swatches: [(slot: Int, hue: SeriesHue)] {
        (palette ?? SeriesHue.all).compactMap { h in SeriesHue.all.firstIndex(of: h).map { (slot: $0, hue: h) } }
    }
}

/// A colour picked from swatches of the theme's series hues; it sends the hue's name.
internal struct ColourRow: View {
    @Environment(\.look) private var look
    @Environment(\.behaved) private var behaved
    @Environment(\.edit) private var edit
    internal let field: ColourField
    @Binding internal var edits: [String: JSONValue]

    private var now: String? {
        edits[field.name]?.string ?? (behaved.set.contains(field.name) ? behaved.state[field.name]?.json.string : nil) ?? field.value?.rawValue
    }

    internal var body: some View {
        let palette = look.palette
        let current = now.map(JSONValue.string)
        let changed = field.isChanged(current)
        let def = field.defaultNote(current)
        let warn = changed && field.error == nil
        VStack(alignment: .leading, spacing: Scale.pad) {
            FieldBadgeRow(badge: field.badge) {
                Text(field.label ?? field.name).ui(Scale.cell, .regular, look).foregroundStyle(palette.mute)
            }
            if let error = field.error {
                Text(error).ui(Scale.count, .regular, look).foregroundStyle(palette.red)
            } else if let def {
                Text(def).ui(Scale.count, .regular, look).foregroundStyle(palette.amber)
            }
            HStack(spacing: 0) {
                ForEach(field.swatches, id: \.slot) { s in
                    let on = now == s.hue.rawValue
                    Button { set(s.hue.rawValue) } label: {
                        Circle().fill(palette.series(s.slot)).frame(width: Scale.icon, height: Scale.icon)
                            .overlay { if on { Circle().strokeBorder(warn ? palette.amber : palette.foreground, lineWidth: Token.ring) } }
                            .frame(minWidth: 44, minHeight: 44)
                    }
                    .buttonStyle(.plain).accessibilityLabel(s.hue.rawValue).accessibilityAddTraits(on ? .isSelected : [])
                }
            }
            .accessibilityElement(children: .contain).accessibilityLabel(field.label ?? field.name)
            .accessibilityHint(changed ? (def ?? fieldWord("changed")) : "")
        }
        .disabled(behaved.view.disabled.contains(field.name))
    }

    private func set(_ hue: String) {
        edits[field.name] = .string(hue)
        edit([field.name: Lit(.string(hue))])
    }
}
