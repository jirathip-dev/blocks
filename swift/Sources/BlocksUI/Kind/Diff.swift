import Blocks
import SwiftUI

internal struct DiffBlock: View {
    @Environment(\.look) private var look
    @Environment(\.folds) private var folds
    internal let block: Diff

    private var key: String { "diff:\(block.id ?? block.file)" }
    private var drawn: Bool { block.trimmed == nil && !block.hunks.isEmpty }
    private var shut: Bool { drawn && (block.folded == true) != folds.open.contains(key) }

    internal var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            if drawn, block.folded != nil {
                Button { folds.flip(key) } label: { head(shut ? "▸" : "▾") }.buttonStyle(.plain)
            } else {
                head(nil)
            }
            if drawn, !shut {
                ForEach(Array(block.hunks.enumerated()), id: \.offset) { index, hunk in
                    DiffHunk(hunk: hunk, key: "\(key):\(index)")
                }
            }
        }
        .font(.system(size: 12, design: .monospaced)).padding(.vertical, 8)
        .frame(maxWidth: .infinity, alignment: .leading).surface(look, radius: 12)
    }

    private func head(_ mark: String?) -> some View {
        let palette = look.palette
        let status: String? = ["added", "deleted", "renamed", "binary"].first { $0 == block.status?.rawValue }
        let trim: String? = ["lockfile": "lockfile", "generated": "generated", "too-big": "too big"][block.trimmed?.rawValue ?? ""]
        return HStack {
            if let mark { Text(mark).foregroundStyle(palette.mute) }
            Text(block.from.map { "\($0) → \(block.file)" } ?? block.file).fontWeight(.semibold)
            ForEach([status, trim].compactMap { $0 }, id: \.self) { tag in
                Text(tag).font(.system(size: Scale.count, design: .monospaced)).foregroundStyle(palette.mute)
            }
            if let added = block.added { Text("+\(added)").foregroundStyle(palette.green) }
            if let removed = block.removed { Text("−\(removed)").foregroundStyle(palette.red) }
            Spacer(minLength: 4)
            if let summary = block.summary { Text(summary).foregroundStyle(palette.mute) }
        }
        .padding(.horizontal, 10).padding(.bottom, 4)
    }
}

internal struct DiffHunk: View {
    @Environment(\.look) private var look
    @Environment(\.folds) private var folds
    internal let hunk: Hunk
    internal let key: String

    internal var body: some View {
        let at = Self.numbers(hunk)
        let lines = hunk.lines
        Text(hunk.at).foregroundStyle(look.palette.link).padding(.horizontal, 10).padding(.vertical, Scale.pad)
        ForEach(Self.rows(lines), id: \.lowerBound) { rows in
            if let shut = Self.runs(lines).first(where: { $0 == rows }), !folds.open.contains("\(key):\(shut.lowerBound)") {
                Button("\(shut.count) unchanged lines") { folds.flip("\(key):\(shut.lowerBound)") }.buttonStyle(.plain)
                    .foregroundStyle(look.palette.mute).padding(.horizontal, Token.s2).padding(.vertical, Scale.pad)
            } else {
                ForEach(rows, id: \.self) { index in
                    DiffLine(line: lines[index], at: at?[index])
                }
            }
        }
    }

    private static func numbers(_ hunk: Hunk) -> [(String, String)]? {
        guard hunk.old != nil || hunk.new != nil else { return nil }
        var (old, new) = (hunk.old, hunk.new)
        return hunk.lines.map { line in
            let sign = line.first
            let (onOld, onNew) = (sign != "+" && sign != "\\", sign != "-" && sign != "\\")
            let at = (onOld ? old.map { String($0) } ?? "" : "", onNew ? new.map { String($0) } ?? "" : "")
            if onOld { old = old.map { $0 + 1 } }
            if onNew { new = new.map { $0 + 1 } }
            return at
        }
    }

    private static func runs(_ lines: [String]) -> [Range<Int>] {
        let (run, keep) = (8, 3)
        var out: [Range<Int>] = []
        var start = 0
        for (index, line) in (lines + ["+"]).enumerated() where "+-\\".contains(line.first ?? " ") {
            if index - start > run { out.append((start + keep)..<(index - keep)) }
            start = index + 1
        }
        return out
    }

    private static func rows(_ lines: [String]) -> [Range<Int>] {
        var out: [Range<Int>] = []
        var from = 0
        for shut in runs(lines) {
            if from < shut.lowerBound { out.append(from..<shut.lowerBound) }
            out.append(shut)
            from = shut.upperBound
        }
        if from < lines.count { out.append(from..<lines.count) }
        return out
    }
}

internal struct DiffLine: View {
    @Environment(\.look) private var look
    internal let line: String
    internal var at: (String, String)?

    internal var body: some View {
        let palette = look.palette
        let tint: Color? =
            switch line.first ?? " " {
            case "+": palette.green
            case "-": palette.red
            default: nil
            }
        HStack(alignment: .top, spacing: 0) {
            if let at {
                Number(text: at.0)
                Number(text: at.1)
            }
            Text(line).foregroundStyle(tint == nil ? palette.mute : palette.foreground)
        }
        .padding(.horizontal, 10).frame(maxWidth: .infinity, alignment: .leading)
        .background(tint?.opacity(0.18) ?? .clear)
    }
}

private struct Number: View {
    @Environment(\.look) private var look
    let text: String

    var body: some View {
        Text(text).foregroundStyle(look.palette.mute).frame(minWidth: Scale.avatar, alignment: .trailing)
            .padding(.trailing, Scale.pad)
    }
}
