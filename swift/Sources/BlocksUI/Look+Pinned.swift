import Blocks
import Foundation

/// A pinned theme's resolved JSON that does not hold the scheme asked for.
public struct PinnedThemeError: Error, Equatable, Sendable {
    public let mode: String
}

private struct Resolved: Decodable {
    struct Mode: Decodable {
        let tokens: [String: String]
        let tones: [String: String]?
    }

    let schemes: [String: Mode]
    let style: Style
    let text: String?
}

extension Look {
    /// The look of a pinned theme, from the JSON `blocks theme write` writes: its light or dark scheme, its style, its tile radius and its text family.
    public init(pinned json: Data, dark: Bool, still: Bool = false) throws {
        let theme = try JSONDecoder().decode(Resolved.self, from: json)
        let mode = dark ? "dark" : "light"
        guard let scheme = theme.schemes[mode],
            let palette = Palette(tokens: scheme.tokens, dark: dark, tones: scheme.tones ?? [:])
        else {
            throw PinnedThemeError(mode: mode)
        }
        var tiles = Tiles.default
        tiles.radius = theme.style.radius * Tiles.unit
        self.init(palette: palette, style: theme.style, still: still, tiles: tiles)
        family = theme.text
    }
}
