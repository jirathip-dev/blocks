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
