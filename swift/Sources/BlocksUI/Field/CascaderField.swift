import Blocks
import SwiftUI

extension CascaderField: FieldKind {
    internal var start: JSONValue? { value.map { .array($0.map(JSONValue.string)) } }
    internal var edit: FieldEdit { .cascade(self) }

    /// The join between a path's labels: `path_separator`, else ` / `.
    package var separator: String { path_separator ?? " / " }

    /// The options along `path`, root first; nil when a value is no child of the one before.
    package func walk(_ path: [String]) -> [CascaderOption]? {
        var level = options
        var out: [CascaderOption] = []
        for v in path {
            guard let o = level.first(where: { $0.value == v }) else { return nil }
            level = o.children ?? []
            out.append(o)
        }
        return out
    }

    /// `path`'s labels joined by the separator; empty when it is no path of its options.
    package func said(_ path: [String]) -> String {
        walk(path)?.map(\.label).joined(separator: separator) ?? ""
    }

    /// Every path it can send, depth first, as values and labels; a greyed out choice and all under it are left out.
    package func paths() -> [(values: [String], labels: [String])] {
        func gather(_ level: [CascaderOption], _ at: ([String], [String])) -> [(values: [String], labels: [String])] {
            level.filter { $0.disabled != true }.flatMap { o -> [(values: [String], labels: [String])] in
                let here = (at.0 + [o.value], at.1 + [o.label])
                let own = (o.children ?? []).isEmpty || change_on_select == true ? [(values: here.0, labels: here.1)] : []
                return own + gather(o.children ?? [], here)
            }
        }
        return gather(options, ([], []))
    }

    /// Whether it draws its search box: `search`, else eight or more choices in all.
    package var searched: Bool {
        func count(_ level: [CascaderOption]) -> Int { level.reduce(0) { $0 + 1 + count($1.children ?? []) } }
        return search ?? (count(options) >= 8)
    }

    /// The paths whose joined labels hold every word of `q` in any case.
    package func found(_ q: String) -> [(values: [String], labels: [String])] {
        let words = q.lowercased().split(whereSeparator: \.isWhitespace)
        return paths().filter { p in
            let all = p.labels.joined(separator: " ").lowercased()
            return words.allSatisfy { all.contains($0) }
        }
    }

    /// The columns open along `trail`: the top level, then the children of each step that has any.
    package func columns(_ trail: [String]) -> [[CascaderOption]] {
        let steps = walk(trail) ?? []
        return [options] + steps.compactMap { ($0.children ?? []).isEmpty ? nil : $0.children }
    }
}

/// A choice in a tree of levels: a trigger showing the picked path opens one column a level beside each other on a wide screen, and on a phone a sheet showing one level with a back button; a box filters every path, and it sends the picked path as a list.
internal struct CascadeRow: View {
    @Environment(\.look) private var look
    @Environment(\.behaved) private var behaved
    @Environment(\.edit) private var edit
    #if os(iOS)
        @Environment(\.horizontalSizeClass) private var size
    #endif
    @State private var open = false
    @State private var trail: [String] = []
    @State private var q = ""
    internal let field: CascaderField
    @Binding internal var edits: [String: JSONValue]

    private var now: [String] {
        let held = edits[field.name] ?? (behaved.set.contains(field.name) ? behaved.state[field.name]?.json : nil)
        if case .array(let all) = held { return all.compactMap(\.string) }
        return held == nil ? field.value ?? [] : []
    }

    private var wide: Bool {
        #if os(iOS)
            size == .regular
        #elseif os(watchOS)
            false
        #else
            true
        #endif
    }

    private var note: (text: String, tint: Color)? {
        let palette = look.palette
        let current = JSONValue.array(now.map(JSONValue.string))
        if behaved.edited.contains(field.name), let say = behaved.view.says[field.name] { return (say, palette.red) }
        if let error = field.error { return (error, palette.red) }
        if let def = field.defaultNote(current) { return (def, palette.amber) }
        if let was = field.was { return ("\(fieldWord("was")) \(was)", palette.lead) }
        return field.doc.map { ($0, palette.mute) }
    }

