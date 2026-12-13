import Blocks
import SwiftUI

extension View {
    internal func surface(
        _ look: Look, radius: CGFloat = 22, interactive: Bool = false, floating: Bool = false, stripe: Color? = nil,
        wash: Color? = nil, current: Bool = false
    ) -> some View {
        finished(.ground(.surface, radius: Surfaced.corner(look, radius, floating: floating), tint: wash ?? stripe)) {
            $0.modifier(
                Surfaced(
                    look: look, radius: radius, interactive: interactive, floating: floating, stripe: stripe, wash: wash,
                    current: current))
        }
        .modifier(Settled(look: look, still: interactive))
    }

    /// Floating chrome (a pill, a tab bar, a sheet) in glass when the look's surface is glass; else the view as it is.
    @ViewBuilder internal func floating(_ look: Look, radius: CGFloat = 22, pad: CGFloat = 0) -> some View {
        if look.style.surface == .glass { padding(pad).surface(look, radius: radius, floating: true) } else { self }
    }

    /// Subtle nested inset container for `Section.frame == .inset`.
    internal func insetFrame(_ look: Look) -> some View {
        let palette = look.palette
        let inner = look.square ? 0 : look.radius(Token.s2)
        let corner = look.square ? 0 : min(inner * 1.333, inner + Scale.pad)
        let bg = palette.dark ? palette.card.opacity(0.58) : palette.foreground.opacity(0.032)
        return padding(.horizontal, Token.s4).padding(.vertical, Token.s2 + Scale.pad)
            .background(bg, in: .rect(cornerRadius: corner))
            .overlay(RoundedRectangle(cornerRadius: corner).strokeBorder(palette.edge, lineWidth: 1))
    }

    /// Subtle centered empty-state backdrop container for lists and tables.
    internal func emptyFrame(_ look: Look) -> some View {
        let palette = look.palette
        let corner = look.square ? 0 : look.radius(Token.s2)
        let bg = palette.dark ? palette.card.opacity(0.50) : palette.foreground.opacity(0.025)
        return finished(.ground(.surface, radius: corner)) {
            $0.padding(.horizontal, Token.s4).padding(.vertical, Token.s4 * 2)
                .background(bg, in: .rect(cornerRadius: corner))
                .overlay(RoundedRectangle(cornerRadius: corner).strokeBorder(palette.line, lineWidth: 1))
        }
    }
}

private struct Settled: ViewModifier {
    let look: Look
    let still: Bool

    @ViewBuilder func body(content: Content) -> some View {
        if let tiles = look.tiles, !still { content.modifier(Settles(tiles: tiles)) } else { content }
    }
}

internal struct Surfaced: ViewModifier {
    @Environment(\.accessibilityReduceTransparency) private var opaque
    internal let look: Look
    internal let radius: CGFloat
    internal let interactive: Bool
    internal var floating = false
    internal let stripe: Color?
    internal let wash: Color?
    internal var current = false

    internal static func tiled(_ look: Look, floating: Bool) -> Tiles? {
        floating && look.style.surface == .glass ? nil : look.tiles
    }

    internal static func corner(_ look: Look, _ radius: CGFloat, floating: Bool = false) -> CGFloat {
        if let tiles = tiled(look, floating: floating) { return tiles.radius }
        switch look.style.surface {
        case .dashed: return 0
        case .solid: return radius * 0.6
        default: return radius
        }
    }

    @ViewBuilder internal func body(content: Content) -> some View {
        let palette = look.palette
        let corner = Self.corner(look, radius, floating: floating)
        if current, look.style.current == .fill {
            content
                .background(palette.edge, in: .rect(cornerRadius: corner))
                .overlay(RoundedRectangle(cornerRadius: corner).strokeBorder(palette.edge, lineWidth: 1))
        } else {
            let base = Group {
                if let tiles = Self.tiled(look, floating: floating) {
                    content
                        .background((wash ?? .clear).opacity(0.08), in: .rect(cornerRadius: tiles.radius))
                        .background(palette.card, in: .rect(cornerRadius: tiles.radius))
                        .overlay(
                            RoundedRectangle(cornerRadius: tiles.radius).strokeBorder(
                                wash ?? palette.edge, lineWidth: 1))
                } else {
                    surfaced(content, palette)
                }
            }
            if current {
                base
                    .overlay(alignment: .leading) { Rectangle().fill(palette.lead).frame(width: Scale.mark) }
                    .clipShape(.rect(cornerRadius: corner))
                    .overlay(RoundedRectangle(cornerRadius: corner).strokeBorder(palette.lead, lineWidth: 1))
            } else {
                base.overlay(alignment: .leading) {
                    if let stripe, wash == nil, look.style.surface == .glass {
                        RoundedRectangle(cornerRadius: look.radius(2)).fill(stripe).frame(width: 3).padding(.vertical, 16)
                    }
                }
            }
        }
    }

    @ViewBuilder private func surfaced(_ content: Content, _ palette: Palette) -> some View {
        switch look.style.surface {
        case .dashed:
            content
                .background((wash ?? .clear).opacity(0.08))
                .background(palette.card.opacity(0.6))
                .overlay(Rectangle().strokeBorder(wash ?? palette.edge, style: StrokeStyle(lineWidth: 1, dash: [3, 2])))
        case .solid:
            content
                .background((wash ?? .clear).opacity(0.08), in: .rect(cornerRadius: radius * 0.6))
                .background(palette.card, in: .rect(cornerRadius: radius * 0.6))
                .overlay(RoundedRectangle(cornerRadius: radius * 0.6).strokeBorder(wash ?? palette.edge, lineWidth: 1.5))
        case .glass where opaque || look.opaque:
            content
                .background((wash ?? .clear).opacity(0.08), in: .rect(cornerRadius: radius))
                .background(palette.card, in: .rect(cornerRadius: radius))
                .overlay(RoundedRectangle(cornerRadius: radius).strokeBorder(wash ?? palette.edge, lineWidth: 1))
        case _ where look.still:
            content
                .background((wash ?? .clear).opacity(0.08), in: .rect(cornerRadius: radius))
                .background(stillGlass(palette))
                .overlay {
                    if let wash {
                        RoundedRectangle(cornerRadius: radius).strokeBorder(wash, lineWidth: 1)
                    } else {
                        stillRim(palette)
                    }
                }
        default:
            content
                .background((wash ?? .clear).opacity(0.08), in: .rect(cornerRadius: radius))
                .glassEffect(interactive ? .regular.interactive() : .regular, in: .rect(cornerRadius: radius))
                .overlay { if let wash { RoundedRectangle(cornerRadius: radius).strokeBorder(wash, lineWidth: 1) } }
        }
    }

    private func stillGlass(_ palette: Palette) -> some View {
        RoundedRectangle(cornerRadius: radius)
            .fill(palette.dark ? Color.white.opacity(0.09) : Color.white.opacity(0.62))
            .shadow(color: .black.opacity(palette.dark ? 0.35 : 0.10), radius: 10, y: 4)
    }

    private func stillRim(_ palette: Palette) -> some View {
        let rim = [Color.white.opacity(palette.dark ? 0.28 : 0.9), .white.opacity(0.04)]
        return RoundedRectangle(cornerRadius: radius).strokeBorder(
            LinearGradient(colors: rim, startPoint: .topLeading, endPoint: .bottomTrailing), lineWidth: 1)
    }
}
