import Blocks
import SwiftUI

internal enum Kbd {
    internal static func resolve(_ key: String) -> String {
        switch key.lowercased() {
        case "mod": "⌘"
        case "ctrl": "⌃"
        case "alt": "⌥"
        case "shift": "⇧"
        default: key
        }
    }

    internal static func ariaLabel(_ keys: [String]) -> String {
        keys.map { raw in
            let k = resolve(raw)
            switch k {
            case "⌘": return "Command"
            case "⇧": return "Shift"
            case "⌥": return "Option"
            case "⌃": return "Control"
            case "↩": return "Return"
            case "⌫": return "Delete"
            case "Esc": return "Escape"
            default: return k
            }
        }
        .joined(separator: " ")
    }

    internal static func hint(_ keys: [String]?) -> String {
        guard let keys, !keys.isEmpty else { return "" }
        return ariaLabel(keys)
    }
}

internal enum KbdTone {
    case plain, primary, destructive
}

internal struct KbdCaps: View {
    @Environment(\.look) private var look
    #if os(iOS)
        @Environment(\.horizontalSizeClass) private var sizeClass
    #endif
    internal let keys: [String]
    internal var tone: KbdTone = .plain
    internal var prose = false

    private var visible: Bool {
        guard !keys.isEmpty else { return false }
        if prose { return true }
        #if os(watchOS)
            return false
        #elseif os(iOS)
            return sizeClass != .compact
        #else
            return true
        #endif
    }

    internal var body: some View {
        if visible {
            let palette = look.palette
            let fg: Color =
                switch tone {
                case .plain: palette.mute
                case .primary: palette.background
                case .destructive: palette.red
                }
            let bg: Color =
                switch tone {
                case .plain, .destructive: palette.card
                case .primary: palette.background.opacity(Token.wash)
                }
            let stroke: Color =
                switch tone {
                case .plain: palette.edge
                case .primary: palette.background.opacity(Token.wash)
                case .destructive: palette.red.opacity(Token.wash)
                }
            let corner = look.radius(Scale.pad)
            let caps = HStack(spacing: Token.ring) {
                ForEach(Array(keys.enumerated()), id: \.offset) { _, key in
                    Text(Kbd.resolve(key))
                        .font(.system(size: Scale.count, weight: .medium, design: .monospaced))
                        .foregroundStyle(fg)
                        .padding(.horizontal, Scale.pad)
                        .frame(minWidth: Token.s4, minHeight: Token.s4)
                        .background(bg, in: .rect(cornerRadius: corner))
                        .overlay { RoundedRectangle(cornerRadius: corner).strokeBorder(stroke, lineWidth: 1) }
                }
            }
            if prose {
                caps.accessibilityElement(children: .ignore).accessibilityLabel(Kbd.ariaLabel(keys))
            } else {
                caps.accessibilityHidden(true)
            }
        }
    }
}

extension Affix {
    internal var textPart: String? {
        switch self {
        case .string(let s): s.isEmpty ? nil : s
        case .affixPart(let p): p.text.flatMap { $0.isEmpty ? nil : $0 }
        }
    }

    internal var iconPart: String? {
        if case .affixPart(let p) = self { p.icon.flatMap { $0.isEmpty ? nil : $0 } } else { nil }
    }

    internal var kbdPart: [String]? {
        if case .affixPart(let p) = self, let k = p.kbd, !k.isEmpty { k } else { nil }
    }

    internal var hasKbdOnly: Bool {
        kbdPart != nil && textPart == nil && iconPart == nil
    }
}

internal struct AffixView: View {
    @Environment(\.look) private var look
    internal let affix: Affix
    internal var hideKbd = false

    internal var body: some View {
        let palette = look.palette
        HStack(spacing: Scale.pad) {
            if let icon = affix.iconPart {
                Image(systemName: blocksIconSymbols[icon] ?? icon)
                    .font(.system(size: Scale.glyph, weight: .medium))
                    .foregroundStyle(palette.mute)
                    .accessibilityHidden(true)
            }
            if let text = affix.textPart {
                Text(text)
                    .ui(Scale.cell, .regular, look)
                    .foregroundStyle(palette.mute)
                    .lineLimit(1)
                    .truncationMode(.tail)
            }
            if !hideKbd, let keys = affix.kbdPart {
                KbdCaps(keys: keys)
            }
        }
        .fixedSize(horizontal: true, vertical: false)
    }
}

extension Blocks.Button {
    internal var symbol: String? {
        icon.flatMap { blocksIconSymbols[$0] ?? $0 }
    }
}

extension Act {
    internal var menuLabel: String {
        guard let keys = kbd, !keys.isEmpty else { return label }
        return "\(label)  \(keys.map(Kbd.resolve).joined(separator: " "))"
    }
}

internal struct JoinedBlocks: View {
    internal var label: String?
    internal let items: [(key: ChildKey, item: Block)]

    internal init(label: String? = nil, items: [(key: ChildKey, item: Block)]) {
        (self.label, self.items) = (label, items)
    }

    internal init(label: String? = nil, blocks: [Block]) {
        self.label = label
        self.items = ChildKey.keyed(blocks, \.id).map { ($0.key, $0.item) }
    }

    internal var body: some View {
        JoinedGroup(label: label) {
            ForEach(Array(items.enumerated()), id: \.element.key) { pos, member in
                if pos > 0 { SplitDivider() }
                BlockNode(block: member.item)
            }
        }
    }
}

internal enum BlockStackEntry {
    internal enum Key: Hashable {
        case one(ChildKey)
        case run(ChildKey)
    }

    case one(key: ChildKey, index: Int, item: Block)
    case run(key: ChildKey, name: String, items: [(key: ChildKey, item: Block)])

    internal var id: Key {
        switch self {
        case .one(let key, _, _): .one(key)
        case .run(let key, _, _): .run(key)
        }
    }

    internal static func grouped(_ blocks: [Block]) -> [Self] {
        let keyed = ChildKey.keyed(blocks, \.id)
        var out: [Self] = []
        var i = 0
        while i < keyed.count {
            if let g = keyed[i].item.buttonGroup {
                var j = i + 1
                while j < keyed.count && keyed[j].item.buttonGroup == g { j += 1 }
                if j - i >= 2 {
                    out.append(.run(key: keyed[i].key, name: g, items: keyed[i..<j].map { ($0.key, $0.item) }))
                    i = j
                    continue
                }
            }
            out.append(.one(key: keyed[i].key, index: keyed[i].index, item: keyed[i].item))
            i += 1
        }
        return out
    }
}

