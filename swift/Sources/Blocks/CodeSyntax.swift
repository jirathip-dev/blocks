import Foundation

/// One drawn run: its role (nil: the plain text colour) and its text.
public struct SyntaxRun: Equatable, Sendable {
    public let role: SyntaxRole?
    public let text: String

    public init(_ role: SyntaxRole?, _ text: String) {
        self.role = role
        self.text = text
    }
}

/// The language a fence's `lang` names, matched without case; nil draws plain.
public func codeLang(_ name: String?) -> CodeLang? {
    guard let n = name?.trimmingCharacters(in: .whitespacesAndNewlines).lowercased(), !n.isEmpty else { return nil }
    return CodeLangs.all.first { $0.names.contains(n) }
}

/// The coloured runs of each line of `text` read as `lang`; an unknown or missing `lang` gives each line as one plain run.
public func codeLines(_ lang: String?, _ text: String) -> [[SyntaxRun]] {
    let runs = codeLang(lang).map { l in
        var scan = SyntaxScan(l, text)
        return scan.runs()
    } ?? [SyntaxRun(nil, text)]
    var lines: [[SyntaxRun]] = [[]]
    for run in runs {
        for (i, piece) in run.text.split(separator: "\n", omittingEmptySubsequences: false).enumerated() {
            if i > 0 { lines.append([]) }
            if !piece.isEmpty { lines[lines.count - 1].append(SyntaxRun(run.role, String(piece))) }
        }
    }
    return lines
}

private func wordy(_ c: Unicode.Scalar) -> Bool {
    c.isASCII && (c.properties.isAlphabetic || ("0"..."9").contains(c) || c == "_")
}

private func alpha(_ c: Unicode.Scalar) -> Bool {
    ("a"..."z").contains(c) || ("A"..."Z").contains(c)
}

private struct SyntaxScan {
    let lang: CodeLang
    let c: [Unicode.Scalar]
    var i = 0
    var out: [SyntaxRun] = []

    init(_ lang: CodeLang, _ text: String) {
        self.lang = lang
        self.c = Array(text.unicodeScalars)
    }

    func at(_ i: Int) -> Unicode.Scalar {
        i >= 0 && i < c.count ? c[i] : "\0"
    }

    func starts(_ i: Int, _ s: String) -> Bool {
        !s.isEmpty && s.unicodeScalars.enumerated().allSatisfy { k, ch in at(i + k) == ch && i + k < c.count }
    }

    func afterWord(_ i: Int) -> Bool {
        i > 0 && (wordy(at(i - 1)) || at(i - 1) == "$")
    }

    func find(_ from: Int, _ to: Int, _ f: (Int) -> Bool) -> Int? {
        from < to ? (from..<to).first(where: f) : nil
    }

    func lineEnd(_ i: Int) -> Int {
        find(i, c.count) { at($0) == "\n" } ?? c.count
    }

    mutating func push(_ role: SyntaxRole?, _ to: Int) {
        let end = max(min(to, c.count), i)
        var view = String.UnicodeScalarView()
        view.append(contentsOf: c[i..<end])
        let text = String(view)
        i = end
        if text.isEmpty { return }
        if let last = out.last, last.role == role {
            out[out.count - 1] = SyntaxRun(role, last.text + text)
        } else {
            out.append(SyntaxRun(role, text))
        }
    }

    mutating func runs() -> [SyntaxRun] {
        while i < c.count { step() }
        return out
    }

    mutating func step() {
        let n = c.count
        if i == 0 || at(i - 1) == "\n" {
            let lead = find(i, n) { at($0) != " " && at($0) != "\t" } ?? i
            if let hit = lang.lead.first(where: { starts(lead, $0.0) }) {
                push(nil, lead)
                return push(hit.1, lineEnd(lead))
            }
        }
        if !afterWord(i) && lang.line.contains(where: { starts(i, $0) }) { return push(.comment, lineEnd(i)) }
        if let (open, shut) = lang.block, starts(i, open) {
            let from = i + open.unicodeScalars.count
            let end = find(from, n) { starts($0, shut) }
            return push(.comment, end.map { $0 + shut.unicodeScalars.count } ?? n)
        }
        let ch = at(i)
        if lang.quotes.unicodeScalars.contains(ch) { return string(ch) }
        if lang.numbers && ("0"..."9").contains(ch) && !afterWord(i) {
            return push(.number, find(i, n) { !(wordy(at($0)) || at($0) == ".") } ?? n)
        }
        if lang.vars && ch == "$" && (wordy(at(i + 1)) || at(i + 1) == "{") {
            let le = lineEnd(i)
            let brace = find(i, le) { at($0) == "}" }
            let end = at(i + 1) == "{" ? (brace.map { $0 + 1 } ?? le) : (find(i + 1, n) { !wordy(at($0)) } ?? n)
            return push(.type, end)
        }
        if lang.tags && ch == "<" {
            let name = at(i + 1) == "/" ? i + 2 : i + 1
            if alpha(at(name)) {
                push(nil, name)
                return push(.keyword, find(name, n) { !(wordy(at($0)) || at($0) == "-" || at($0) == ":") } ?? n)
            }
        }
        if alpha(ch) || ch == "_" { return word() }
        push(nil, i + 1)
    }

    mutating func string(_ quote: Unicode.Scalar) {
        var j = i + 1
        while j < c.count {
            let ch = at(j)
            if ch == "\\" {
                j += 2
                continue
            }
            if ch == quote {
                j += 1
                break
            }
            if ch == "\n" && !lang.multi.unicodeScalars.contains(quote) { break }
            j += 1
        }
        push(.string, j)
    }

    mutating func word() {
        let n = c.count
        let end = find(i, n) { !wordy(at($0)) } ?? n
        var view = String.UnicodeScalarView()
        view.append(contentsOf: c[i..<end])
        let w = String(view)
        let key = lang.nocase ? w.lowercased() : w
        let next = at(end)
        let called = next == "(" || (next == "!" && "([{".unicodeScalars.contains(at(end + 1)))
        let caps = w.unicodeScalars.first.map { ("A"..."Z").contains($0) } ?? false
        let role: SyntaxRole? =
            if lang.words.contains(key) { .keyword }
            else if (lang.caps && caps) || (lang.calls && called) { .type }
            else { nil }
        push(role, end)
    }
}
