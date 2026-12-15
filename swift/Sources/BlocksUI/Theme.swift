import Blocks
import SwiftUI

public struct Palette: Sendable, Equatable {
    public static let defaultDark = Palette(
        background: .hex(0x161616), card: .hex(0x1f1f1f), edge: .hex(0x3a3a3a), line: .hex(0x2a2a2a),
        foreground: .hex(0xececec), mute: .hex(0xa3a3a3), lead: .hex(0xd6d6d6), link: .hex(0xd6d6d6),
        green: .hex(0x769672), amber: .hex(0xc5a370), red: .hex(0xbb776e), purple: .hex(0xa295bb),
        cyan: .hex(0x6da1a5), dark: true, syntax: [.keyword: .hex(0xb8abce), .string: .hex(0x9bb996), .number: .hex(0xd1b184), .type: .hex(0x8ab9bc)]
    )
    public static let defaultLight = Palette(
        background: .hex(0xf6f6f6), card: .hex(0xffffff), edge: .hex(0xd0d0d0), line: .hex(0xe4e4e4),
        foreground: .hex(0x1c1c1c), mute: .hex(0x5e5e5e), lead: .hex(0x3d3d3d), link: .hex(0x3d3d3d),
        green: .hex(0x547850), amber: .hex(0x927236), red: .hex(0xa75953), purple: .hex(0x74678e),
        cyan: .hex(0x3c797d), dark: false, syntax: [.keyword: .hex(0x64597c), .string: .hex(0x456642), .number: .hex(0x775d2c), .type: .hex(0x31666a)]
    )

    public var background: Color
    public var card: Color
    public var edge: Color
    public var line: Color
    public var foreground: Color
    public var mute: Color
    public var lead: Color
    public var link: Color
    public var green: Color
    public var amber: Color
    public var red: Color
    public var purple: Color
    public var cyan: Color
    public var scrim: Color
    public var dark: Bool
    public var tones: [String: Color]
    public var syntax: [SyntaxRole: Color]

    /// An app's own colours, handed to BlocksUI; `syntax` is each code role's text colour, the role's hue when unset.
    public init(
        background: Color, card: Color, edge: Color, line: Color, foreground: Color, mute: Color, lead: Color,
        link: Color, green: Color, amber: Color, red: Color, purple: Color, cyan: Color, dark: Bool,
        scrim: Color? = nil, tones: [String: Color] = [:], syntax: [SyntaxRole: Color] = [:]
    ) {
        (self.background, self.card, self.edge, self.line, self.foreground, self.mute, self.lead) =
            (background, card, edge, line, foreground, mute, lead)
        (self.link, self.green, self.amber, self.red, self.purple, self.cyan, self.dark) =
            (link, green, amber, red, purple, cyan, dark)
        self.scrim = scrim ?? Color.hex(0x000000, alpha: dark ? 0.6 : 0.3)
        (self.tones, self.syntax) = (tones, syntax)
    }
}

extension Palette {
    /// A pack's scheme, from its `--bg`, `--fg`, … tokens; nil when one is missing or not `#rrggbb`.
    public init?(tokens: [String: String], dark: Bool, tones: [String: String] = [:]) {
        let keys = ["--bg", "--card", "--edge", "--line", "--fg", "--mute", "--l", "--link", "--g", "--a", "--r", "--p", "--c"]
        let colors = keys.compactMap { key in tokens[key].flatMap(Color.hex) }
        let extra = tones.compactMapValues(Color.hex)
        guard colors.count == keys.count, extra.count == tones.count else { return nil }
        self.init(
            background: colors[0], card: colors[1], edge: colors[2], line: colors[3], foreground: colors[4],
            mute: colors[5], lead: colors[6], link: colors[7], green: colors[8], amber: colors[9], red: colors[10],
            purple: colors[11], cyan: colors[12], dark: dark,
            scrim: tokens["--scrim"].flatMap(Color.hex), tones: extra,
            syntax: [.keyword: "--fk-p", .string: "--fk-g", .number: "--fk-a", .type: "--fk-c"].compactMapValues { tokens[$0].flatMap(Color.hex) }
        )
    }
}

extension Color {
    internal static func hex(_ value: UInt32, alpha: Double = 1) -> Color {
        Color(red: Double((value >> 16) & 0xff) / 255, green: Double((value >> 8) & 0xff) / 255, blue: Double(value & 0xff) / 255, opacity: alpha)
    }

    internal static func chip(_ chip: Blocks.Chip) -> Color? { chip.fill.map { hex($0.rgb) } }

    internal static func hex(_ token: String) -> Color? {
        guard token.hasPrefix("#") else { return nil }
        let body = token.dropFirst()
        if body.count == 6, let rgb = UInt32(body, radix: 16) { return hex(rgb) }
        if body.count == 8, let rgba = UInt32(body, radix: 16) { return hex(rgba >> 8, alpha: Double(rgba & 0xff) / 255) }
        return nil
    }
}

public struct Look: Sendable {
    public var palette: Palette
    public var style: Style
    public var still: Bool
    public var tiles: Tiles?
    public var family: String?
    /// The look's name, as a web page's `data-look` names it: `terminal` (or its older name `console`) draws box headers, a blinking cursor, ASCII status glyphs and a face for an avatar.
    public var name: String?
    public var opaque = false

    public init(palette: Palette = .defaultDark, style: Style = .bundled, still: Bool = false, tiles: Tiles? = .default) {
        (self.palette, self.style, self.still, self.tiles) = (palette, style, still, tiles)
    }
}

private struct LookKey: EnvironmentKey { fileprivate static let defaultValue = Look() }

extension EnvironmentValues {
    public var look: Look { get { self[LookKey.self] } set { self[LookKey.self] = newValue } }
}

extension Palette {
    internal func fleet(_ code: String?) -> Color? {
        switch code {
        case "l": lead
        case "p": purple
        case "c": cyan
        case "g": green
        case "a": amber
        default: nil
        }
    }

    internal func tone(_ name: String?) -> Color? {
        switch name {
        case "ok", "done": green
        case "warn", "needs": amber
        case "bad", "fail": red
        case "info": link
        case "working": cyan
        case "accent": lead
        case "mute", "idle": mute
        case let other?: tones[other]
        default: nil
        }
    }

    internal func series(_ index: Int) -> Color {
        let hexes = dark ? blocksSeriesDark : blocksSeriesLight
        return Color.hex(hexes[((index % hexes.count) + hexes.count) % hexes.count]) ?? lead
    }
}

internal enum Token {
    internal static let paper = Color.white
}
