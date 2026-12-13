import Blocks

extension Run {
    mutating func tap(_ on: StepOn) throws {
        if let menu = on.menu { return pick(on, menu) }
        let json = try JSONValue(screen)
        let state = Behaviour.state(json, edits: edits)
        let block = Self.find(json, on.id)
        if block?.type == "tool", block?.string("body") != nil {
            opened.formSymmetricDifference([on.id])
            return redraw()
        }
        if block?.type == "diff", block?["trimmed"] == nil, !(block?.list("hunks").isEmpty ?? true) {
            opened.formSymmetricDifference(["diff:\(on.id)"])
            return redraw()
        }
        if block?.type == "prose" || block?.type == "text",
            let at = block?.list("parts").firstIndex(where: { Self.folded($0, streaming: block?["streaming"]?.bool == true) })
        {
            opened.formSymmetricDifference(["fold:\(on.id):\(at)"])
            return redraw()
        }
        let names = Set(block?.list("fields").compactMap { $0.string("name") } ?? [])
        let off = Behaviour(json, state: state).disabled.contains(on.id) || picks.waits(names)
        let sets = (try? block?["tap"]?["set"]?.decode([SetState].self)) ?? []
        let set = Behaviour.tap(sets, state: state)
        edits.merge(set) { $1 }
        if !off, let tap = seen.taps[on.id] {
            let typed = edits.filter { names.contains($0.key) }.mapValues(\.json).merging(picks.ids(names)) { $1 }
            out.sent.append(
                .object([
                    "screen": .string(key), "action": .string(tap.action), "block": .string(on.id),
                    "values": .object(tap.values.merging(typed) { $1 }),
                ]))
        } else if off || set.isEmpty {
            out.dropped.append("tap \(on.id)")
        }
        if !off, !set.isEmpty { redraw() }
    }

    private mutating func pick(_ on: StepOn, _ menu: String) {
        let step = "tap \(on.id) menu \(menu)" + (on.entry.map { " entry \($0)" } ?? "")
        guard let drawn = seen.menus["\(on.id == key ? "" : on.id) \(menu)"] else { return out.dropped.append(step) }
        guard let label = on.entry else { return }
        guard let entry = drawn.entries.first(where: { $0.label == label }), !entry.off else {
            return out.dropped.append(step)
        }
        guard let sent = entry.sent else { return }
        var action: [String: JSONValue] = ["screen": .string(key), "action": .string(sent.action)]
        if let block = sent.block { action["block"] = .string(block) }
        if !sent.values.isEmpty { action["values"] = .object(sent.values) }
        out.sent.append(.object(action))
    }

    private static func folded(_ part: JSONValue, streaming: Bool) -> Bool {
        guard part.string("part") == "code" else { return false }
        let lines = (part.string("text") ?? "").split(separator: "\n", omittingEmptySubsequences: false).count
        let fold = part["fold"]?.number.flatMap { $0 >= 0 ? UInt32($0) : nil }
        return Part.codeFold(fold, lines: lines, streaming: streaming) != nil
    }
}
