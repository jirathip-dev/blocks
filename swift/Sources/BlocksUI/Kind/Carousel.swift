import Blocks
import SwiftUI

extension Carousel {
    internal static let dotsMax = 8
    internal static let hit: CGFloat = 44
    internal static let spans: [CarouselWidth: CGFloat] = [.compact: 6, .medium: 8.5, .wide: 12]
    internal static let phone: [CarouselWidth: CGFloat] = [.compact: 0.68, .medium: 0.82, .wide: 0.88]
    internal static let fullPeek: CGFloat = 0.92

    internal var indicator: CarouselIndicator {
        guard blocks.count >= 2 else { return .none }
        let set = self.indicators ?? .dots
        return set == .dots && blocks.count > Self.dotsMax ? .counter : set
    }

    internal func width(_ length: CGFloat) -> CGFloat {
        let size = self.item_width ?? .medium
        if length >= Scale.wide {
            if size == .full { return self.peek == true ? length - Token.s4 * 2 : length }
            return min(Self.hit * (Self.spans[size] ?? 1), length)
        }
        if size == .full { return self.peek == true ? length * Self.fullPeek : length }
        return length * (Self.phone[size] ?? 1)
    }
}

internal struct CarouselBlock: View {
    @Environment(\.look) private var look
    @Environment(\.accessibilityReduceMotion) private var reduce
    #if os(iOS)
        @Environment(\.horizontalSizeClass) private var sizeClass
    #endif
    @State private var at: Int?
    @State private var span = Scale.wide
    internal let block: Carousel

    private var buttons: Bool {
        #if os(iOS)
            block.blocks.count >= 2 && sizeClass == .regular
        #elseif os(watchOS)
            false
        #else
            block.blocks.count >= 2
        #endif
    }

    private var shown: Int { min(max(at ?? 0, 0), max(block.blocks.count - 1, 0)) }

    internal var body: some View {
        VStack(alignment: .leading, spacing: Token.s2) {
            if block.label != nil || buttons { header }
            if block.blocks.isEmpty {
                EmptyText(text: block.empty ?? "No items")
            } else {
                keyed(track)
                indicator
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .onGeometryChange(for: CGFloat.self) { $0.size.width } action: { span = $0 }
        .accessibilityHint("carousel")
    }

    private var header: some View {
        HStack(spacing: Token.s2) {
            if let label = block.label {
                LookText(.header, label, Scale.meta, .semibold).foregroundStyle(look.palette.mute)
            }
            Spacer(minLength: Token.s2)
            if buttons {
                arrow("chevron.left", "Previous item", by: -1).disabled(shown == 0)
                arrow("chevron.right", "Next item", by: 1).disabled(shown == block.blocks.count - 1)
            }
        }
    }

    private func arrow(_ symbol: String, _ name: String, by: Int) -> some View {
        Button {
            step(by)
        } label: {
            RoundButton(symbol: symbol, size: Carousel.hit)
        }
        .buttonStyle(.plain).pointer().accessibilityLabel(name)
    }

    private var track: some View {
        ScrollView(.horizontal, showsIndicators: false) {
            HStack(alignment: .top, spacing: Token.s3) {
                ForEach(Array(block.blocks.enumerated()), id: \.offset) { index, child in
                    BlockNode(block: child)
                        .frame(width: block.width(span), alignment: .topLeading)
                        .id(index)
                }
            }
            .scrollTargetLayout()
        }
        .scrollTargetBehavior(.viewAligned)
        .scrollPosition(id: $at, anchor: .leading)
        .modifier(ScrollEdgeFade(axis: .horizontal))
    }

    @ViewBuilder private func keyed(_ track: some View) -> some View {
        #if os(watchOS)
            track
        #else
            track.focusable().focusEffectDisabled()
                .onKeyPress(keys: [.leftArrow, .rightArrow]) { press in
                    step(press.key == .leftArrow ? -1 : 1)
                    return .handled
                }
        #endif
    }

    private func step(_ by: Int) {
        let to = min(max(shown + by, 0), block.blocks.count - 1)
        withAnimation(reduce || look.still ? nil : .snappy) { at = to }
    }

    @ViewBuilder private var indicator: some View {
        let palette = look.palette
        let (k, n) = (shown + 1, block.blocks.count)
        switch block.indicator {
        case .dots:
            HStack(spacing: Scale.gap) {
                ForEach(0..<n, id: \.self) { index in
                    Circle().fill(index == shown ? palette.lead : palette.edge).frame(width: Scale.gap, height: Scale.gap)
                }
            }
            .frame(maxWidth: .infinity)
            .accessibilityElement(children: .ignore).accessibilityLabel("Item \(k) of \(n)")
        case .counter:
            Text("\(k) / \(n)").ui(Scale.meta, .regular, look).monospacedDigit().foregroundStyle(palette.mute)
                .padding(.horizontal, Token.s2).padding(.vertical, Scale.pad)
                .background(palette.card, in: Capsule()).overlay(Capsule().strokeBorder(palette.edge, lineWidth: 1))
                .frame(maxWidth: .infinity)
                .accessibilityLabel("Item \(k) of \(n)")
        default:
            EmptyView()
        }
    }
}
