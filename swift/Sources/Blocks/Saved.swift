/// A key's screen as saved to disk: the wire version and epoch it synced under, its rev and the screen.
public struct SavedScreen: Codable, Equatable, Sendable {
    public let v: UInt8
    public let epoch: String
    public let rev: UInt64
    public let screen: Block
}

extension Replica {
    /// Key `k` as a `SavedScreen`, once a stream has synced it.
    public func saved(_ k: String) -> SavedScreen? {
        guard let epoch, let held = keys[k], let rev = held.rev, let screen = held.screen else { return nil }
        return SavedScreen(v: v, epoch: epoch, rev: rev, screen: screen)
    }

    /// Opens key `k` on a saved screen, so it draws at once and the next `have` holds its rev; one from another wire version is refused.
    public mutating func restore(_ k: String, _ s: SavedScreen) -> Bool {
        guard s.v == v, outdated == nil, (try? JSONValue(s.screen))?.drifted == false else { return false }
        guard keys[k]?.screen == nil else { return true }
        if epoch == nil { epoch = s.epoch }
        keys[k] = Held(rev: epoch == s.epoch ? s.rev : nil, screen: s.screen)
        return true
    }
}

extension JSONValue {
    var drifted: Bool {
        guard case .object(var o) = self else { return false }
        for key in Block.walked { if case .array? = o[key] { o[key] = .array([]) } }
        return !Self.object(o).fits || Block.walked.contains { list($0).contains(where: \.drifted) }
    }
}
