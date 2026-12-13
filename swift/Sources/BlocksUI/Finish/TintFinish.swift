import Blocks
import SwiftUI

extension Look {
    internal func tint<T>(_ plain: T, outline: T) -> T { style.fills == .outline ? outline : plain }
}

extension View {
    internal func chip(_ look: Look, floating: Bool = false) -> some View {
        finished(.ground(.tint, radius: look.pillCorner)) {
            if look.style.fills == .outline {
                $0
            } else {
                $0.surface(look, radius: FinishPart.pill, interactive: true, floating: floating)
            }
        }
    }

    internal func tinted(_ look: Look, _ tint: Color, rim: Bool = false) -> some View {
        finished(.ground(.tint, radius: look.pillCorner, tint: tint)) {
            let solid = look.style.fills == .solid
            $0.foregroundStyle(solid ? look.palette.background : tint)
                .background(look.tint(tint.opacity(solid ? 1 : 0.16), outline: Color.clear), in: look.pill)
                .overlay { if rim && look.style.fills == .outline { look.pill.stroke(tint, lineWidth: 1) } }
        }
    }
}

/// A tinted rounded-square icon tile (or bare icon when `bare` is true), deriving radius and fill from the look.
internal struct IconTile: View {
    @Environment(\.look) private var look
    @Environment(\.pictureBundle) private var bundle
    internal let icon: String
    internal let tone: Tone?
    internal var bare = false
    internal var boxSize: CGFloat = Scale.avatar
    internal var iconSize: CGFloat = Scale.glyph
    internal var emptyTile = false

    internal init(
        icon: String, tone: Tone? = nil, bare: Bool = false, boxSize: CGFloat = Scale.avatar,
        iconSize: CGFloat = Scale.glyph, emptyTile: Bool = false
    ) {
        self.icon = icon
        self.tone = tone
        self.bare = bare
        self.boxSize = boxSize
        self.iconSize = iconSize
        self.emptyTile = emptyTile
    }

    internal init?(figure: Blocks.Figure, boxSize: CGFloat = Scale.avatar, iconSize: CGFloat = Scale.glyph) {
        if let avatars = figure.avatars, !avatars.isEmpty { return nil }
        if let av = figure.avatar?.trimmingCharacters(in: .whitespacesAndNewlines), !av.isEmpty { return nil }
        guard let raw = figure.icon?.trimmingCharacters(in: .whitespacesAndNewlines), !raw.isEmpty else { return nil }
        let bare: Bool
        let resolved: Tone?
        switch figure.tile {
        case .bool(false):
            bare = true
            resolved = figure.state
        case .tone(let override):
            bare = false
            resolved = override
        default:
            bare = false
            resolved = figure.state
        }
        self.init(icon: raw, tone: resolved, bare: bare, boxSize: boxSize, iconSize: iconSize)
    }

    private func tintColor(_ palette: Palette) -> Color? {
        switch tone?.rawValue {
        case "ok", "working": palette.green
        case "warn", "needs": palette.amber
        case "bad", "fail": palette.red
        case "info": palette.cyan
        case "accent", "done": palette.lead
        default: nil
        }
    }

    internal var body: some View {
        let palette = look.palette
        let tint = tintColor(palette)
        let solid = !bare && look.style.fills == .solid
        let outline = !bare && look.style.fills == .outline
        let ink = solid ? palette.background : (tint ?? palette.mute)
        let base = look.square ? 0 : look.radius(Token.s2)
        let corner = look.square ? 0 : (emptyTile || look.style.corners == .one ? base : base * 0.67)
        let side = bare ? Scale.icon : boxSize
        let bg: Color =
            bare ? .clear
            : solid ? (tint ?? palette.foreground)
            : outline ? .clear
            : (tint?.opacity(0.14) ?? palette.foreground.opacity(palette.dark ? 0.10 : 0.06))
        let bd: Color =
            bare ? .clear
            : solid ? (tint ?? palette.foreground)
            : outline ? (tint ?? palette.edge)
            : (tint?.opacity(0.22) ?? palette.foreground.opacity(palette.dark ? 0.14 : 0.09))
        glyph(ink)
            .frame(width: side, height: side)
            .clipped()
            .background(bg, in: .rect(cornerRadius: corner))
            .overlay {
                if !bare {
                    RoundedRectangle(cornerRadius: corner).strokeBorder(bd, lineWidth: 1)
                }
            }
            .accessibilityHidden(true)
    }

    @ViewBuilder private func glyph(_ ink: Color) -> some View {
        if Picture.isImage(icon, in: bundle) {
            Picture(src: icon, alt: nil).frame(width: iconSize, height: iconSize)
        } else if let symbol = blocksIconSymbols[icon] {
            Image(systemName: symbol).font(.system(size: iconSize, weight: .medium)).foregroundStyle(ink)
        } else if icon.contains(".") && icon.unicodeScalars.allSatisfy(\.isASCII) {
            Image(systemName: icon).font(.system(size: iconSize, weight: .medium)).foregroundStyle(ink)
        } else {
            let isWord = icon.count > 1 && icon.allSatisfy { $0.isASCII && ($0.isLetter || $0.isNumber || $0 == "-" || $0 == "_") }
            Text(isWord ? "•" : icon).ui(iconSize, .medium, look).foregroundStyle(ink)
        }
    }
}

