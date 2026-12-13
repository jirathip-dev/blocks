import Foundation

private let named: [(String, Nudge)] = [("Wider", Nudge(.right)), ("Narrower", Nudge(.left))]

extension Section: Rules {
    private func fit(_ w: Int) -> UInt32 {
        let lo = Int(column?.min ?? 0)
        let hi = max(Int(column?.max ?? UInt32.max), lo)
        return UInt32(min(max(w, lo), hi))
    }

    /// A column's width rules, as the crate's: a grab is its own id, a reach the px its edge moved outward.
    public func word(_ grab: String) -> Word? { stretch != nil && column?.width != nil && id == grab ? .stretch : nil }

    public func start(_ grab: String) -> UInt32? { word(grab).flatMap { _ in column?.width } }

    public func candidate(_ grab: String, _ reach: Int) -> UInt32? { start(grab).map { fit(Int($0) + reach) } }

    public func nudge(_ grab: String, from: UInt32, by: Nudge) -> UInt32? {
        guard word(grab) != nil else { return nil }
        let step = by.big ? 64 : 16
        let to: UInt32
        switch by.dir {
        case .right: to = fit(Int(from) + step)
        case .left: to = fit(Int(from) - step)
        case .up, .down: return nil
        }
        return to == from ? nil : to
    }

    public func steps(_ grab: String) -> [(String, Nudge)] {
        guard let s = start(grab) else { return [] }
        return named.filter { nudge(grab, from: s, by: $0.1) != nil }
    }

    public func says(_ grab: String, _ change: UInt32) -> String { "\(header ?? grab), \(change) px" }
}

private let stages: [(String, Nudge)] = [
    ("Move to previous stage", Nudge(.left)), ("Move to next stage", Nudge(.right)),
    ("Move to first stage", Nudge(.left, big: true)), ("Move to last stage", Nudge(.right, big: true)),
]

extension Section {
    /// A board's lanes: its sections that have an id.
    public var lanes: [Section] { blocks.compactMap { if case .section(let s) = $0, s.id != nil { s } else { nil } } }

    /// A lane's cards: its own card blocks and its lists' card rows, in order.
    public var cards: [Card] {
        blocks.flatMap { if case .list(let l) = $0 { l.rows } else { [$0] } }
            .compactMap { if case .card(let c) = $0, c.id != nil { c } else { nil } }
    }
}

/// What a board's move sends, as the crate's `CardMove`: the card and the lane it goes to.
public struct CardMove: Equatable, Sendable {
    public let card: String
    public let lane: String

    /// A move of `card` to `lane`.
    public init(card: String, lane: String) {
        (self.card, self.lane) = (card, lane)
    }
}

/// A board's move rules over a section with `move`, as the crate's `Board`: a grab is a card id, a reach a number of lanes.
public struct Board: Rules {
    public let section: Section

    /// The rules of `section` as a board.
    public init(_ section: Section) { self.section = section }

    private func lane(_ card: String) -> Int? { section.lanes.firstIndex { $0.cards.contains { $0.id == card } } }

    private func to(_ card: String, _ at: Int) -> CardMove? {
        let lanes = section.lanes
        return lanes.indices.contains(at) ? lanes[at].id.map { CardMove(card: card, lane: $0) } : nil
    }

    private func at(_ change: CardMove) -> Int? { section.lanes.firstIndex { $0.id == change.lane } }

    public func word(_ grab: String) -> Word? { section.move != nil && lane(grab) != nil ? .move : nil }

    public func start(_ grab: String) -> CardMove? {
        guard word(grab) != nil, let at = lane(grab) else { return nil }
        return to(grab, at)
    }

    public func candidate(_ grab: String, _ reach: Int) -> CardMove? {
        guard word(grab) != nil, let from = lane(grab) else { return nil }
        return to(grab, min(max(from + reach, 0), section.lanes.count - 1))
    }

    public func nudge(_ grab: String, from: CardMove, by: Nudge) -> CardMove? {
        guard word(grab) != nil, let at = at(from) else { return nil }
        let last = section.lanes.count - 1
        switch by.dir {
        case .left: return at == 0 ? nil : to(grab, by.big ? 0 : at - 1)
        case .right: return at == last ? nil : to(grab, by.big ? last : at + 1)
        case .up, .down: return nil
        }
    }

    public func steps(_ grab: String) -> [(String, Nudge)] {
        guard let s = start(grab) else { return [] }
        return stages.filter { nudge(grab, from: s, by: $0.1) != nil }
    }

    public func says(_ grab: String, _ change: CardMove) -> String {
        let lanes = section.lanes
        let at = at(change) ?? 0
        let lane = lanes.indices.contains(at) ? lanes[at].header ?? change.lane : change.lane
        let title = lanes.flatMap(\.cards).first { $0.id == grab }?.title ?? grab
        return "\(title), \(lane), \(at + 1) of \(lanes.count)"
    }
}
