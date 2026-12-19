import Blocks
import SwiftUI

internal struct RowBlock: View {
    @Environment(\.look) private var look
    @Environment(\.blocksConversation) private var conversation
    @Environment(\.pillRows) private var pills
    @Environment(\.behaved) private var behaved
    @Environment(\.route) private var route
    @Environment(\.commandRow) private var commandRow
    @State private var open: Bool?
    private let fire = Fire()
    internal let block: Row

    private var rounds: [Round] { block.rounds ?? [] }
    private var unfolded: Bool { !rounds.isEmpty && (open ?? (rounds.last?.state == .needs)) }
    private var acts: [Act] { block.buttons ?? [] }

    private enum ActsAt { case end, under, folded }

    internal var body: some View {
        Group {
            if let cells = block.cells, !cells.isEmpty {
                PairedRow(block: block, cells: cells)
            } else if acts.isEmpty {
                drawn(.end)
            } else {
                ViewThatFits(in: .horizontal) {
                    drawn(.end).frame(minWidth: Scale.wide, idealWidth: Scale.wide, maxWidth: .infinity)
                    drawn(.under)
                    drawn(.folded)
                }
            }
        }
        .accessibilityAddTraits(block.current == true ? .isSelected : [])
        .modifier(BlockActs(menu: block.menu ?? [], swipe: block.swipe ?? [], peek: block))
    }

    @ViewBuilder private func drawn(_ at: ActsAt) -> some View {
        Group {
            if !rounds.isEmpty {
                VStack(alignment: .leading, spacing: 0) {
                    HStack(spacing: 0) {
                        Button {
                            open = !unfolded
                        } label: {
                            line(more: false, at)
                        }
                        .buttonStyle(.plain).pointer()
                        more(at)
                    }
                    if unfolded { RoundsView(rounds: rounds) }
                }
            } else if block.own == nil {
                line(more: true, at)
            } else {
                let here = block.own?.sheet != nil && block.own?.sheet == route.detail
                let source = Source(tap: block.own, confirm: Confirmation(nil, label: nil, destructive: block.style?.rawValue == "destructive"))
                HStack(spacing: 0) {
                    ActButton(source: source) { line(more: false, at) }
                    more(at)
                }
                .overlay(alignment: .leading) { if here { look.palette.link.frame(width: Scale.mark) } }
                .accessibilityAddTraits(here ? .isSelected : [])
                .modifier(CommandOption(id: source.confirm == nil ? block.id : nil) { fire(source) })
            }
        }
    }

    private func more(_ at: ActsAt) -> some View {
        MenuButton(name: "menu", said: More.said(block.title), acts: (at == .folded ? acts : []) + (block.menu ?? [])) { More(title: block.title) }
    }

    private func line(more drawn: Bool, _ at: ActsAt) -> some View {
        let palette = look.palette
        let lines: [(text: Shown, ink: Color?, runs: [HitRun]?)] = (unfolded ? [] : [block.subtitle].compactMap { $0 } + (block.meta ?? [])).map {
            switch $0 {
            case .string(let text): (.string(text), nil, nil)
            case .label(let label): (label.text, palette.tone(label.tone?.rawValue), label.hitRuns)
            }
        }
        let style = block.style?.rawValue
        let ideal: CGFloat? = at == .under ? 0 : nil
        return HStack(spacing: 10) {
            if let rail = block.rail { RowRailView(rail: rail, stacked: false) }
            if let tick = block.tick { RowTickBox(tick: tick, title: block.title ?? "") }
            if let figure = block.figure { Figure(figure: figure, seed: block.id ?? block.title ?? "") }
            VStack(alignment: .leading, spacing: 2) {
                if let title = block.title {
                    let keyed = block.key.map { Text("\(Text($0).foregroundStyle(palette.mute)) \(title)") }
                    HStack(spacing: Scale.gap) {
                        (keyed ?? Text(title)).ui(15, commandRow != nil && commandRow == block.id ? .semibold : .medium, look).lineLimit(1)
                            .foregroundStyle(block.muted != nil ? palette.mute : style == "destructive" ? palette.red : palette.foreground)
                        if block.changed == true { ChangedDot() }
                    }
                    .frame(idealWidth: ideal, alignment: .leading)
                }
                ForEach(lines.indices, id: \.self) { n in
                    let subtitle = lines[n]
                    Group {
                        if let runs = subtitle.runs { Text(runs, ink: subtitle.ink ?? palette.foreground) } else {
                            RelativeValue { subtitle.text.text(at: $0, behaved.view.values) }
                        }
                    }
                    .ui(12, .regular, look).foregroundStyle(subtitle.ink ?? palette.mute).lineLimit(subtitle.runs == nil ? 1 : 2)
                    .frame(idealWidth: ideal, alignment: .leading)
                }
                if let badges = block.badges, !badges.isEmpty { PillList(badges: badges).padding(.top, Scale.pad) }
                if at == .under { HStack(spacing: Scale.gap) { buttons } }
                if let id = block.id, let levels = conversation?.waveforms[id] {
                    WaveMeter(levels: levels).foregroundStyle(palette.lead).frame(height: Scale.hit / 2)
                }
                if let bar = block.bar { RowBar(bar: bar).padding(.top, Scale.pad) }
            }
            Spacer(minLength: 4)
            if let badge = block.badge { Pill(badge: badge) }
            if let value = block.value { RelativeValue { value.text(at: $0, behaved.view.values) }.ui(13, .regular, look).foregroundStyle(palette.mute) }
            if let button = block.button { RowButton(button: button) }
            if at == .end { buttons }
            if drawn { more(at) }
            if block.unread == true {
                Circle().fill(palette.lead).frame(width: Token.s2, height: Token.s2)
                    .accessibilityElement().accessibilityLabel(fieldWord("dot"))
            }
            trailing
        }
        .padding(.leading, CGFloat(block.indent ?? 0) * 18).padding(.horizontal, 12).frame(minHeight: 44)
        .background(block.current == true ? palette.line : .clear, in: pills ? AnyShape(Capsule()) : AnyShape(Rectangle()))
        .contentShape(.rect)
        .modifier(Lifted(lifted: block.lifted == true))
    }

