import Blocks
import SwiftUI

/// Which edges along one scroll axis currently hide scrolled-off content.
internal struct ScrollFadeEdges: Equatable, Sendable {
    internal static let epsilon: CGFloat = Token.ring
    internal static let depth: CGFloat = Scale.icon
    internal var start: Bool
    internal var end: Bool

    internal static func compute(
        offset: CGFloat, container: CGFloat, content: CGFloat, epsilon: CGFloat = Self.epsilon
    ) -> Self {
        let overflow = content - container
        guard overflow > epsilon else { return Self(start: false, end: false) }
        let at = min(overflow, max(0, offset))
        return Self(start: at > epsilon, end: overflow - at > epsilon)
    }
}

/// Bottom-follow state of a streaming viewport.
internal struct ScrollFollowState: Equatable, Sendable {
    internal static let near: CGFloat = 44 + Scale.pad
    internal var following: Bool
    internal var unread: Bool
    internal var jumping: Bool

    internal init(following: Bool = true, unread: Bool = false, jumping: Bool = false) {
        (self.following, self.unread, self.jumping) = (following, unread, jumping)
    }

    internal static func bottomGap(offset: CGFloat, container: CGFloat, content: CGFloat) -> CGFloat {
        max(0, content - container - offset)
    }

    internal mutating func geometryChanged(
        from old: ScrollMetrics, to now: ScrollMetrics, near: CGFloat = Self.near
    ) -> Bool {
        guard now.overflow > ScrollFadeEdges.epsilon else {
            jumping = false
            return false
        }
        let tol = ScrollFadeEdges.epsilon / 4
        if jumping {
            if now.gap <= near {
                jumping = false
            } else if now.offset < old.offset - tol {
                jumping = false
                following = false
            }
            return false
        }
        if !following {
            if now.gap <= near {
                following = true
                unread = false
            }
            return false
        }
        let grew = max(0, now.overflow - old.overflow)
        if grew > tol && now.offset >= old.offset - tol && now.gap <= max(near, old.gap) + grew + tol {
            return now.gap > ScrollFadeEdges.epsilon
        }
        if now.gap > near {
            following = false
        }
        return false
    }

    internal mutating func arrived() {
        if !following { unread = true }
    }

    internal mutating func jumped() {
        following = true
        unread = false
        jumping = true
    }
}

internal struct ScrollMetrics: Equatable, Sendable {
    internal var offset: CGFloat = 0
    internal var container: CGFloat = 0
    internal var content: CGFloat = 0

    internal var overflow: CGFloat { max(0, content - container) }
    internal var gap: CGFloat { ScrollFollowState.bottomGap(offset: offset, container: container, content: content) }
    internal var edges: ScrollFadeEdges { ScrollFadeEdges.compute(offset: offset, container: container, content: content) }
}


/// Applies subtle alpha edge fades only on scroll edges that have hidden content.
internal struct ScrollEdgeFade: ViewModifier {
    @Environment(\.look) private var look
    @State private var edges = ScrollFadeEdges(start: false, end: false)
    internal let axis: Axis
    internal var startDepth: CGFloat = ScrollFadeEdges.depth
    internal var endDepth: CGFloat = ScrollFadeEdges.depth

    internal func body(content: Content) -> some View {
        content
            .onScrollGeometryChange(for: ScrollFadeEdges.self) { g in
                switch axis {
                case .horizontal:
                    ScrollFadeEdges.compute(
                        offset: g.contentOffset.x + g.contentInsets.leading,
                        container: g.containerSize.width,
                        content: g.contentSize.width)
                case .vertical:
                    ScrollFadeEdges.compute(
                        offset: g.contentOffset.y + g.contentInsets.top,
                        container: g.containerSize.height,
                        content: g.contentSize.height)
                }
            } action: { _, now in
                edges = now
            }
            .mask { ScrollFadeMask(axis: axis, edges: edges, startDepth: startDepth, endDepth: endDepth, solid: look.palette.foreground) }
    }
}

internal struct ScrollFadeMask: View {
    internal let axis: Axis
    internal let edges: ScrollFadeEdges
    internal let startDepth: CGFloat
    internal let endDepth: CGFloat
    internal let solid: Color

    internal var body: some View {
        if !edges.start && !edges.end {
            solid
        } else {
            GeometryReader { g in
                let span = max(axis == .horizontal ? g.size.width : g.size.height, 1)
                let half = span / 2
                let startAt = edges.start ? min(half, startDepth) / span : 0
                let endAt = edges.end ? 1 - min(half, endDepth) / span : 1
                LinearGradient(
                    stops: stops(startAt: startAt, endAt: endAt),
                    startPoint: axis == .horizontal ? .leading : .top,
                    endPoint: axis == .horizontal ? .trailing : .bottom)
            }
        }
    }

    private func stops(startAt: CGFloat, endAt: CGFloat) -> [Gradient.Stop] {
        var out: [Gradient.Stop] = []
        if edges.start {
            out.append(.init(color: .clear, location: 0))
            out.append(.init(color: solid, location: startAt))
        } else {
            out.append(.init(color: solid, location: 0))
        }
        if edges.end {
            out.append(.init(color: solid, location: endAt))
            out.append(.init(color: .clear, location: 1))
        } else {
            out.append(.init(color: solid, location: 1))
        }
        return out
    }
}

/// Floating glass pill that returns a paused streaming viewport to the bottom.
internal struct JumpToLatestPill: View {
    @Environment(\.look) private var look
    @Environment(\.accessibilityReduceTransparency) private var opaque
    internal let unread: Bool
    internal let wide: Bool
    internal let action: () -> Void

    internal var body: some View {
        Button(action: action) {
            HStack(spacing: Token.s2) {
                Image(systemName: "arrow.down")
                    .ui(Scale.glyph, .semibold, look)
                    .accessibilityHidden(true)
                Text("Jump to latest").ui(Token.meta, .semibold, look)
                if unread {
                    Circle()
                        .fill(look.palette.lead)
                        .frame(width: Scale.gap, height: Scale.gap)
                        .accessibilityHidden(true)
                }
            }
            .foregroundStyle(look.palette.foreground)
            .padding(.horizontal, wide ? Token.s2 + Scale.pad : Token.s4)
            .frame(minHeight: wide ? Scale.faces.row : 44)
            .contentShape(Capsule())
            .modifier(JumpPillSurface(opaque: opaque))
        }
        .buttonStyle(.plain)
        .accessibilityLabel(unread ? "Jump to latest, new messages" : "Jump to latest")
        .accessibilityIdentifier("jump-to-latest")
    }
}

private struct JumpPillSurface: ViewModifier {
    @Environment(\.look) private var look
    let opaque: Bool

    @ViewBuilder func body(content: Content) -> some View {
        if opaque {
            content.background(look.palette.card, in: Capsule()).overlay(Capsule().strokeBorder(look.palette.edge, lineWidth: 1))
        } else {
            content.surface(look, radius: 44, floating: true)
        }
    }
}

private struct SendFollowKey: EnvironmentKey {
    fileprivate static let defaultValue: (@MainActor () -> Void)? = nil
}

extension EnvironmentValues {
    internal var onSendFollow: (@MainActor () -> Void)? {
        get { self[SendFollowKey.self] }
        set { self[SendFollowKey.self] = newValue }
    }
}
