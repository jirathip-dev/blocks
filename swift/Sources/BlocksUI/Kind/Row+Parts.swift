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
    internal let button: Act

    internal var body: some View {
        let tint = look.palette.tone(button.tone?.rawValue) ?? look.palette.link
        let label = button.icon.map { icon in blocksIconSymbols[icon].map { Text(Image(systemName: $0)) } ?? Text(icon) }
        ActButton(source: Source(button)) {
            (label ?? Text(button.label)).ui(13, .semibold, look).padding(.horizontal, 12).frame(minHeight: 30).tinted(look, tint)
                .frame(minHeight: 44).contentShape(.rect)
        }
        .accessibilityLabel(button.label)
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
