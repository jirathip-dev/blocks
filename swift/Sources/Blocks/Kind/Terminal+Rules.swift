import Foundation

/// A key press as a view reads it, as the crate's `Press`: the key's name or the character it typed, the modifiers held, and an Apple keyboard.
public struct Press: Codable, Equatable, Sendable {
    public var key: String
    public var ctrl: Bool?
    public var alt: Bool?
    public var shift: Bool?
    public var meta: Bool?
    public var apple: Bool?

    public init(key: String, ctrl: Bool? = nil, alt: Bool? = nil, shift: Bool? = nil, meta: Bool? = nil, apple: Bool? = nil) {
        self.key = key
        self.ctrl = ctrl
        self.alt = alt
        self.shift = shift
        self.meta = meta
        self.apple = apple
    }
}

/// A place in a terminal's rows, as the crate's `TermAt`: a row from the top and a cell from the left.
public struct TermAt: Codable, Equatable, Comparable, Sendable {
    public var row: Int
    public var col: Int

    public init(row: Int, col: Int) {
        self.row = row
        self.col = col
    }

    public static func < (a: Self, b: Self) -> Bool { (a.row, a.col) < (b.row, b.col) }
}

/// One thing an outbox hears: an event, the display frame's end, or the answer to the action in flight.
public enum TermOutboxIn: Equatable, Sendable {
    case event(TermEvent)
    case frame
    case answer(ok: Bool)
}

/// What waits to go out of one terminal, as statechart 2 of the terminal ADR: one action in flight, what is typed meanwhile held behind it.
public struct TermOutbox: Equatable, Sendable {
    public private(set) var held: [TermEvent] = []
    public private(set) var flying = false
    public private(set) var waiting: [TermEvent] = []

    public init() {}

    /// Steps the outbox by one input; the events of the action to send now, if one goes out.
    public mutating func post(_ input: TermOutboxIn) -> [TermEvent]? {
        switch input {
        case .event(let e):
            if flying { waiting.append(e) } else { held.append(e) }
            return nil
        case .frame:
            guard !flying, !held.isEmpty else { return nil }
            flying = true
            defer { held = [] }
            return TermEvent.batch(held)
        case .answer(let ok):
            guard ok, !waiting.isEmpty else {
                waiting = []
                flying = false
                return nil
            }
            defer { waiting = [] }
            return TermEvent.batch(waiting)
        }
    }
}

private let named: Set<String> = [
    "enter", "tab", "esc", "backspace", "delete", "insert", "up", "down", "left", "right", "home", "end", "page-up", "page-down",
    "f1", "f2", "f3", "f4", "f5", "f6", "f7", "f8", "f9", "f10", "f11", "f12",
]

private func blank(_ row: TermRow) -> String {
    var s = row.runs.map(\.text).joined()
    while s.last == " " { s.removeLast() }
    return s
}

extension TermColour {
    /// The colour to paint, as the crate's `TermColour::shade`: a scheme token's name for 0 to 15, else `#rrggbb`.
    public var shade: String {
        switch self {
        case .int(let n): return blocksTermColours[Int(n)]
        case .list(let c): return "#" + c.map { String(format: "%02x", $0) }.joined()
        }
    }
}

extension TermRun {
    /// The run's width in cells, as the crate's `TermRun::column`.
    public var column: Int { cells ?? text.unicodeScalars.count }
}

extension TermEvent {
    /// The event a key press is, as the crate's `TermEvent::typed`; nil for the host's own.
    public static func typed(_ p: Press) -> TermEvent? {
        let (ctrl, alt, shift) = (p.ctrl == true, p.alt == true, p.shift == true)
        func key(_ k: String) -> TermEvent {
            .key(TermKey(alt: alt ? true : nil, ctrl: ctrl ? true : nil, key: k, shift: shift ? true : nil))
        }
        if p.meta == true || p.key.isEmpty { return nil }
        if named.contains(p.key) { return key(p.key) }
        if p.key.unicodeScalars.count != 1 { return nil }
        if ctrl || (alt && p.apple != true) { return key(p.key.lowercased()) }
        return .text(TermEventText(text: p.key))
    }

