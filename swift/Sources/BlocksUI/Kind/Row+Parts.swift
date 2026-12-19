import Blocks
import SwiftUI

internal struct RowBar: View {
    @Environment(\.look) private var look
    internal let bar: Bar

    internal var body: some View {
        let palette = look.palette
        let value = min(Int(bar.value), 100)
        let tone = value == 0 ? nil : palette.tone(bar.tone?.rawValue)
        GeometryReader { size in
            let fill = size.size.width * CGFloat(value) / 100
            ZStack(alignment: .leading) {
                Rectangle().fill(palette.line)
                Rectangle().fill(palette.lead).frame(width: fill)
                if let tone {
                    Rectangle().fill(tone).frame(width: Scale.mark, height: Token.s2).offset(x: max(fill - Scale.mark, 0))
                }
            }
        }
        .frame(height: Scale.pad)
        .animation(look.motion == 0 ? nil : eased(look.easing, (look.tiles ?? .default).enter * look.motion), value: value)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(bar.label)
        .accessibilityValue(bar.sub.map { "\(value)%, \($0)" } ?? "\(value)%")
    }
}

internal struct RowButton: View {
    @Environment(\.look) private var look
    @Environment(\.buttonJoined) private var joined
    internal let button: Act

    internal var body: some View {
        let palette = look.palette
        let active = button.pressed == true
        let tint = palette.tone(button.tone?.rawValue) ?? palette.link
        let iconOnly = button.icon != nil
        let label = button.icon.map { icon in blocksIconSymbols[icon].map { Text(Image(systemName: $0)) } ?? Text(icon) }
        let kbdTone: KbdTone = button.bad ? .destructive : .plain
        ActButton(source: Source(button)) {
            let body = HStack(spacing: Scale.pad) {
                (label ?? Text(button.label)).ui(Token.fs, .semibold, look)
                if !iconOnly, let kbd = button.kbd, !kbd.isEmpty {
                    KbdCaps(keys: kbd, tone: kbdTone)
                }
            }
            .padding(.horizontal, Scale.meta)
            if joined {
                body
                    .foregroundStyle(active ? palette.foreground : tint)
                    .frame(minHeight: 44)
                    .background(active ? palette.edge : .clear)
                    .contentShape(.rect)
            } else if active {
                body
                    .foregroundStyle(palette.foreground)
                    .frame(minHeight: Scale.avatar)
                    .background(palette.edge, in: look.pill)
                    .frame(minHeight: 44).contentShape(.rect)
            } else {
                body.frame(minHeight: Scale.avatar).tinted(look, tint)
                    .frame(minHeight: 44).contentShape(.rect)
            }
        }
        .accessibilityLabel(button.label)
        .accessibilityHint(Kbd.hint(button.kbd))
        .accessibilityAddTraits(active ? .isSelected : [])
    }
}

internal struct Lifted: ViewModifier {
    @Environment(\.look) private var look
    internal let lifted: Bool

    @ViewBuilder internal func body(content: Content) -> some View {
        if lifted {
            content.background(look.palette.background, in: .rect(cornerRadius: look.radius(12)))
                .shadow(color: .black.opacity(0.4), radius: 12, y: 8).scaleEffect(1.02).offset(y: -6).zIndex(1)
        } else {
            content
        }
    }
}

extension Row {
    /// The tap a row runs: a muted row's own, else its `tap`.
    internal var own: Tap? { muted.map(\.tap) ?? tap }
}
