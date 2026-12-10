import Blocks
import SwiftUI

#if os(iOS)
    import GameController
#endif

internal struct KeyrowBlock: View {
    @Environment(\.look) private var look
    #if os(iOS)
        @Environment(\.horizontalSizeClass) private var size
        private var hidden: Bool { size == .regular || GCKeyboard.coalesced != nil }
    #else
        private let hidden = false
    #endif
    @State private var latch = KeyLatch()
    private let fire = Fire()
    internal let block: Keyrow

    internal var body: some View {
        if !hidden {
            HStack(spacing: Scale.pad) {
                ForEach(KeyLatch.keys, id: \.key) { key in
                    Button {
                        if let values = latch.tap(key.key) {
                            fire(Source(action: block.action), action: block.action, values: values)
                        }
                    } label: {
                        cap(key.label, on: key.key == "ctrl" && latch.ctrl)
                    }
                    .buttonStyle(.plain).accessibilityLabel(key.key)
                    .accessibilityAddTraits(key.key == "ctrl" && latch.ctrl ? .isSelected : [])
                }
            }
            .padding(Scale.pad).frame(maxWidth: .infinity).background(look.palette.background)
        }
    }

    private func cap(_ label: String, on: Bool) -> some View {
        let palette = look.palette
        return Text(label).font(.system(size: Token.fs, weight: on ? .bold : .regular, design: .monospaced))
            .lineLimit(1).minimumScaleFactor(Scale.blink).frame(maxWidth: .infinity, minHeight: 44)
            .foregroundStyle(on ? palette.background : palette.foreground)
            .background(on ? palette.lead : palette.card, in: .rect(cornerRadius: look.radius(Scale.pad)))
            .overlay(RoundedRectangle(cornerRadius: look.radius(Scale.pad)).strokeBorder(on ? palette.lead : palette.edge, lineWidth: 1))
            .contentShape(.rect)
    }
}

internal struct KeyLatch: Equatable {
    internal static let keys: [(label: String, key: String)] = [
        ("esc", "esc"), ("tab", "tab"), ("ctrl", "ctrl"), ("←", "left"), ("↑", "up"), ("↓", "down"), ("→", "right"),
        ("/", "/"), ("|", "|"), ("~", "~"), ("-", "-"),
    ]
    internal private(set) var ctrl = false

    /// A tap on `key`: `ctrl` latches or lets go and sends nothing; any other key sends its name and the latch, then lets go.
    internal mutating func tap(_ key: String) -> [String: JSONValue]? {
        if key == "ctrl" {
            ctrl.toggle()
            return nil
        }
        defer { ctrl = false }
        return ["key": .string(key), "ctrl": .bool(ctrl)]
    }
}
