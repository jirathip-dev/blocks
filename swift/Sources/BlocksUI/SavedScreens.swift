import Blocks
import Foundation

/// The screens an app lets BlocksUI keep on disk with their rev, so a launch draws them before the stream answers; no other is written.
public struct SavedScreens: Sendable {
    private let dir: URL
    private var kept: Set<String> = []

    /// Saved screens under `dir`, the caches folder by default; none is kept until `keep` names it.
    public init(in dir: URL = .cachesDirectory.appending(path: "blocks-screens")) { self.dir = dir }

    /// Lets key `k`'s screen be saved: the one line an app adds per screen.
    public mutating func keep(_ k: String) { kept.insert(k) }

    /// Opens each kept key `replica` has open on its saved screen; one from another version, or one that no longer decodes, is deleted.
    public func restore(into replica: inout Replica) {
        for k in replica.have.map(\.k) where kept.contains(k) {
            guard let data = try? Data(contentsOf: file(k)) else { continue }
            if let s = try? JSONDecoder().decode(SavedScreen.self, from: data), replica.restore(k, s) { continue }
            try? FileManager.default.removeItem(at: file(k))
        }
    }

    /// Writes each kept key's screen and rev as `replica` holds them now.
    public func save(_ replica: Replica) throws {
        try FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
        for k in kept {
            guard let s = replica.saved(k) else { continue }
            try JSONEncoder().encode(s).write(to: file(k), options: .atomic)
        }
    }

    private func file(_ k: String) -> URL {
        dir.appending(path: (k.addingPercentEncoding(withAllowedCharacters: .alphanumerics) ?? k) + ".json")
    }
}
