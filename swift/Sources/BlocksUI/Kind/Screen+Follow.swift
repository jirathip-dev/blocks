import Blocks
import Foundation

extension Screen {
    /// Whether this screen's main scroll container should follow new content at the bottom.
    internal var follows: Bool {
        if let follow = self.follow { return follow }
        if focus == true || header?.look == .floating { return true }
        return Self.hasStream(blocks ?? [])
    }

    internal var opensAtMessage: Bool {
        guard let at, !at.isEmpty else { return false }
        return Self.hasMessage(blocks ?? [], id: at)
    }

    internal var streamSignature: Int {
        var hasher = Hasher()
        Self.hashStream(blocks ?? [], into: &hasher)
        return hasher.finalize()
    }

    private static func hasMessage(_ blocks: [Block], id: String) -> Bool {
        blocks.contains { block in
            switch block {
            case .message(let m): m.id == id
            case .section(let s): hasMessage(s.blocks, id: id)
            case .card(let c): hasMessage(c.blocks ?? [], id: id)
            case .list(let l): hasMessage(l.rows, id: id)
            default: false
            }
        }
    }

    private static func hasStream(_ blocks: [Block]) -> Bool {
        blocks.contains { block in
            switch block {
            case .message: true
            case .text(let t): t.streaming == true
            case .prose(let p): p.streaming == true
            case .list(let l): hasStream(l.rows)
            case .card(let c): hasStream(c.blocks ?? [])
            case .section(let s) where s.frame == .window || s.frame == .phone: false
            case .section(let s):
                switch s.side {
                case nil, .bool(false): hasStream(s.blocks)
                default: false
                }
            default: false
            }
        }
    }

    private static func hashStream(_ blocks: [Block], into hasher: inout Hasher) {
        hasher.combine(blocks.count)
        for block in blocks {
            switch block {
            case .message(let m):
                hasher.combine(m.id ?? "")
                hasher.combine(m.blocks?.count ?? 0)
                if let nested = m.blocks { hashStream(nested, into: &hasher) }
            case .text(let t), .prose(let t):
                hashText(t, into: &hasher)
            case .list(let l):
                hashStream(l.rows, into: &hasher)
            case .card(let c):
                hashStream(c.blocks ?? [], into: &hasher)
            case .section(let s):
                hashStream(s.blocks, into: &hasher)
            default:
                hasher.combine(block.id ?? "")
            }
        }
    }

    private static func hashText(_ t: Blocks.Text, into hasher: inout Hasher) {
        hasher.combine(t.id ?? "")
        hasher.combine(t.text ?? "")
        hasher.combine(t.markdown ?? "")
        hasher.combine(t.streaming ?? false)
        if let parts = t.parts { hashParts(parts, into: &hasher) }
    }

    private static func hashSpans(_ spans: [Span], into hasher: inout Hasher) {
        hasher.combine(spans.count)
        for span in spans {
            hasher.combine(span.text)
            hasher.combine(span.link ?? "")
            hasher.combine(span.image ?? "")
            hasher.combine(span.check ?? false)
        }
    }

    private static func hashParts(_ parts: [Part], into hasher: inout Hasher) {
        hasher.combine(parts.count)
        for part in parts {
            switch part {
            case .heading(let h):
                hasher.combine("h")
                hasher.combine(h.level)
                hashSpans(h.spans, into: &hasher)
            case .para(let p):
                hasher.combine("p")
                hashSpans(p.spans, into: &hasher)
            case .list(let l):
                hasher.combine("l")
                hasher.combine(l.ordered)
                hasher.combine(l.items.count)
                for item in l.items { hashSpans(item, into: &hasher) }
            case .quote(let q):
                hasher.combine("q")
                hashSpans(q.spans, into: &hasher)
            case .code(let c):
                hasher.combine("c")
                hasher.combine(c.lang ?? "")
                hasher.combine(c.text)
            case .rule:
                hasher.combine("r")
            case .table(let tb):
                hasher.combine("t")
                hasher.combine(tb.head.count)
                for cell in tb.head { hashSpans(cell, into: &hasher) }
                hasher.combine(tb.rows.count)
                for row in tb.rows {
                    hasher.combine(row.count)
                    for cell in row { hashSpans(cell, into: &hasher) }
                }
            case .unknown:
                hasher.combine("u")
            }
        }
    }
}
