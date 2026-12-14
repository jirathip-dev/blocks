import Blocks
import SwiftUI

internal struct CardBlock: View {
    @Environment(\.look) private var look
    @Environment(\.behaved) private var behaved
    @Environment(\.card) private var context
    @Environment(\.act) private var act
    @Environment(\.appBlocks) private var appBlocks
    @Environment(\.pending) private var pending
    @Environment(\.proseContext) private var proseContext
    @State private var open = false
    internal let block: Card

    private struct Kind {
        fileprivate let label: String
        fileprivate let symbol: String
        fileprivate let tint: Color
    }

    private var kind: Kind? {
        let palette = look.palette
        let poster =
            if appBlocks?.poster == nil, case .plugin(let name) = context.poster { " · \(name)" } else { "" }
        switch block.kind?.rawValue {
        case "ask": return Kind(label: "ask\(poster)", symbol: "hand.raised.fill", tint: palette.red)
        case "config": return Kind(label: "config\(poster)", symbol: "slider.horizontal.3", tint: palette.cyan)
        case "proposal":
            return Kind(label: "config proposal\(poster)", symbol: "slider.horizontal.3", tint: palette.cyan)
        case "secret": return Kind(label: "secret\(poster)", symbol: "key.fill", tint: palette.amber)
        case "run": return Kind(label: "run card\(poster)", symbol: "terminal.fill", tint: palette.lead)
        case "confirm": return Kind(label: "confirm\(poster)", symbol: "checkmark.shield.fill", tint: palette.red)
        case "permissions":
            return Kind(label: "permissions\(poster)", symbol: "lock.shield.fill", tint: palette.purple)
        default: return nil
        }
    }

    internal var body: some View {
        if CardTrust.draws(block.kind?.rawValue, from: context.poster) {
            card
        } else {
            MissingPoster(kind: block.kind?.rawValue ?? "")
        }
    }

    @ViewBuilder private var card: some View {
        let tint = kind?.tint ?? look.palette.fleet(block.color) ?? look.palette.tone(block.tone?.rawValue) ?? look.palette.lead
        VStack(alignment: .leading, spacing: 10) {
            if let fold = block.fold { line(fold) }
            if block.fold == nil || open { content(tint) }
        }
        .padding(14).surface(look, radius: 20, stripe: tint, wash: block.tone == .bad ? look.palette.red : nil)
        .modifier(BlockActs(menu: block.menu ?? []))
    }

    private func line(_ fold: Fold) -> some View {
        HStack(spacing: Scale.gap) {
            Button { open.toggle() } label: {
                Text(fold.line).ui(Scale.cell, .regular, look)
                    .foregroundStyle(look.palette.fleet(block.color) ?? look.palette.foreground).lineLimit(1)
                    .frame(maxWidth: .infinity, alignment: .leading).contentShape(.rect)
            }
            .buttonStyle(.plain).pointer().accessibilityValue(open ? "expanded" : "collapsed")
            if let main = fold.main, !open {
                Button {
                    let choice = main.value.map { ["choice": JSONValue.string($0)] } ?? [:]
                    act(BlockAction(action: main.action, block: main.block, values: (main.values ?? [:]).merging(choice) { $1 }))
                } label: {
                    CardButton(title: main.label, primary: true).fixedSize()
                }
                .pressable(main.action).modifier(Identified(id: main.action, action: true))
                .disabled(pending.contains(main.action))
            }
        }
    }

    @ViewBuilder private func content(_ tint: Color) -> some View {
        header(tint)
        let avatars = (block.avatars ?? []).filter { !$0.isEmpty }
        let buttons = block.buttons ?? []
        let joined = block.buttons_joined == true && buttons.count >= 2
        let headButtons = block.buttons_at == .header && !buttons.isEmpty
        if headButtons {
            CardHeaderActions(hasLead: block.dot != nil || block.title != nil, avatars: avatars, buttons: buttons, joined: joined) { titleLead }
        } else if block.dot != nil || block.title != nil || !avatars.isEmpty {
            HStack(spacing: Scale.gap) { titleLead; if !avatars.isEmpty { Spacer(minLength: Scale.pad); AvatarRow(avatars: avatars) } }
        }
        if let badges = block.badges, !badges.isEmpty { PillList(badges: badges) }
        if let subtitle = block.subtitle {
            Group {
                switch subtitle {
                case .string(let text): Text(text).foregroundStyle(look.palette.mute)
                case .label(let label):
                    RelativeValue { label.text.text(at: $0, behaved.view.values) }
                        .foregroundStyle(look.palette.tone(label.tone?.rawValue) ?? look.palette.mute)
                }
            }
            .ui(13, .regular, look).lineLimit(2)
        }
        let headed = block.title != nil || block.badge != nil || block.dot != nil || !avatars.isEmpty || headButtons || !(block.badges ?? []).isEmpty || block.subtitle != nil
        if block.divider == true, headed, !(block.blocks ?? []).isEmpty { Rectangle().fill(look.palette.line).frame(height: 1) }
        BlockStack(blocks: block.blocks ?? []).environment(\.card, CardContext(poster: context.poster, tint: tint)).environment(\.onSurface, true).environment(\.proseContext, proseContext == .compact ? .compact : .body)
        if !headButtons, !buttons.isEmpty { CardButtonBar(label: block.title, buttons: buttons, joined: joined) }
    }

    @ViewBuilder private var titleLead: some View {
        if let dot = block.dot { PhaseDot(tone: dot) }
        if let title = block.title { Text(title).ui(16, .semibold, look).foregroundStyle(look.palette.foreground) }
    }

    @ViewBuilder
    private func header(_ tint: Color) -> some View {
        let meta = block.meta
        let badge = block.badge
        let poster = appBlocks?.poster
        let menu = block.menu ?? []
        if kind != nil || meta != nil || badge != nil || poster != nil || !menu.isEmpty {
            HStack(spacing: 6) {
                if let kind {
                    if look.mark(true, text: false) { Image(systemName: kind.symbol).font(.system(size: 12, weight: .bold)) }
                    LookText(.kind, kind.label, 11, .bold)
                }
                if let poster, let json = try? JSONValue(block) { poster(json) }
                Spacer(minLength: 4)
                if let badge { Pill(badge: badge) }
                if let meta {
                    RelativeValue { meta.text(at: $0, behaved.view.values) }.ui(12, .regular, look)
                        .foregroundStyle(look.palette.mute)
                }
                MenuButton(name: "menu", said: More.said(block.title), acts: menu) { More(title: block.title) }
            }
            .foregroundStyle(tint)
        }
    }
}

internal struct MissingPoster: View {
    @Environment(\.look) private var look
    internal let kind: String

    internal var body: some View {
        let label = "\(kind) · source unknown · not drawn"
        Label(look.label(.kind, label), systemImage: "exclamationmark.octagon.fill")
            .labelStyle(.titleAndIcon).ui(11, .bold, look).foregroundStyle(look.palette.red)
            .frame(maxWidth: .infinity, alignment: .leading).padding(14).surface(look, radius: 20)
    }
}
