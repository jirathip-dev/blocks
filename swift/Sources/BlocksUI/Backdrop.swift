import Blocks
import SwiftUI

/// The still of a section's or hero's backdrop: each item at rest, a landing one perched on its target by the screen's overlay.
internal struct BackdropStill: View {
    internal let backdrop: BackdropLayer

    internal var body: some View {
        GeometryReader { geo in
            let compact = geo.size.width < Backdrops.compact
            ForEach(Array(backdrop.items.enumerated()), id: \.offset) { _, item in
                if item.land == nil, let spot = compact ? item.compact : item.at {
                    BackdropImage(src: item.image.rest, side: Backdrops.side(item.depth, compact: compact), depth: item.depth)
                        .position(x: geo.size.width * CGFloat(spot.x) / 100, y: geo.size.height * CGFloat(spot.y) / 100)
                }
            }
        }
        .allowsHitTesting(false)
        .accessibilityElement(children: .ignore).accessibilityLabel(backdrop.label).accessibilityAddTraits(.isImage)
        .preference(key: BackdropMarks.self, value: BackdropMarks(perches: backdrop.items.compactMap(Perch.init)))
    }
}

private struct BackdropImage: View {
    @Environment(\.look) private var look
    internal let src: String
    internal let side: CGFloat
    internal let depth: UInt8

    internal var body: some View {
        let near = CGFloat(depth) / 100
        let soft = max(0, 25 - CGFloat(depth)) / 25 * Backdrops.blur
        Picture(src: src, alt: nil, fit: true)
            .frame(width: side, height: side)
            .blur(radius: soft)
            .shadow(color: look.palette.foreground.opacity(Backdrops.shade), radius: near * Backdrops.lift, y: near * Backdrops.lift)
            .accessibilityHidden(true)
    }
}

internal struct Perch: Equatable {
    internal let on: String
    internal let x: CGFloat
    internal let src: String

    internal init?(_ item: BackdropItem) {
        guard let land = item.land else { return nil }
        on = land.on
        x = CGFloat(land.x) / 100
        src = item.image.rest
    }
}

/// What a screen's backdrops need to draw their perches: the landing items and the bounds of the blocks they land on.
internal struct BackdropMarks: PreferenceKey {
    internal static let defaultValue = Self()
    internal var perches: [Perch] = []
    internal var targets: [String: Anchor<CGRect>] = [:]

    internal static func reduce(value: inout Self, nextValue: () -> Self) {
        let next = nextValue()
        value.perches += next.perches
        value.targets.merge(next.targets) { $1 }
    }
}

internal enum Backdrops {
    internal static let compact = Token.s4 * 37.5
    internal static let blur = Token.s4 * 0.1875
    internal static let lift = Token.s4 * 0.375
    internal static let shade = 0.18

    internal static func side(_ depth: UInt8, compact: Bool) -> CGFloat {
        let (far, near) = compact ? (Token.s4, Token.s4 * 3.5) : (Token.s4 * 1.625, Token.s4 * 5.75)
        return far + (near - far) * CGFloat(depth) / 100
    }

    /// The ids a screen's backdrop items land on.
    internal static func targets(_ v: JSONValue) -> Set<String> {
        switch v {
        case .array(let xs): xs.reduce(into: []) { $0.formUnion(targets($1)) }
        case .object(let o):
            o.values.reduce(into: Set(o["land"]?.string("on").map { [$0] } ?? [])) { $0.formUnion(targets($1)) }
        default: []
        }
    }
}

extension EnvironmentValues {
    @Entry internal var landing: Set<String> = []
}

/// A block a backdrop item lands on: its bounds go to the screen's perch overlay.
internal struct Landing: ViewModifier {
    @Environment(\.landing) private var landing
    internal let id: String?

    internal func body(content: Content) -> some View {
        if let id, landing.contains(id) {
            content.anchorPreference(key: BackdropMarks.self, value: .bounds) { BackdropMarks(targets: [id: $0]) }
        } else {
            content
        }
    }
}

/// The screen's perches: each landing item on its target's top edge, at its `x` along it, at depth 100.
internal struct Perches: ViewModifier {
    internal let screen: JSONValue

    internal func body(content: Content) -> some View {
        content.environment(\.landing, Backdrops.targets(screen)).overlayPreferenceValue(BackdropMarks.self) { marks in
            GeometryReader { geo in
                let side = Backdrops.side(100, compact: geo.size.width < Backdrops.compact)
                ForEach(Array(marks.perches.enumerated()), id: \.offset) { _, perch in
                    if let at = marks.targets[perch.on] {
                        let box = geo[at]
                        BackdropImage(src: perch.src, side: side, depth: 100)
                            .position(x: box.minX + box.width * perch.x, y: box.minY - side / 2)
                    }
                }
            }
            .allowsHitTesting(false)
        }
    }
}