    @ViewBuilder private var buttons: some View {
        if block.buttons_joined == true && acts.count >= 2 {
            JoinedGroup(label: block.title) {
                ForEach(acts.indices, id: \.self) { index in
                    if index > 0 { SplitDivider() }
                    RowButton(button: acts[index])
                }
            }
        } else {
            ForEach(acts.indices, id: \.self) { RowButton(button: acts[$0]) }
        }
    }

    @ViewBuilder private var trailing: some View {
        if block.handle == true {
            Image(systemName: "line.3.horizontal").font(.system(size: 15, weight: .semibold))
                .foregroundStyle(look.palette.mute).accessibilityLabel("Reorder")
        } else if !rounds.isEmpty || (block.own != nil && block.accessory != Accessory.none) {
            let external = block.style?.rawValue == "link" && block.own?.url != nil
            Image(systemName: unfolded ? "chevron.down" : external ? "arrow.up.right" : "chevron.right").font(.system(size: 11, weight: .bold))
                .foregroundStyle(look.palette.mute)
        }
    }
}

internal struct Figure: View {
    @Environment(\.look) private var look
    @Environment(\.appBlocks) private var appBlocks
    @Environment(\.figureColumn) private var column
    @Environment(\.pictureBundle) private var bundle
    internal let figure: Blocks.Figure
    internal var seed = ""

    internal var body: some View {
        let palette = look.palette
        if let draw = appBlocks?.figure, let json = try? JSONValue(figure) {
            draw(json)
        } else if let swatch = figure.swatch { SwatchChip(swatch: swatch)
        } else if figure.avatars?.isEmpty == false {
            Faces(figure: figure, size: Scale.faces.row, key: seed).frame(width: column, alignment: .leading)
        } else if let avatar = figure.avatar?.trimmingCharacters(in: .whitespacesAndNewlines), !avatar.isEmpty {
            if Picture.isImage(avatar, in: bundle) {
                Picture(src: avatar, alt: nil).frame(width: Scale.avatar, height: Scale.avatar)
                    .clipShape(.circle).accessibilityHidden(true)
            } else {
                Text(avatar.prefix(2).uppercased()).ui(Scale.meta, .bold, look)
                    .frame(width: Scale.avatar, height: Scale.avatar)
                    .background(palette.edge.opacity(0.5), in: .circle).accessibilityHidden(true)
            }
        } else if let tile = IconTile(figure: figure) {
            tile
        } else if look.terminal, TermGlyph.draws(figure.state?.rawValue) {
            TermGlyph(state: figure.state?.rawValue ?? "", seed: seed).frame(minWidth: Scale.avatar)
        } else {
            Circle().fill(palette.tone(figure.state?.rawValue) ?? palette.mute).frame(width: 10, height: 10).frame(width: 28)
        }
    }
}
