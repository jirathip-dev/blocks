import Blocks
import SwiftUI

extension Look {
    internal var terminal: Bool { name == "terminal" || name == "console" }
}

internal func fnv(_ seed: String) -> UInt32 {
    seed.utf8.reduce(UInt32(0x811c_9dc5)) { ($0 ^ UInt32($1)) &* 0x0100_0193 }
}

internal struct Looped<Content: View>: View {
    @Environment(\.look) private var look
    @Environment(\.accessibilityReduceMotion) private var reduce
    internal let holds: [Int]
    internal var phase: Double = 0
    @ViewBuilder internal let content: (Int) -> Content

    internal var body: some View {
        if reduce || look.still {
            content(0)
        } else {
            Clocked(every: Scale.tick) { now in content(Self.frame(holds, at: now.timeIntervalSinceReferenceDate, phase)) }
        }
    }

    internal static func frame(_ holds: [Int], at seconds: Double, _ phase: Double) -> Int {
        let total = holds.reduce(0, +)
        guard total > 0 else { return 0 }
        var at = (Int(seconds * 1000) + Int(phase * Double(total))) % total
        for (index, hold) in holds.enumerated() {
            if at < hold { return index }
            at -= hold
        }
        return 0
    }
}

internal struct TermGlyph: View {
    @Environment(\.look) private var look
    internal let state: String
    internal let seed: String

    private static let loops: [String: (String, String, [Int])] = [
        "idle": ("-.-", "-_-", [2000, 400]), "working": ("~o=", "=o~", [350, 350]),
        "done": ("\\o/", "|o|", [600, 600]), "merged": ("\\o/", "|o|", [600, 600]),
        "needs": ("(!)", "[!]", [420, 420]), "fail": ("x_x", "x.x", [900, 900]),
    ]

    internal static func draws(_ state: String?) -> Bool { state.map { loops[$0] != nil } ?? false }

    internal var body: some View {
        let (still, moved, holds) = Self.loops[state] ?? ("", "", [])
        let palette = look.palette
        let ink: [String: Color] = ["idle": palette.mute, "needs": palette.amber, "fail": palette.red]
        Looped(holds: holds, phase: Double(fnv(seed) % 1000) / 1000) { Text($0 == 0 ? still : moved) }
            .font(.system(size: Scale.meta, weight: .bold, design: .monospaced))
            .foregroundStyle(ink[state] ?? palette.green).fixedSize()
    }
}

internal struct BoxHeader<Label: View>: View {
    @Environment(\.look) private var look
    @ViewBuilder internal let label: Label

    internal var body: some View {
        let palette = look.palette
        HStack(spacing: Scale.gap) {
            Text("┌─").font(.system(size: Scale.meta, design: .monospaced))
            label
            Rectangle().fill(palette.edge).frame(height: 1).frame(maxWidth: .infinity)
                .overlay(alignment: .topTrailing) { Rectangle().fill(palette.edge).frame(width: 1, height: Token.s2) }
        }
        .foregroundStyle(palette.amber)
    }
}

internal struct BoxTitle: ViewModifier {
    @Environment(\.look) private var look

    internal func body(content: Content) -> some View {
        if look.terminal {
            let palette = look.palette
            let corner = { (glyph: String) in
                Text(glyph).font(.system(size: Scale.meta, design: .monospaced)).foregroundStyle(palette.amber)
                    .background(palette.background)
            }
            content.padding(.horizontal, Token.s2).padding(.vertical, Scale.gap)
                .overlay(Rectangle().strokeBorder(palette.edge, lineWidth: 1))
                .overlay(alignment: .topLeading) { corner("┌").offset(x: -Scale.pad, y: -Scale.gap) }
                .overlay(alignment: .bottomTrailing) { corner("┘").offset(x: Scale.pad, y: Scale.gap) }
        } else {
            content
        }
    }
}
