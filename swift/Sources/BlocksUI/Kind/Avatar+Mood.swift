import Blocks
import SwiftUI

/// What each avatar last drew: its mood, when that mood started and the pose it changed from.
@MainActor internal final class Moods {
    internal static let shared = Moods()
    private var seen: [String: Seen] = [:]

    internal struct Seen {
        internal let mood: Mood
        internal let born: Date
        internal let was: MoodPose?
    }

    internal func saw(_ key: String, _ mood: Mood, at now: Date, _ motion: MoodMotion) -> Seen {
        if let s = seen[key], s.mood == mood { return s }
        let was = seen[key].map { motion.pose($0, at: now) }
        let s = Seen(mood: mood, born: now, was: was)
        seen[key] = s
        return s
    }
}

/// How a look moves a mood: still under Reduce Motion or `motion: 0`, else on its beat and ease.
internal struct MoodMotion {
    internal let still: Bool
    internal let beat: Double
    internal let ease: (Double) -> Double

    internal init(still: Bool, beat: Double, ease: [Double]) {
        self.still = still || beat <= 0
        self.beat = beat
        self.ease = curve(ease)
    }

    internal func pose(_ s: Moods.Seen, at now: Date) -> MoodPose {
        guard !still else { return .rest }
        let beats = now.timeIntervalSince(s.born) / beat
        if let was = s.was { return s.mood.after(was, beats, ease: ease) }
        return s.mood.pose(beats, ease: ease)
    }

    internal func moves(_ s: Moods.Seen, at now: Date) -> Bool {
        guard !still else { return false }
        let beats = now.timeIntervalSince(s.born) / beat
        guard s.was != nil else { return s.mood.moves(beats) }
        return beats < Mood.back || s.mood.moves(beats - Mood.back)
    }
}

private func curve(_ points: [Double]) -> (Double) -> Double {
    if points.count == 4 {
        let c = UnitCurve.bezier(
            startControlPoint: UnitPoint(x: points[0], y: points[1]), endControlPoint: UnitPoint(x: points[2], y: points[3]))
        return { c.value(at: $0) }
    }
    guard points.count > 1 else { return { $0 } }
    return { t in
        let x = min(max(t, 0), 1) * Double(points.count - 1)
        let i = min(Int(x), points.count - 2)
        return points[i] + (points[i + 1] - points[i]) * (x - Double(i))
    }
}

private struct Moved: ViewModifier {
    @Environment(\.fixedNow) private var fixed
    @Environment(\.look) private var look
    @Environment(\.accessibilityReduceMotion) private var reduce
    let key: String
    let mood: Mood
    let rise: CGFloat
    let round: Bool

    func body(content: Content) -> some View {
        let tiles = look.tiles ?? .default
        let motion = MoodMotion(still: reduce || look.still || look.motion == 0, beat: tiles.settle * look.motion, ease: look.easing)
        let now = fixed.orNow
        let seen = Moods.shared.saw(key, mood, at: now, motion)
        TimelineView(.animation(paused: !motion.moves(seen, at: now))) { ctx in
            let p = motion.pose(seen, at: fixed ?? ctx.date)
            content.overlay { if mood == .needsYou { ring } }
                .rotationEffect(.degrees(p.turn), anchor: .bottom).offset(y: p.lift * rise)
        }
    }

    @ViewBuilder private var ring: some View {
        let width = Token.ring * 1.5
        if round {
            Circle().strokeBorder(look.palette.amber, lineWidth: Token.ring).padding(-width)
        } else {
            RoundedRectangle(cornerRadius: look.radius(Scale.pad) + width).strokeBorder(look.palette.amber, lineWidth: Token.ring)
                .padding(-width)
        }
    }
}

extension View {
    /// Moves the avatar under `key` by its `mood`, lifting by `rise`; `round` draws a needs-you ring as a circle.
    @ViewBuilder internal func moved(_ key: String, _ mood: Mood?, rise: CGFloat, round: Bool) -> some View {
        if let mood { modifier(Moved(key: key, mood: mood, rise: rise, round: round)) } else { self }
    }
}
