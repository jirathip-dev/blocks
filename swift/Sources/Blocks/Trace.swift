import Foundation

public struct MessageRun: Equatable, Sendable {
    public let start: Int
    public let end: Int
    public let grouped: Bool

    public init(start: Int, end: Int, grouped: Bool) {
        self.start = start
        self.end = end
        self.grouped = grouped
    }
}

public struct TraceSummary: Equatable, Sendable {
    public let head: String
    public let running: Bool
    public let failed: Bool
    public let hasRunningSince: Bool

    public init(head: String, running: Bool, failed: Bool, hasRunningSince: Bool) {
        self.head = head
        self.running = running
        self.failed = failed
        self.hasRunningSince = hasRunningSince
    }
}

/// Formats a duration in milliseconds as `320ms`, `4s`, or `1m 12s`.
public func formatDurationMs(_ ms: UInt64) -> String {
    if ms < 1000 { return "\(ms)ms" }
    let secs = ms / 1000
    if secs < 60 { return "\(secs)s" }
    return "\(secs / 60)m \(secs % 60)s"
}

/// Parses an ISO-8601 timestamp string into a `Date`.
public func parseTraceDate(_ raw: String?) -> Date? {
    guard let raw, !raw.isEmpty else { return nil }
    if let d = try? Date(raw, strategy: .iso8601) { return d }
    return try? Date(raw, strategy: Date.ISO8601FormatStyle(includingFractionalSeconds: true))
}

/// Returns elapsed milliseconds from `since` until `now`, if valid.
public func elapsedMs(since: String?, now: Date) -> UInt64? {
    guard let start = parseTraceDate(since) else { return nil }
    let secs = max(0, now.timeIntervalSince(start))
    return UInt64((secs * 1000).rounded())
}

/// Returns whether a block is a settled standard `Tool` eligible for auto-grouping inside a `Message`.
public func isSettledTool(_ block: Block) -> Bool {
    guard case .tool(let tool) = block else { return false }
    let kind = tool.kind ?? .tool
    return kind == .tool && tool.state == .done
}

/// Partitions message blocks into runs, grouping 2+ consecutive settled `Tool` blocks.
public func messageRuns(_ blocks: [Block]) -> [MessageRun] {
    var runs: [MessageRun] = []
    var i = 0
    while i < blocks.count {
        if isSettledTool(blocks[i]) {
            var j = i + 1
            while j < blocks.count && isSettledTool(blocks[j]) { j += 1 }
            if j - i >= 2 {
                runs.append(MessageRun(start: i, end: j, grouped: true))
            } else {
                runs.append(MessageRun(start: i, end: j, grouped: false))
            }
            i = j
        } else {
            runs.append(MessageRun(start: i, end: i + 1, grouped: false))
            i += 1
        }
    }
    return runs
}

/// Derives the compact summary header for an auto-grouped run of consecutive settled `Tool` blocks.
public func autoGroupSummary(_ blocks: [Block]) -> String {
    var names: [String] = []
    var overflow = false
    for block in blocks {
        if case .tool(let tool) = block {
            let name = tool.name.trimmingCharacters(in: .whitespacesAndNewlines)
            if name.isEmpty || names.contains(name) { continue }
            if names.count < 3 {
                names.append(name)
            } else {
                overflow = true
                break
            }
        }
    }
    let count = blocks.count
    let noun = count == 1 ? "tool" : "tools"
    if names.isEmpty { return "\(count) \(noun)" }
    let shown = names.joined(separator: ", ") + (overflow ? "…" : "")
    return "\(shown) · \(count) \(noun)"
}

/// Derives the compact summary header and aggregate status for an explicit trace section.
public func traceSummary(_ blocks: [Block], now: Date, header: String? = nil) -> TraceSummary {
    var tools = 0
    var sources = 0
    var thoughtMs: UInt64 = 0
    var hasThought = false
    var thoughtRunning = false
    var running = false
    var failed = false
    var hasRunningSince = false
    var planDone = 0
    var planTotal = 0

    for block in blocks {
        guard case .tool(let tool) = block else { continue }
        let kind = tool.kind ?? .tool
        if tool.state == .running {
            running = true
            if tool.since != nil { hasRunningSince = true }
        } else if tool.state == .failed {
            failed = true
        }
        switch kind {
        case .thought:
            hasThought = true
            if tool.state == .running { thoughtRunning = true }
            if let ms = tool.duration_ms {
                thoughtMs += ms
            } else if tool.state == .running, let ms = elapsedMs(since: tool.since, now: now) {
                thoughtMs += ms
            }
        case .source:
            sources += 1
        case .plan:
            if let items = tool.items {
                planTotal += items.count
                planDone += items.filter { $0.state == .done }.count
            }
        default:
            tools += 1
        }
    }

    if let header, !header.isEmpty {
        return TraceSummary(head: header, running: running, failed: failed, hasRunningSince: hasRunningSince)
    }

    var parts: [String] = []
    if hasThought {
        let verb = thoughtRunning ? "Thinking" : "Thought"
        parts.append(thoughtMs > 0 ? "\(verb) \(formatDurationMs(thoughtMs))" : verb)
    }
    if tools > 0 { parts.append("\(tools) \(tools == 1 ? "tool" : "tools")") }
    if sources > 0 { parts.append("\(sources) \(sources == 1 ? "source" : "sources")") }
    if planTotal > 0 { parts.append("Plan \(planDone)/\(planTotal)") }
    let head = parts.isEmpty ? "Trace" : parts.joined(separator: " · ")
    return TraceSummary(
        head: head,
        running: running,
        failed: failed,
        hasRunningSince: hasRunningSince)
}

/// Returns the leading status glyph for a trace step.
public func traceStepGlyph(_ state: ToolState, kind: ToolKind?) -> String {
    if state == .running { return "↻" }
    if state == .failed { return "✕" }
    if kind == .thought { return "◦" }
    if kind == .plan { return "☑" }
    return "✓"
}

/// Returns the status glyph for a plan checklist item.
public func traceItemGlyph(_ state: TraceItemState) -> String {
    switch state {
    case .done: "✓"
    case .running: "↻"
    case .failed: "✕"
    default: "○"
    }
}

/// Converts optional 1-based highlighted line numbers into a fast lookup set.
public func highlightSet(_ lines: [UInt32]?) -> Set<Int> {
    guard let lines, !lines.isEmpty else { return [] }
    return Set(lines.compactMap { $0 > 0 ? Int($0) : nil })
}
