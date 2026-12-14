import Blocks
import SwiftUI

/// A slot in a pager's window: a page number, or a gap drawn as an ellipsis.
internal enum PageSlot: Equatable, Hashable {
    case page(Int)
    case gap
}

/// A pager's seven-slot window around `page` of `pages`, as the crate's `page_window`.
internal func pageWindow(_ page: Int, _ pages: Int) -> [PageSlot] {
    let n = max(pages, 1)
    let cur = min(max(page, 1), n)
    if n <= 7 { return (1...n).map(PageSlot.page) }
    let mid = cur <= 4 ? Array(2...5) : cur >= n - 3 ? Array(n - 4..<n) : Array(cur - 1...cur + 1)
    var out: [PageSlot] = [.page(1)]
    if let first = mid.first, first > 2 { out.append(.gap) }
    out += mid.map(PageSlot.page)
    if mid.last != n - 1 { out.append(.gap) }
    out.append(.page(n))
    return out
}

extension Pagination {
    internal var size: Int { per_page.map(Int.init).flatMap { $0 > 0 ? $0 : nil } ?? 20 }

    internal var count: Int {
        let fromTotal = total.map { Int(($0 + UInt64(size) - 1) / UInt64(size)) }
        return max(self.pages.map(Int.init) ?? fromTotal ?? 1, 1)
    }

    internal var at: Int { min(max(Int(page), 1), count) }

    internal var slots: [PageSlot] { pageWindow(at, count) }

    internal var of: String { "Page \(at) of \(count)" }

    internal var range: String {
        guard let total else { return of }
        if total == 0 { return "0 of 0" }
        let first = UInt64(at - 1) * UInt64(size) + 1
        return "\(min(first, total))–\(min(first + UInt64(size) - 1, total)) of \(total)"
    }

    internal var nav: String { self.label.flatMap { $0.trimmingCharacters(in: .whitespaces).isEmpty ? nil : $0 } ?? "Pagination" }

    /// The values `action` sends: the block's own, then `page`, then `per_page` when the pager has one.
    internal var posted: [String: JSONValue] {
        var out = self.values ?? [:]
        out["page"] = .number(Double(at))
        if per_page != nil { out["per_page"] = .number(Double(size)) }
        return out
    }

    /// The tap with `{page}` and `{per_page}` filled in every string inside it.
    internal func filled(_ tap: Tap) -> Tap {
        func fill(_ v: JSONValue) -> JSONValue {
            switch v {
            case .string(let s): .string(s.replacingOccurrences(of: "{page}", with: "\(at)").replacingOccurrences(of: "{per_page}", with: "\(size)"))
            case .array(let a): .array(a.map(fill))
            case .object(let o): .object(o.mapValues(fill))
            default: v
            }
        }
        return (try? JSONValue(tap)).flatMap { try? fill($0).decode(Tap.self) } ?? tap
    }

    /// The pager at `page`, with `perPage` when a size is picked.
    internal func moved(_ page: Int, perPage: Int? = nil) -> Self {
        var out = self
        out.page = UInt32(clamping: max(page, 1))
        if let perPage { out.per_page = UInt32(clamping: perPage) }
        return out
    }
}

internal struct PaginationBlock: View {
    @Environment(\.look) private var look
    @Environment(\.act) private var act
    @Environment(\.behaved) private var behaved
    @Environment(\.setState) private var setState
    @State private var local: Pagination?
    private let fire = Fire()
    internal let block: Pagination

    private var shown: Pagination {
        if let local { return local }
        if let name = block.name, case .number(let n)? = behaved.state[name], let p = Int(exactly: n) { return block.moved(p) }
        return block
    }

    internal var body: some View {
        let pager = shown
        ViewThatFits(in: .horizontal) {
            wide(pager).frame(minWidth: Scale.wide)
            narrow(pager)
        }
        .monospacedDigit()
        .onChange(of: block) { local = nil }
        .accessibilityElement(children: .contain)
        .accessibilityLabel(block.nav)
    }