    /// The events with neighbours joined, as the crate's `TermEvent::batch`.
    public static func batch(_ events: [TermEvent]) -> [TermEvent] {
        var out: [TermEvent] = []
        for e in events {
            switch (out.last, e) {
            case (.text(let a), .text(let b)): out[out.count - 1] = .text(TermEventText(text: a.text + b.text))
            case (.resize, .resize): out[out.count - 1] = e
            default: out.append(e)
            }
        }
        return out
    }
}

extension Terminal {
    /// The most rows `history` holds.
    public static let mostHistory = 2000
    /// The most columns, and the most rows, of a grid.
    public static let most = 500

    private static func sized(_ n: Int) -> Bool { (1...most).contains(n) }

    /// Applies a `paint` as the crate's `Terminal::paint` does; false, and unchanged, when it does not fit.
    public mutating func paint(_ p: Paint) -> Bool {
        let held = history?.count ?? 0
        let drop = p.drop ?? 0
        let scrolled = p.scrolled ?? []
        guard drop >= 0, drop <= held, held - drop + scrolled.count <= Self.mostHistory else { return false }
        if let s = p.size, !(Self.sized(s.cols) && Self.sized(s.rows)) { return false }
        let (cols, count) = p.size.map { ($0.cols, $0.rows) } ?? (self.cols, rows.count)
        let c = p.cursor ?? cursor
        guard (p.rows ?? []).allSatisfy({ (0..<count).contains($0.at) }), (0..<count).contains(c.row), (0..<cols).contains(c.col)
        else { return false }
        if drop > 0 || !scrolled.isEmpty {
            var h = history ?? []
            h.removeFirst(drop)
            h.append(contentsOf: scrolled)
            history = h
        }
        if let s = p.size {
            self.cols = s.cols
            rows = Array(repeating: TermRow(runs: []), count: s.rows)
        }
        for r in p.rows ?? [] { rows[r.at] = TermRow(runs: r.runs) }
        if let c = p.cursor { cursor = c }
        return true
    }

    /// What a client with no terminal view draws, as the crate's `Terminal::fallback`: the title, and the cursor's row or the last row that is not blank.
    public var fallback: Fallback {
        let at = rows.indices.contains(cursor.row) ? blank(rows[cursor.row]) : ""
        let line = at.isEmpty ? rows.reversed().map(blank).first { !$0.isEmpty } : at
        return Fallback(subtitle: line, title: title)
    }

    /// The size a box holds in cells, as the crate's `Terminal::fit`.
    public static func fit(width: Double, height: Double, cellW: Double, cellH: Double) -> TermSize {
        func count(_ span: Double, _ cell: Double) -> Int {
            let n = cell > 0 ? (span / cell).rounded(.down) : 0
            return n.isNaN ? 1 : Int(min(Double(most), max(1, n)))
        }
        return TermSize(cols: count(width, cellW), rows: count(height, cellH))
    }

    /// What a copy holds, as the crate's `Terminal::copied`: the characters row by row, trailing blanks dropped, joined by a newline.
    public static func copied(_ rows: [TermRow], from: TermAt, to: TermAt) -> String {
        let (a, b) = from <= to ? (from, to) : (to, from)
        var out: [String] = []
        for i in a.row...b.row where rows.indices.contains(i) {
            let (lo, hi) = (i == a.row ? a.col : 0, i == b.row ? b.col : Int.max)
            var (line, at) = ("", 0)
            for run in rows[i].runs {
                let chars = Array(run.text.unicodeScalars)
                let w = run.column
                for (k, ch) in chars.enumerated() where (lo..<hi).contains(at + k * w / max(1, chars.count)) {
                    line.unicodeScalars.append(ch)
                }
                at += w
            }
            while line.last == " " { line.removeLast() }
            out.append(line)
        }
        return out.joined(separator: "\n")
    }
}
