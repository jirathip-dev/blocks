import Blocks
import SwiftUI

extension EnvironmentValues {
    /// Whether a current row draws as a soft pill: in a side column with a top bar or footer.
    @Entry internal var pillRows = false
    /// Whether a screen draws in a split's detail beside its list, where its side column is narrower.
    @Entry internal var splitDetail = false
}

/// A titleless screen's search pill pinned to its bottom: a glass capsule whose text filters the list it names.
internal struct SearchPill: View {
    @Environment(\.look) private var look
    @Environment(\.edit) private var edit
    @State private var text = ""
    internal let field: SearchField

    internal var body: some View {
        HStack(spacing: Scale.gap) {
            Image(systemName: "magnifyingglass").foregroundStyle(look.palette.mute).accessibilityHidden(true)
            SwiftUI.TextField(field.placeholder ?? field.name, text: $text)
                .ui(Scale.cell, .regular, look).accessibilityLabel(field.label ?? field.name)
                .accessibilityAddTraits(.isSearchField)
        }
        .padding(.horizontal, Token.s4).frame(minHeight: 44)
        .floating(look, radius: 44)
        .onChange(of: text) { _, q in edit([field.name: .string(q)]) }
    }
}

/// The centred header pill: its avatars and title; a tap shows or hides the inspector.
internal struct HeaderPill: View {
    @Environment(\.look) private var look
    internal let pill: ScreenPill
    @Binding internal var open: Bool

    internal var body: some View {
        Button { open.toggle() } label: {
            HStack(spacing: Scale.gap) {
                AvatarRow(avatars: (pill.avatars ?? []).filter { !$0.isEmpty })
                Text(pill.title).ui(Token.fs, .semibold, look).foregroundStyle(look.palette.foreground).lineLimit(1)
            }
            .padding(.horizontal, Token.s4).frame(minHeight: 44)
            .floating(look, radius: 44)
        }
        .buttonStyle(.plain)
        .accessibilityLabel(pill.title)
        .accessibilityAddTraits(open ? .isSelected : [])
        .frame(maxWidth: .infinity)
    }
}

/// The voice call pill: avatar, a waveform (a steady dot under reduced motion), the time counting up, and End.
internal struct CallPill: View {
    @Environment(\.look) private var look
    @Environment(\.fixedNow) private var fixed
    @Environment(\.accessibilityReduceMotion) private var reduce
    @State private var from: Date?
    internal let call: ScreenCall

    private static func clock(_ n: UInt64) -> String {
        String(format: "%02d:%02d", Int(n / 60), Int(n % 60))
    }

    internal var body: some View {
        Clocked(every: 1) { now in
            let n = call.since + UInt64(max(0, now.timeIntervalSince(from ?? now)))
            HStack(spacing: Scale.gap) {
                ActButton(source: Source(call.tap)) {
                    HStack(spacing: Scale.gap) {
                        if let avatar = call.avatar, !avatar.isEmpty { AvatarRow(avatars: [avatar]) }
                        Wave(still: reduce || look.still)
                        Text(Self.clock(n)).ui(Token.fs, .semibold, look).monospacedDigit()
                            .foregroundStyle(look.palette.foreground)
                    }
                    .frame(minHeight: 44).contentShape(.rect)
                }
                .accessibilityLabel("\(call.title), \(Self.clock(n)), \(call.tap.label)")
                ActButton(source: Source(call.end)) {
                    Text(call.end.label).ui(Token.fs, .semibold, look).foregroundStyle(look.palette.foreground)
                        .padding(.horizontal, Token.s2 + Scale.pad).frame(minHeight: 44)
                }
                .accessibilityLabel(call.end.label)
            }
            .padding(.horizontal, Token.s2)
            .floating(look, radius: 44)
        }
        .frame(maxWidth: .infinity)
        .onAppear { from = from ?? fixed.orNow }
    }
}

private struct Wave: View {
    @Environment(\.look) private var look
    @State private var up = false
    let still: Bool

    var body: some View {
        if still {
            Circle().fill(look.palette.green).frame(width: Token.s2, height: Token.s2).accessibilityHidden(true)
        } else {
            HStack(spacing: Scale.pad) {
                ForEach(0..<4, id: \.self) { i in
                    Capsule().fill(look.palette.green).frame(width: Scale.pad, height: Token.s4)
                        .scaleEffect(y: up == (i % 2 == 0) ? 1 : Scale.blink)
                }
            }
            .accessibilityHidden(true)
            .onAppear {
                let tiles = look.tiles ?? .default
                withAnimation(eased(look.easing, tiles.enter * look.motion * 3).repeatForever(autoreverses: true)) { up = true }
            }
        }
    }
}

/// A screen's sticky bottom action bar: summary title and subtitle on the start side, secondary and primary actions on the end side.
internal struct ScreenFooterBar: View {
    @Environment(\.look) private var look
    internal let footer: ScreenFooter

    internal var body: some View {
        ViewThatFits(in: .horizontal) {
            HStack(alignment: .center, spacing: Token.s4) {
                summary
                Spacer(minLength: Token.s2)
                buttons
            }
            VStack(alignment: .leading, spacing: Token.s2) {
                summary
                HStack(spacing: Token.s2) {
                    Spacer(minLength: 0)
                    buttons
                }
            }
        }
        .padding(.horizontal, Token.s4)
        .padding(.vertical, Token.s2)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(look.palette.background)
        .overlay(alignment: .top) { Rectangle().fill(look.palette.edge).frame(height: 1) }
        .accessibilityElement(children: .contain)
        .accessibilityLabel(footer.title.flatMap { $0.isEmpty ? nil : $0 } ?? "Actions")
    }

    @ViewBuilder private var summary: some View {
        let title = footer.title.flatMap { $0.isEmpty ? nil : $0 }
        let sub = footer.subtitle.flatMap { $0.isEmpty ? nil : $0 }
        if title != nil || sub != nil {
            VStack(alignment: .leading, spacing: Scale.pad) {
                if let title {
                    Text(title).ui(Token.fs, .semibold, look).foregroundStyle(look.palette.foreground)
                }
                if let sub {
                    Text(sub).ui(Token.meta, .regular, look).foregroundStyle(look.palette.mute)
                }
            }
        }
    }

    @ViewBuilder private var buttons: some View {
        HStack(spacing: Token.s2) {
            ForEach(Array((footer.actions ?? []).enumerated()), id: \.offset) { _, item in
                button(item, primary: false)
            }
            if let primary = footer.primary {
                button(primary, primary: true)
            }
        }
    }

    @ViewBuilder private func button(_ item: Act, primary: Bool) -> some View {
        let tint: Color? = item.tone == .bad ? look.palette.red : nil
        let label = CardButton(
            title: item.label, primary: primary, tint: tint,
            icon: item.icon, kbd: item.kbd, pressed: item.pressed
        )
        .fixedSize(horizontal: true, vertical: false)
        if let menu = item.menu, !menu.isEmpty {
            MenuButton(name: item.label, said: item.label, acts: menu) { label }.environment(\.actionBlock, nil)
        } else {
            ActButton(source: Source(item)) { label }
        }
    }
}
