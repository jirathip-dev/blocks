import Foundation

/// An avatar's pose: a turn in degrees about its bottom centre and a lift in rises, up negative.
public struct MoodPose: Equatable, Sendable {
    public var turn: Double
    public var lift: Double

    /// The pose at rest.
    public static let rest = MoodPose(turn: 0, lift: 0)

    /// A pose from its turn and lift.
    public init(turn: Double, lift: Double) {
        self.turn = turn
        self.lift = lift
    }
}

extension Mood {
    /// The beats a changed avatar takes to ease back to rest before its new mood plays.
    public static let back: Double = 2

    private var table: (keys: [(Double, Double, Double)], length: Double, loops: Bool)? {
        switch self {
        case .curious:
            ([(0, 0, 0), (8, -10, -0.25), (44, -10, -0.25), (52, 7, -0.25), (88, 7, -0.25), (96, 0, 0), (100, 0, 0)], 20, true)
        case .busy: ([(0, 0, 0), (12.5, 16, 0.5), (25, 0, 0), (37.5, 16, 0.5), (50, 0, 0), (100, 0, 0)], 8, true)
        case .happy: ([(0, 0, 0), (16.6, 0, -1.5), (33.3, 0, 0), (50, 0, -1), (66.6, 0, 0), (83.3, 0, -0.5), (100, 0, 0)], 6, false)
        case .needsYou: ([(0, 0, 0), (4, -6, 0), (8, 6, 0), (12, -4, 0), (16, 3, 0), (20, 0, 0), (100, 0, 0)], 20, true)
        default: nil
        }
    }

    /// The pose `beats` after the mood started, each segment between keyframes run on `ease`.
    public func pose(_ beats: Double, ease: (Double) -> Double = { $0 }) -> MoodPose {
        guard let (keys, length, loops) = table else { return .rest }
        let k = max(beats, 0) / length
        let at = (loops ? k - k.rounded(.down) : min(k, 1)) * 100
        guard let i = keys.indices.dropFirst().first(where: { at <= keys[$0].0 }) else { return .rest }
        let (a, b) = (keys[i - 1], keys[i])
        let t = ease(min(max((at - a.0) / (b.0 - a.0), 0), 1))
        return MoodPose(turn: a.1 + (b.1 - a.1) * t, lift: a.2 + (b.2 - a.2) * t)
    }

    /// The pose `beats` after the avatar changed to this mood from `was`: it eases back to rest over `back` beats, then plays.
    public func after(_ was: MoodPose, _ beats: Double, ease: (Double) -> Double = { $0 }) -> MoodPose {
        if beats >= Self.back { return pose(beats - Self.back, ease: ease) }
        let t = 1 - ease(min(max(beats / Self.back, 0), 1))
        return MoodPose(turn: was.turn * t, lift: was.lift * t)
    }

    /// Whether the avatar still moves `beats` after the mood started: a loop always, `happy` till its hops end, `idle` never.
    public func moves(_ beats: Double) -> Bool {
        guard let (_, length, loops) = table else { return false }
        return loops || beats < length
    }
}
