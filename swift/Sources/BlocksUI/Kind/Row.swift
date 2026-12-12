import Blocks
import SwiftUI

internal struct RowBlock: View {
    @Environment(\.look) private var look
    @Environment(\.pillRows) private var pills
    @Environment(\.behaved) private var behaved
    @Environment(\.route) private var route
    @Environment(\.commandRow) private var commandRow
    @State private var open: Bool?
    private let fire = Fire()
    internal let block: Row

    private var rounds: [Round] { block.rounds ?? [] }
    private var unfolded: Bool { !rounds.isEmpty && (open ?? (rounds.last?.state == .needs)) }

    internal var body: some View {
        Group {
            if !rounds.isEmpty {
                VStack(alignment: .leading, spacing: 0) {
                    HStack(spacing: 0) {
                        Button {
                            open = !unfolded
                        } label: {
                            line(more: false)
                        }
                        .buttonStyle(.plain).pointer()
                        more
                    }
                    if unfolded { RoundsView(rounds: rounds) }
                }
            } else if block.tap == nil {
                line(more: true)
            } else {
                let here = block.tap?.sheet != nil && block.tap?.sheet == route.detail
                let source = Source(tap: block.tap, confirm: Confirmation(nil, label: nil, destructive: block.style?.rawValue == "destructive"))
                HStack(spacing: 0) {
                    ActButton(source: source) { line(more: false) }
                    more
                }
                .overlay(alignment: .leading) { if here { look.palette.link.frame(width: Scale.mark) } }
                .accessibilityAddTraits(here ? .isSelected : [])
                .modifier(CommandOption(id: source.confirm == nil ? block.id : nil) { fire(source) })
            }
        }
        .accessibilityAddTraits(block.current == true ? .isSelected : [])
        .modifier(BlockActs(menu: block.menu ?? [], swipe: block.swipe ?? [], peek: block))
    }

    private var more: some View {
        MenuButton(name: "menu", said: More.said(block.title), acts: block.menu ?? []) { More(title: block.title) }
    }

    private func line(more drawn: Bool) -> some View {
        let palette = look.palette
        let subtitle: (text: Shown, ink: Color?, runs: [HitRun]?)? =
            switch unfolded ? nil : block.subtitle {
            case .string(let text): (.string(text), nil, nil)
            case .label(let label): (label.text, palette.tone(label.tone?.rawValue), label.hitRuns)
            case nil: nil
            }
        let style = block.style?.rawValue
        return HStack(spacing: 10) {
            if let tick = block.tick { RowTickBox(tick: tick, title: block.title ?? "") }
            if let figure = block.figure { Figure(figure: figure, seed: block.id ?? block.title ?? "") }
            VStack(alignment: .leading, spacing: 2) {
                if let title = block.title {
                    let keyed = block.key.map { Text("\(Text($0).foregroundStyle(palette.mute)) \(title)") }
                    (keyed ?? Text(title)).ui(15, commandRow != nil && commandRow == block.id ? .semibold : .medium, look).lineLimit(1)
                    .foregroundStyle(
                        style == "destructive" ? palette.red : style == "link" ? palette.link : palette.foreground)
                }
                if let subtitle {
                    Group {
                        if let runs = subtitle.runs { Text(runs, ink: subtitle.ink ?? palette.foreground) } else {
                            RelativeValue { subtitle.text.text(at: $0, behaved.view.values) }
                        }
                    }
                    .ui(12, .regular, look).foregroundStyle(subtitle.ink ?? palette.mute).lineLimit(subtitle.runs == nil ? 1 : 2)
                }
                if let badges = block.badges, !badges.isEmpty { PillList(badges: badges).padding(.top, Scale.pad) }
                if let bar = block.bar { RowBar(bar: bar).padding(.top, Scale.pad) }
            }
            Spacer(minLength: 4)
            if let badge = block.badge { Pill(badge: badge) }
            if let value = block.value { RelativeValue { value.text(at: $0, behaved.view.values) }.ui(13, .regular, look).foregroundStyle(palette.mute) }
            if let button = block.button { RowButton(button: button) }
            if drawn { more }
            trailing
        }
        .padding(.leading, CGFloat(block.indent ?? 0) * 18).padding(.horizontal, 12).frame(minHeight: 44)
        .background(block.current == true ? palette.line : .clear, in: pills ? AnyShape(Capsule()) : AnyShape(Rectangle()))
        .contentShape(.rect)
        .overlay(alignment: .leading) {
            if block.changed == true {
                RoundedRectangle(cornerRadius: look.radius(2)).fill(palette.lead).frame(width: 3).padding(.vertical, 10)
            }
        }
        .modifier(Lifted(lifted: block.lifted == true))
    }

    @ViewBuilder private var trailing: some View {
        if block.handle == true {
            Image(systemName: "line.3.horizontal").font(.system(size: 15, weight: .semibold))
                .foregroundStyle(look.palette.mute).accessibilityLabel("Reorder")
        } else if !rounds.isEmpty || (block.tap != nil && block.accessory != Accessory.none) {
            Image(systemName: unfolded ? "chevron.down" : "chevron.right").font(.system(size: 11, weight: .bold))
                .foregroundStyle(look.palette.mute)
        }
    }
}

internal struct Figure: View {
    @Environment(\.look) private var look
    @Environment(\.appBlocks) private var appBlocks
    @Environment(\.figureColumn) private var column
    internal let figure: Blocks.Figure
    internal var seed = ""

    internal var body: some View {
        let palette = look.palette
        if let draw = appBlocks?.figure, let json = try? JSONValue(figure) {
            draw(json)
        } else if figure.avatars?.isEmpty == false {
            Faces(figure: figure, size: Scale.faces.row, key: seed).frame(width: column, alignment: .leading)
        } else if look.terminal, figure.icon == nil, figure.avatar == nil, TermGlyph.draws(figure.state?.rawValue) {
            TermGlyph(state: figure.state?.rawValue ?? "", seed: seed).frame(minWidth: Scale.avatar)
        } else if let icon = figure.icon {
            Image(systemName: blocksIconSymbols[icon] ?? icon).font(.system(size: 14, weight: .semibold)).foregroundStyle(palette.link).frame(width: 28)
        } else if let avatar = figure.avatar {
            Text(avatar.prefix(2).uppercased()).ui(12, .bold, look).frame(width: 28, height: 28)
                .background(palette.edge.opacity(0.5), in: .circle)
        } else {
            Circle().fill(palette.tone(figure.state?.rawValue) ?? palette.mute).frame(width: 10, height: 10).frame(width: 28)
        }
    }
}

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
        ActButton(source: Source(button)) {
            Text(button.label).ui(13, .semibold, look).padding(.horizontal, 12).frame(minHeight: 30).tinted(look, tint)
        }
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
