import Blocks
import SwiftUI

extension Palette {
    internal func feed(_ tone: Tone?) -> Color {
        switch tone {
        case .ok?, .working?, .done?: green
        case .warn?, .needs?: amber
        case .bad?, .fail?: red
        case .info?: link
        case .accent?: lead
        default: mute
        }
    }
}

internal struct FeedRail: Shape {
    internal func path(in rect: CGRect) -> Path {
        Path { path in
            path.move(to: CGPoint(x: rect.midX, y: rect.minY))
            path.addLine(to: CGPoint(x: rect.midX, y: rect.maxY))
        }
    }
}

/// An entry's node on the rail: a tone dot (a hollow ring when muted, a halo while working), or its icon in a ringed circle.
internal struct FeedNode: View {
    @Environment(\.look) private var look
    @Environment(\.accessibilityReduceMotion) private var reduce
    @State private var pulse = false
    internal let tone: Tone?
    internal let icon: String?

    internal static let line = Token.s4 + Scale.pad
    internal static func rail(_ compact: Bool) -> CGFloat { compact ? Token.s4 : Scale.icon }

    internal var body: some View {
        let palette = look.palette
        let tint = palette.feed(tone)
        Group {
            if let icon {
                Image(systemName: blocksIconSymbols[icon] ?? icon).font(.system(size: Scale.count, weight: .semibold))
                    .foregroundStyle(tint)
                    .frame(width: Token.stat, height: Token.stat)
                    .background(palette.card, in: .circle)
                    .overlay(Circle().strokeBorder(tint, lineWidth: Token.ring))
            } else if tone == nil || tone == .mute || tone == .idle {
                Circle().fill(palette.background).overlay(Circle().strokeBorder(palette.mute, lineWidth: Token.ring))
                    .frame(width: Token.s2 + Token.ring, height: Token.s2 + Token.ring)
            } else {
                Circle().fill(tint).frame(width: Token.s2 + Token.ring, height: Token.s2 + Token.ring)
                    .overlay {
                        if tone == .working {
                            Circle().strokeBorder(tint, lineWidth: Token.ring).padding(-Token.s2 / 2).opacity(pulse ? Scale.blink : 1)
                        }
                    }
            }
        }
        .background(Circle().fill(palette.background).padding(-Scale.mark))
        .accessibilityHidden(true)
        .onAppear {
            guard tone == .working, !reduce, !look.still else { return }
            withAnimation(.easeInOut(duration: Scale.settled).repeatForever()) { pulse = true }
        }
    }
}

internal struct FeedActorLine: View {
    @Environment(\.look) private var look
    internal let actor: RowActor
    internal let compact: Bool

    internal var body: some View {
        HStack(spacing: Scale.gap) {
            if !compact {
                if let icon = actor.icon {
                    Image(systemName: blocksIconSymbols[icon] ?? icon).font(.system(size: Scale.count, weight: .semibold))
                        .foregroundStyle(look.palette.mute).frame(width: Token.s4 + Scale.pad, height: Token.s4 + Scale.pad)
                        .accessibilityHidden(true)
                } else {
                    FaceCircle(name: actor.name, image: actor.avatar, size: Token.s4 + Scale.pad).accessibilityHidden(true)
                }
            }
            Text(actor.name).ui(Scale.cell, .bold, look).foregroundStyle(look.palette.foreground).lineLimit(1)
        }
    }
}
