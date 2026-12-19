import Blocks
import SwiftUI

extension Palette {
    /// A swatch's colour: what a scheme token such as `--bg` names in this palette, or a `#rrggbb` hex; nil for neither.
    internal func swatch(_ name: String) -> Color? {
        let named: [String: Color] = [
            "--bg": background, "--card": card, "--edge": edge, "--line": line, "--scrim": scrim, "--fg": foreground,
            "--mute": mute, "--l": lead, "--link": link, "--g": green, "--a": amber, "--r": red, "--p": purple, "--c": cyan,
        ]
        let syntax: [String: SyntaxRole] = ["--fk-p": .keyword, "--fk-g": .string, "--fk-a": .number, "--fk-c": .type]
        return named[name] ?? syntax[name].flatMap { self.syntax[$0] } ?? Optional(name).flatMap(Color.hex)
    }
}

extension Blocks.Swatch {
    /// The chip's accessible name, as the crate's `Swatch::said`: the token and its value ("--bg, #161618"), the token alone, or the hex.
    internal var said: String {
        let c = colour.trimmingCharacters(in: .whitespaces)
        let v = value?.trimmingCharacters(in: .whitespaces) ?? ""
        return c.hasPrefix("--") && !v.isEmpty ? "\(c), \(v)" : c
    }
}

/// A figure's colour sample: a 28 pt chip filled with its token or hex and ringed 1 pt in `--edge`, read as `said`.
internal struct SwatchChip: View {
    @Environment(\.look) private var look
    internal let swatch: Blocks.Swatch

    internal var body: some View {
        let c = swatch.colour.trimmingCharacters(in: .whitespaces)
        let shape = RoundedRectangle(cornerRadius: look.radius(Scale.cell))
        shape.fill(look.palette.swatch(c) ?? .clear)
            .overlay { shape.strokeBorder(look.palette.edge, lineWidth: 1) }
            .frame(width: Scale.faces.head, height: Scale.faces.head)
            .accessibilityElement()
            .accessibilityLabel(swatch.said)
            .accessibilityAddTraits(.isImage)
    }
}