    private func wide(_ pager: Pagination) -> some View {
        HStack(spacing: Token.s3) {
            Text(pager.range).ui(Scale.meta, .regular, look).foregroundStyle(look.palette.mute).lineLimit(1)
            Spacer(minLength: Token.s3)
            HStack(spacing: Scale.pad) {
                step(pager, back: true)
                ForEach(Array(pager.slots.enumerated()), id: \.offset) { _, slot in
                    switch slot {
                    case .page(let p): number(pager, p)
                    case .gap:
                        Text("…").ui(Scale.cell, .regular, look).foregroundStyle(look.palette.mute)
                            .frame(minWidth: look.controlHeight).accessibilityHidden(true)
                    }
                }
                step(pager, back: false)
            }
            Spacer(minLength: Token.s3)
            sizes(pager)
        }
        .frame(maxWidth: .infinity)
    }

    private func narrow(_ pager: Pagination) -> some View {
        VStack(spacing: Scale.pad) {
            HStack(spacing: Token.s2) {
                step(pager, back: true)
                Spacer(minLength: Token.s2)
                Text(pager.of).ui(Scale.cell, .semibold, look).foregroundStyle(look.palette.foreground).lineLimit(1)
                Spacer(minLength: Token.s2)
                step(pager, back: false)
            }
            if pager.total != nil || block.sizes != nil {
                HStack {
                    if pager.total != nil {
                        Text(pager.range).ui(Scale.meta, .regular, look).foregroundStyle(look.palette.mute).lineLimit(1)
                    }
                    Spacer(minLength: Token.s2)
                    sizes(pager)
                }
                .frame(minHeight: 44)
            }
        }
        .frame(maxWidth: .infinity)
    }

    private func step(_ pager: Pagination, back: Bool) -> some View {
        let to = pager.at + (back ? -1 : 1)
        let off = back ? pager.at <= 1 : pager.at >= pager.count
        return Button {
            go(pager.moved(to))
        } label: {
            Text(back ? "‹" : "›").ui(Scale.title, .semibold, look)
                .foregroundStyle(off ? look.palette.mute : look.palette.foreground)
                .frame(minWidth: 44, minHeight: 44).contentShape(.rect)
        }
        .buttonStyle(.plain).pointer().disabled(off)
        .accessibilityLabel(back ? "Previous page" : "Next page")
    }

    private func number(_ pager: Pagination, _ p: Int) -> some View {
        let now = p == pager.at
        let palette = look.palette
        return Button {
            if !now { go(pager.moved(p)) }
        } label: {
            Text("\(p)").ui(Scale.cell, now ? .semibold : .regular, look)
                .foregroundStyle(now ? palette.background : palette.foreground)
                .frame(minWidth: look.controlHeight, minHeight: look.controlHeight)
                .background(now ? palette.lead : .clear, in: .rect(cornerRadius: look.radius(Token.s2)))
                .contentShape(.rect)
        }
        .buttonStyle(.plain).pointer()
        .accessibilityLabel("Page \(p)")
        .accessibilityAddTraits(now ? .isSelected : [])
    }

    @ViewBuilder private func sizes(_ pager: Pagination) -> some View {
        if let sizes = block.sizes {
            let pick = Binding(get: { pager.size }, set: { go(pager.moved(1, perPage: $0)) })
            Picker("Per page", selection: pick) {
                ForEach(sizes.map(Int.init), id: \.self) { Text("\($0)").tag($0) }
            }
            #if os(watchOS)
                .ui(Scale.meta, .regular, look)
            #else
                .pickerStyle(.menu).fixedSize().ui(Scale.meta, .regular, look)
            #endif
        }
    }

    private func go(_ next: Pagination) {
        local = next
        if let name = block.name { setState([name: .number(Double(next.at))]) }
        if let tap = block.tap {
            fire(Source(tap: next.filled(tap)))
        } else if let action = block.action {
            act(BlockAction(action: action, values: next.posted))
        }
    }
}
