import Blocks
import SwiftUI

/// A sender's palette slot from 0 to 11: `color`'s, else the sum over the name's code points of each one mod 12, mod 12, as the crate's `slot`.
internal enum Hue {
    internal static let face: CGFloat = 22

    internal static func slot(_ name: String) -> Int {
        Int(name.unicodeScalars.reduce(UInt32(0)) { ($0 + $1.value % 12) % 12 })
    }

    internal static func of(_ name: String, _ color: SeriesColour?, _ palette: Palette) -> Color {
        color.flatMap(palette.series) ?? palette.series(slot(name))
    }
}

/// A system message with no activity: its name centred between two hairlines, a button for `tap`, a ⋯ menu for `menu`.
internal struct Divided: View {
    @Environment(\.look) private var look
    @State private var pending: Source?
    private let fire = Fire()
    internal let block: Blocks.Message

    internal var body: some View {
        let menu = block.menu ?? []
        let hair = Rectangle().fill(look.palette.line).frame(height: 1).accessibilityHidden(true)
        VStack(spacing: Scale.pad) {
            HStack(spacing: Token.s2) {
                hair
                label
                hair
            }
            .padding(.horizontal, menu.isEmpty ? 0 : 44)
            .overlay(alignment: .trailing) {
                MenuButton(name: "menu", said: More.said(block.name), acts: menu) { More(title: block.name) }
                    .frame(minHeight: 44)
            }
            #if !os(watchOS)
                .contextMenu { if !menu.isEmpty { MenuItems(acts: menu, run: ask) } }
            #endif
            BlockStack(blocks: block.blocks ?? [], spacing: Scale.pad).foregroundStyle(look.palette.mute)
        }
        .padding(.vertical, Scale.pad).frame(maxWidth: .infinity)
        .modifier(Confirming(pending: $pending) { fire($0) })
    }

    @ViewBuilder private var label: some View {
        let words = Text(block.name).ui(Scale.meta, .medium, look).foregroundStyle(look.palette.mute)
            .multilineTextAlignment(.center)
        if let tap = block.tap {
            ActButton(source: Source(tap: tap)) {
                HStack(spacing: Scale.pad) {
                    words
                    Text("›").ui(Scale.meta, .medium, look).foregroundStyle(look.palette.mute).accessibilityHidden(true)
                }
                .frame(minHeight: 44).contentShape(.rect)
            }
            .accessibilityLabel(block.name)
            .layoutPriority(1)
        } else {
            words.layoutPriority(1)
        }
    }

    private func ask(_ item: Act) {
        let source = Source(item)
        if source.confirm == nil { fire(source) } else { pending = source }
    }
}

/// A single-line activity phrase with a sweeping sheen while `still` is false.
internal struct SheenText: View {
    internal static let sweep = 1.6
    @Environment(\.look) private var look
    @State private var across = false
    internal let text: String
    internal let size: CGFloat
    internal let still: Bool

    internal var body: some View {
        let line = Text(text).ui(size, .regular, look).lineLimit(1).truncationMode(.tail)
        line.foregroundStyle(look.palette.mute)
            .overlay {
                if !still {
                    line.foregroundStyle(look.palette.foreground).accessibilityHidden(true)
                        .mask {
                            GeometryReader { box in
                                LinearGradient(
                                    colors: [.clear, look.palette.foreground, .clear], startPoint: .leading,
                                    endPoint: .trailing
                                )
                                .frame(width: box.size.width / 3)
                                .offset(x: across ? box.size.width : -box.size.width / 3)
                            }
                        }
                        .onAppear {
                            withAnimation(.linear(duration: Self.sweep * look.motion).repeatForever(autoreverses: true)) {
                                across = true
                            }
                        }
                }
            }
    }
}

/// A quiet single-line activity: a sheen sweeps across it unless `shimmer` is false or motion is reduced.
internal struct Shimmer: View {
    internal static let sweep = SheenText.sweep
    @Environment(\.look) private var look
    @Environment(\.accessibilityReduceMotion) private var reduce
    internal let activity: Activity

    internal var still: Bool { activity.shimmer == false || reduce || look.still || look.motion == 0 }

    internal var body: some View {
        SheenText(text: activity.phrase, size: Scale.meta, still: still)
            .help(activity.phrase)
            .accessibilityLabel(activity.phrase).accessibilityAddTraits(.updatesFrequently)
            .padding(.leading, Hue.face + Token.s2 + Token.s2)
            .frame(maxWidth: .infinity, alignment: .leading)
    }
}

/// A message bubble: corners 1.5 × the radius (half between bubbles of one group run), at most 78 % of the column (84 % on a phone).
internal struct Bubble<Content: View>: View {
    @Environment(\.look) private var look
    @Environment(\.continues) private var continues
    @Environment(\.continued) private var continued
    @Environment(\.blocksConversation) private var profile
    internal let mine: Bool
    internal var tinted = false
    @ViewBuilder internal let content: Content

