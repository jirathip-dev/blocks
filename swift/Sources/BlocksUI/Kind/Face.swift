import Blocks
import SwiftUI

internal struct FaceBlock: View {
    internal let block: Blocks.Face

    internal var body: some View {
        FaceGlyph(mask: Mask.of(block.face?.rawValue, seed: block.name), state: Mask.loop(block.state?.rawValue))
    }
}

internal struct Mask: Equatable {
    internal let name: String
    internal let left: String
    internal let right: String
    internal let eye: String
    internal let mouth: String

    private static let kook = Mask(name: "kook", left: "(", right: ")", eye: "°", mouth: "v")
    internal static let all: [Mask] = [
        kook, Mask(name: "owo", left: "|", right: "|", eye: "o", mouth: "w"),
        Mask(name: "zap", left: "<", right: ">", eye: "0", mouth: "_"),
        Mask(name: "tin", left: "/", right: "\\", eye: "o", mouth: "-"),
        Mask(name: "bit", left: "[", right: "]", eye: "o", mouth: "_"),
        Mask(name: "dj", left: "d", right: "b", eye: "·", mouth: "_"),
        Mask(name: "moss", left: "{", right: "}", eye: "•", mouth: "."),
        Mask(name: "cat", left: "=", right: "=", eye: "o", mouth: "."),
    ]
    private static let holds: [String: [Int]] = [
        "idle": [2200, 120, 900, 120, 1400, 700], "working": Array(repeating: 110, count: 8),
        "done": [500, 260, 500, 260, 900], "needs": Array(repeating: 420, count: 4), "fail": [1800, 1800],
    ]

    /// The face a block wears: its `face` when it is one of the eight, else the one `seed` picks.
    internal static func of(_ face: String?, seed: String) -> Mask {
        all.first { $0.name == face } ?? all[Int(fnv(seed) % UInt32(all.count))]
    }

    /// The loop a state plays: `merged` plays `done`'s, an unknown state `idle`'s.
    internal static func loop(_ state: String?) -> String {
        state == "merged" ? "done" : state.flatMap { holds[$0] == nil ? nil : $0 } ?? "idle"
    }

    internal static func holds(_ state: String) -> [Int] { holds[state] ?? [] }

    internal func frames(_ state: String) -> [String] {
        let at = { (eye: String, mouth: String, left: String, right: String) in "\(left)\(eye)\(mouth)\(eye)\(right)" }
        switch state {
        case "working":
            return ["-", "\\", "|", "/", "-", "\\", "|", "/"].enumerated().map { at($0 < 4 ? eye : "°", $1, left, right) }
        case "done":
            let (up, hop) = (at("^", mouth, left, right), at("^", "v", "\\", "/"))
            return [up, hop, up, hop, up]
        case "needs":
            return [at("O", "o", "!", right), at("O", "o", left, "!"), at("O", "o", left, right), at("O", "o", "!", right)]
        case "fail":
            return [at("x", mouth, left, right), at("x", ".", left, right)]
        default:
            let (open, shut) = (at(eye, mouth, left, right), at("-", mouth, left, right))
            return [open, shut, open, shut, open, at(".", mouth, left, right)]
        }
    }

    internal func ink(_ palette: Palette) -> Color {
        let inks: [String: Color] = [
            "kook": palette.amber, "owo": palette.purple, "zap": palette.cyan, "tin": palette.foreground,
            "bit": palette.link, "dj": palette.lead, "moss": palette.green,
        ]
        return inks[name] ?? palette.link.mix(with: palette.purple, by: Scale.blink)
    }
}

internal struct FaceGlyph: View {
    @Environment(\.look) private var look
    internal let mask: Mask
    internal let state: String

    internal var body: some View {
        let palette = look.palette
        let frames = mask.frames(state)
        let ink = state == "fail" ? mask.ink(palette).mix(with: palette.mute, by: Scale.blink) : mask.ink(palette)
        let edge = state == "needs" ? palette.amber : state == "fail" ? palette.red : mask.ink(palette)
        Looped(holds: Mask.holds(state)) { frames.indices.contains($0) ? Text(frames[$0]) : Text("") }
            .font(.system(size: Scale.meta, weight: .bold, design: .monospaced)).foregroundStyle(ink)
            .fixedSize().padding(.horizontal, Scale.pad).frame(minWidth: 44, minHeight: 44)
            .overlay(Rectangle().strokeBorder(edge, lineWidth: 1))
    }
}
