import Blocks
import SwiftUI

extension Blocks.EmptyState {
    internal var title: String {
        switch self {
        case .string(let text): text
        case .richEmpty(let rich): rich.title
        }
    }
}

/// A block's empty state in the shared centered framing: upgraded plain text or structured icon tile + copy + CTA.
internal struct EmptyText: View {
    @Environment(\.look) private var look
    @Environment(\.onSurface) private var onSurface
    internal let state: Blocks.EmptyState
    internal var framed = true

    internal init(text: String) {
        self.state = .string(text)
    }

    internal init(state: Blocks.EmptyState, framed: Bool = true) {
        self.state = state
        self.framed = framed
    }

    internal var body: some View {
        Group {
            switch state {
            case .string(let text):
                Text(text).ui(Token.fs, .regular, look).foregroundStyle(look.palette.mute)
                    .multilineTextAlignment(.center)
                    .fixedSize(horizontal: false, vertical: true)
                    .frame(maxWidth: .infinity)
            case .richEmpty(let rich):
                VStack(spacing: Token.s2) {
                    if let icon = rich.icon?.trimmingCharacters(in: .whitespacesAndNewlines), !icon.isEmpty {
                        IconTile(icon: icon, tone: rich.tone, boxSize: 44, iconSize: Scale.glyph + Scale.pad, emptyTile: true)
                    }
                    Text(rich.title).ui(Token.fs, .semibold, look).foregroundStyle(look.palette.foreground)
                        .multilineTextAlignment(.center)
                        .fixedSize(horizontal: false, vertical: true)
                    if let detail = rich.detail, !detail.isEmpty {
                        Text(detail).ui(Token.meta, .regular, look).foregroundStyle(look.palette.mute)
                            .multilineTextAlignment(.center)
                            .fixedSize(horizontal: false, vertical: true)
                    }
                    if let action = rich.action {
                        let primary = action.style != .plain && action.style != .destructive
                        let tint: Color? = action.style == .destructive ? look.palette.red : nil
                        ActButton(source: Source(action)) {
                            CardButton(title: action.label, primary: primary, tint: tint, compact: true)
                        }
                        .padding(.top, Scale.pad)
                    }
                }
                .frame(maxWidth: .infinity)
            }
        }
        .modifier(Framed(look: look, onSurface: onSurface, framed: framed))
    }
}

private struct Framed: ViewModifier {
    let look: Look
    let onSurface: Bool
    let framed: Bool

    @ViewBuilder func body(content: Content) -> some View {
        if !framed {
            content.frame(maxWidth: .infinity, minHeight: 44).padding(.horizontal, Token.s4).padding(.vertical, Token.s4 * 2)
        } else if onSurface {
            content.padding(.horizontal, Token.s2).padding(.vertical, Token.s2 + Scale.pad)
        } else {
            content.frame(minHeight: 44).emptyFrame(look)
        }
    }
}

extension EnvironmentValues {
    @Entry internal var onSurface = false
}

