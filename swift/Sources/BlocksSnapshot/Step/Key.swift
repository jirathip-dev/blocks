import Blocks

extension Run {
    mutating func press(_ step: Step) {
        switch step {
        case .key(let k):
            guard k.via != .row, let t = typing(k.id) else { return out.dropped.append("key \(k.key)") }
            t.focus()
            if !t.press(Press(key: k.key, ctrl: k.ctrl, alt: k.alt, shift: k.shift, apple: true)) { t.type(k.key) }
        case .paste(let p):
            guard let t = typing(p.id) else { return out.dropped.append("paste \(p.id)") }
            t.focus()
            t.paste(p.text)
        default: return
        }
        flush()
    }
}