    internal var body: some View {
        let r = look.radius(Token.s2)
        let (outer, inner) = (r * 1.5, r / 2)
        let top = tinted ? outer : (continues ? inner : outer)
        let bottom = tinted ? outer : (continued ? inner : outer)
        let shape = UnevenRoundedRectangle(
            topLeadingRadius: mine ? outer : top, bottomLeadingRadius: mine ? outer : bottom,
            bottomTrailingRadius: mine ? bottom : outer, topTrailingRadius: mine ? top : outer)
        content.environment(\.proseContext, .compact).foregroundStyle(look.palette.foreground)
            .padding(.horizontal, Token.s2 + Scale.pad).padding(.vertical, Token.s2)
            .background {
                if tinted {
                    shape.fill(look.palette.card).overlay(shape.fill((profile?.tint ?? look.palette.lead).opacity(Token.wash)))
                } else {
                    shape.fill(mine ? look.palette.edge : look.palette.card)
                }
            }
    }
}

/// One child at most `share` of the width offered, at the leading edge or, for `end`, the trailing one.
internal struct Capped: SwiftUI.Layout {
    internal static func share(compact: Bool) -> CGFloat { compact ? 0.84 : 0.78 }

    internal let share: CGFloat
    internal let end: Bool

    internal func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache _: inout Void) -> CGSize {
        let width = proposal.width.map { $0 * share }
        let size = subviews.first?.sizeThatFits(ProposedViewSize(width: width, height: nil)) ?? .zero
        return CGSize(width: proposal.width ?? size.width, height: size.height)
    }

    internal func placeSubviews(in bounds: CGRect, proposal _: ProposedViewSize, subviews: Subviews, cache _: inout Void) {
        guard let child = subviews.first else { return }
        let size = child.sizeThatFits(ProposedViewSize(width: bounds.width * share, height: nil))
        let x = end ? bounds.maxX - size.width : bounds.minX
        child.place(at: CGPoint(x: x, y: bounds.minY), proposal: ProposedViewSize(size))
    }
}

/// A message in the group look: a run's first shows the name in its sender colour, its last the 22 pt face; mine sits on the right in grey.
internal struct Grouped<Body: View, Chips: View>: View {
    @Environment(\.look) private var look
    @Environment(\.continues) private var continues
    @Environment(\.continued) private var continued
    #if os(iOS)
        @Environment(\.horizontalSizeClass) private var size
    #endif
    internal let block: Blocks.Message
    @ViewBuilder internal let content: Body
    @ViewBuilder internal let chips: Chips

    internal var body: some View {
        let mine = block.role == .owner
        let tint = Hue.of(block.name, block.color, look.palette)
        let indent = mine ? 0 : Hue.face + Token.s2
        VStack(alignment: mine ? .trailing : .leading, spacing: Scale.pad) {
            if !mine, !continues {
                HStack(alignment: .firstTextBaseline, spacing: Scale.gap) {
                    Text(block.name).ui(Scale.meta, .semibold, look).foregroundStyle(tint).lineLimit(1)
                    if let time = block.time, !time.isEmpty {
                        Text(time).ui(Scale.meta, .regular, look).foregroundStyle(look.palette.mute).fixedSize()
                    }
                }
                .padding(.leading, indent + Token.s2 + Scale.pad)
            }
            HStack(alignment: .bottom, spacing: Token.s2) {
                if !mine {
                    face(tint).opacity(continued ? 0 : 1)
                }
                Capped(share: Capped.share(compact: compact), end: mine) { Bubble(mine: mine) { content } }
            }
            chips.fixedSize(horizontal: mine, vertical: false).padding(.leading, indent)
        }
        .frame(maxWidth: .infinity, alignment: mine ? .trailing : .leading)
        .padding(.top, continues ? Self.tight - (look.tiles?.seam ?? Token.s2) : 0)
    }

    private var compact: Bool {
        #if os(iOS)
            size == .compact
        #else
            false
        #endif
    }

    private static var tight: CGFloat { 2 }

    private func face(_ tint: Color) -> some View {
        Text(block.name.first.map { String($0).uppercased() } ?? "").ui(Scale.count, .semibold, look)
            .foregroundStyle(look.palette.background)
            .frame(width: Hue.face, height: Hue.face).background(tint, in: Circle())
            .moved("\(block.id ?? ""):\(block.name)", block.mood, rise: (look.tiles ?? .default).rise, round: true)
            .accessibilityHidden(true)
    }
}

extension EnvironmentValues {
    @Entry internal var proseContext: ProsePreset = .body
}
