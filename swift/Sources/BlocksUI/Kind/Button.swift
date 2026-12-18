import Blocks
import SwiftUI

internal struct ButtonBlock: View {
    @Environment(\.look) private var look
    @Environment(\.card) private var context
    @Environment(\.headerButton) private var headerButton
    @Environment(\.buttonJoined) private var buttonJoined
    internal let block: Blocks.Button

    internal var body: some View {
        let primary = block.style == .primary
        let destructive = block.style == .destructive
        let tint = destructive ? look.palette.red : context.tint
        let menu = block.menu ?? []
        let hasAct = block.action != nil || block.tap != nil
        let confirm = Confirmation(block.confirm, label: block.label, destructive: destructive)
        let source = Source(action: block.action, tap: block.tap, values: block.values, confirm: confirm, form: block.form)
        if !menu.isEmpty && !hasAct {
            MenuButton(name: block.label, said: block.label, acts: menu) {
                labelView(primary: primary, tint: tint, chevron: true, joined: buttonJoined)
            }
        } else if !menu.isEmpty && hasAct {
            JoinedGroup(label: block.label) {
                ActButton(source: source) {
                    CardButton(
                        title: block.label, primary: primary, tint: tint, compact: true,
                        icon: block.icon, kbd: block.kbd, pressed: block.pressed, joined: true
                    )
                }
                SplitDivider(primary: primary)
                MenuButton(name: "menu", said: More.said(block.label), acts: menu) {
                    SplitChevron(primary: primary, tint: tint)
                }
            }
        } else {
            ActButton(source: source) {
                labelView(primary: primary, tint: tint, chevron: false, joined: buttonJoined)
            }
        }
    }

    @ViewBuilder private func labelView(primary: Bool, tint: Color?, chevron: Bool, joined: Bool) -> some View {
        if block.icon_only == true, !chevron, let icon = block.icon, let symbol = blocksIconSymbols[icon] {
            Image(systemName: symbol)
                .frame(width: 44, height: 44)
                .background(.tint.opacity(0.12), in: Circle())
                .contentShape(Circle())
                .accessibilityLabel(Text(block.label))
                .help(block.label)
        } else if headerButton && !joined {
            CardButton(
                title: block.label, primary: primary, tint: tint, compact: true,
                icon: block.icon, kbd: block.kbd, pressed: block.pressed, chevron: chevron
            )
            .frame(minWidth: 44, minHeight: 44).contentShape(.rect)
        } else {
            CardButton(
                title: block.label, primary: primary, tint: tint, compact: headerButton,
                icon: block.icon, kbd: block.kbd, pressed: block.pressed, chevron: chevron, joined: joined
            )
        }
    }
}

extension EnvironmentValues {
    @Entry internal var headerButton = false
}

extension Block {
    internal var buttonHint: String? {
        if case .button(let button) = self { button.hint } else { nil }
    }

    internal var buttonGroup: String? {
        if case .button(let button) = self, let g = button.group?.trimmingCharacters(in: .whitespaces), !g.isEmpty { g } else { nil }
    }
}
