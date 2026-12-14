import Blocks
import SwiftUI

extension EnvironmentValues {
    @Entry internal var buttonJoined = false
}

internal struct CardButton: View {
    @Environment(\.look) private var look
    @Environment(\.buttonJoined) private var envJoined
    @Environment(\.behaved) private var behaved
    @Environment(\.fixedNow) private var fixedNow
    internal let title: String
    internal var primary = false
    internal var tint: Color?
    internal var compact = false
    internal var icon: String?
    internal var kbd: [String]?
    internal var pressed: Bool?
    internal var chevron = false
    internal var joined = false
    internal var count: Shown?

    internal var body: some View {
        let palette = look.palette
        let active = pressed == true
        let isJoined = joined || envJoined
        let tint = tint ?? palette.link
        let solid = look.style.fills == .solid
        let pill = look.style.buttons == .pill
        let (ink, fill): (Color, Color) =
            if active && !primary {
                (palette.foreground, palette.edge)
            } else if look.style.buttons != .plain {
                (primary ? palette.background : tint, primary ? tint : .clear)
            } else {
                (
                    solid ? palette.background : tint,
                    solid ? tint : tint.opacity(look.tint(0.12, outline: 0))
                )
            }
        let kbdTone: KbdTone = primary && look.style.buttons != .plain ? .primary : (self.tint == palette.red ? .destructive : .plain)
        let content = HStack(spacing: Scale.gap) {
            if let icon {
                Image(systemName: blocksIconSymbols[icon] ?? icon)
                    .font(.system(size: Scale.cell, weight: .medium))
                    .accessibilityHidden(true)
            }
            LookText(.button, title, Scale.title, primary || active ? .semibold : .regular)
                .lineLimit(compact ? 1 : nil)
            if let count {
                RelativeValue { count.text(at: $0, behaved.view.values) }.ui(Scale.count, .medium, look).monospacedDigit()
                    .foregroundStyle(palette.mute)
            }
            if let kbd, !kbd.isEmpty {
                KbdCaps(keys: kbd, tone: kbdTone)
            }
            if chevron {
                Image(systemName: "chevron.down")
                    .font(.system(size: Scale.meta, weight: .medium))
                    .accessibilityHidden(true)
            }
        }
        .padding(.horizontal, Scale.cell).frame(minHeight: isJoined ? 44 : look.controlHeight)
        .frame(maxWidth: compact || isJoined ? nil : .infinity)
        Group {
            if isJoined {
                content.foregroundStyle(ink).background(fill)
            } else {
                content.finished(.ground(.button, radius: pill ? FinishPart.pill : look.pillCorner, tint: self.tint, variant: primary ? .primary : nil)) {
                    $0.foregroundStyle(ink).background(fill, in: pill ? AnyShape(Capsule()) : look.pill)
                }
            }
        }
        .contentShape(.rect)
        .accessibilityLabel(title)
        .accessibilityValue(count?.text(at: fixedNow.orNow, behaved.view.values) ?? "")
        .accessibilityHint(Kbd.hint(kbd))
        .accessibilityAddTraits(active ? .isSelected : [])
    }
}

internal struct SplitChevron: View {
    @Environment(\.look) private var look
    internal var primary = false
    internal var tint: Color?

    internal var body: some View {
        let palette = look.palette
        let tint = tint ?? palette.link
        let solid = look.style.fills == .solid
        let (ink, fill): (Color, Color) =
            look.style.buttons != .plain
            ? (primary ? palette.background : tint, primary ? tint : .clear)
            : (
                solid ? palette.background : tint,
                solid ? tint : tint.opacity(look.tint(0.12, outline: 0))
            )
        Image(systemName: "chevron.down")
            .font(.system(size: Scale.meta, weight: .semibold))
            .foregroundStyle(ink)
            .frame(minWidth: 44, minHeight: 44)
            .background(fill)
            .contentShape(.rect)
    }
}

internal struct SplitDivider: View {
    @Environment(\.look) private var look
    internal var primary = false

    internal var body: some View {
        Rectangle()
            .fill(primary && look.style.buttons != .plain ? look.palette.background.opacity(Token.wash) : look.palette.edge)
            .frame(width: 1)
    }
}

internal struct JoinedGroup<Content: View>: View {
    @Environment(\.look) private var look
    internal var label: String?
    @ViewBuilder internal let content: () -> Content

    internal var body: some View {
        let pill = look.style.buttons == .pill && !look.square
        let radius = pill ? FinishPart.pill : look.pillCorner
        let shape = RoundedRectangle(cornerRadius: radius)
        HStack(spacing: 0) {
            content()
        }
        .fixedSize(horizontal: true, vertical: true)
        .environment(\.buttonJoined, true)
        .clipShape(shape)
        .overlay { shape.strokeBorder(look.palette.edge, lineWidth: 1) }
        .accessibilityElement(children: .contain)
        .accessibilityLabel(label ?? "")
    }
}

extension View {
    internal func plainButton(radius: CGFloat) -> some View {
        finished(.ground(.button, radius: radius)) { $0 }
    }
}