    internal var body: some View {
        let palette = look.palette
        let shown = field.said(now)
        let warn = field.isChanged(.array(now.map(JSONValue.string))) && field.error == nil
        VStack(alignment: .leading, spacing: Scale.pad) {
            FieldBadgeRow(badge: field.badge) {
                Text(field.label ?? field.name).ui(Scale.cell, .regular, look).foregroundStyle(palette.mute)
            }
            if let note { Text(note.text).ui(Scale.count, .regular, look).foregroundStyle(note.tint) }
            HStack(spacing: Scale.gap) {
                Button { show() } label: {
                    HStack {
                        Text(shown.isEmpty ? field.placeholder ?? fieldWord("casPick") : shown)
                            .foregroundStyle(shown.isEmpty ? palette.mute : (warn ? palette.amber : palette.foreground)).lineLimit(1)
                        Spacer(minLength: Scale.gap)
                        Image(systemName: "chevron.down").foregroundStyle(palette.mute).accessibilityHidden(true)
                    }
                    .ui(Scale.cell, .regular, look).padding(Scale.gap).contentShape(.rect)
                }
                .buttonStyle(.plain).accessibilityLabel(field.label ?? field.name).accessibilityValue(shown)
                .overlay { RoundedRectangle(cornerRadius: look.radius(Scale.cell)).strokeBorder(warn ? palette.amber : palette.edge, lineWidth: 1) }
                if field.clear == true, !now.isEmpty {
                    Button { set([]) } label: { Image(systemName: "xmark") }.buttonStyle(.plain).accessibilityLabel(fieldWord("clear"))
                }
            }
            #if os(watchOS)
                .sheet(isPresented: $open) { menu }
            #else
                .popover(isPresented: $open) { menu }
            #endif
        }
        .disabled(behaved.view.disabled.contains(field.name))
    }

    private func show() {
        (trail, q, open) = (now, "", true)
    }

    private var menu: some View {
        let palette = look.palette
        let up = field.walk(trail) ?? []
        return VStack(alignment: .leading, spacing: Scale.gap) {
            if !wide {
                HStack {
                    if !trail.isEmpty, q.isEmpty {
                        Button("‹ \(up.dropLast().last?.label ?? fieldWord("casBack"))") { trail.removeLast() }
                            .buttonStyle(.plain).foregroundStyle(palette.lead).accessibilityLabel(fieldWord("casBack"))
                    }
                    Spacer()
                    Text(up.last?.label ?? field.label ?? field.name).fontWeight(.semibold)
                    Spacer()
                }
            }
            if field.searched {
                SwiftUI.TextField(fieldWord("casFind"), text: $q).accessibilityLabel(fieldWord("casFind"))
            }
            if !q.trimmingCharacters(in: .whitespaces).isEmpty {
                hits
            } else if wide {
                HStack(alignment: .top, spacing: Scale.gap) {
                    ForEach(Array(field.columns(trail).enumerated()), id: \.offset) { n, level in column(level, depth: n) }
                }
            } else {
                column(field.columns(trail).last ?? [], depth: field.columns(trail).count - 1)
            }
            if field.change_on_select == true, !trail.isEmpty {
                Button(fieldWord("casSelect", ["path": field.said(trail)])) { pick(trail) }.foregroundStyle(palette.lead)
            }
        }
        .ui(Scale.cell, .regular, look).padding(Scale.gap * 2)
        .presentationCompactAdaptation(.sheet).presentationDetents([.medium, .large])
    }

    private var hits: some View {
        let all = field.found(q)
        return ScrollView {
            VStack(alignment: .leading, spacing: 0) {
                ForEach(Array(all.enumerated()), id: \.offset) { _, p in
                    Button { pick(p.values) } label: {
                        Text(p.labels.joined(separator: field.separator)).padding(Scale.gap).frame(maxWidth: .infinity, alignment: .leading).contentShape(.rect)
                    }
                    .buttonStyle(.plain)
                }
                if all.isEmpty { Text(fieldWord("casNone")).foregroundStyle(look.palette.mute).padding(Scale.gap) }
            }
        }
    }

    private func column(_ level: [CascaderOption], depth: Int) -> some View {
        let palette = look.palette
        return ScrollView {
            VStack(alignment: .leading, spacing: 0) {
                ForEach(level, id: \.value) { o in
                    let at = Array(trail.prefix(depth)) + [o.value]
                    let lit = trail.count > depth && trail[depth] == o.value
                    Button { tap(o, at) } label: {
                        HStack {
                            Text(o.label).foregroundStyle(o.disabled == true ? palette.mute : (at == now ? palette.lead : palette.foreground))
                            Spacer(minLength: Scale.gap)
                            if !(o.children ?? []).isEmpty { Image(systemName: "chevron.right").foregroundStyle(palette.mute).accessibilityHidden(true) }
                        }
                        .padding(Scale.gap).frame(minWidth: Scale.fold, minHeight: 44).contentShape(.rect)
                    }
                    .buttonStyle(.plain).disabled(o.disabled == true)
                    .background(lit ? palette.lead.opacity(Scale.tick) : .clear, in: .rect(cornerRadius: look.radius(Scale.cell)))
                    .accessibilityAddTraits(lit ? .isSelected : [])
                }
            }
        }
    }

    private func tap(_ o: CascaderOption, _ at: [String]) {
        if (o.children ?? []).isEmpty { pick(at) } else { trail = at }
    }

    private func pick(_ path: [String]) {
        open = false
        set(path)
    }

    private func set(_ path: [String]) {
        let v = JSONValue.array(path.map(JSONValue.string))
        edits[field.name] = v
        edit([field.name: Behaviour.lit(.null, v)])
    }
}
