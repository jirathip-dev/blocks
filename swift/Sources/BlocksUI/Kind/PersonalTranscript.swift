import Blocks
import SwiftUI

extension EnvironmentValues {
    @Entry internal var conversationActivity: Activity? = nil
}

internal struct PersonalTranscript {
    internal let blocks: [Block]
    internal let activity: Activity?

    internal init(_ input: [Block], personal: Bool) {
        guard personal, input.contains(where: Self.working),
            let index = input.lastIndex(where: { if case .section = $0 { return true }; return false }),
            case .section(var log) = input[index],
            let last = log.blocks.lastIndex(where: { if case .toast = $0 { return false }; return true }),
            case .message(let message) = log.blocks[last], message.role == .agent,
            let current = message.activity, (message.blocks ?? []).isEmpty, (message.files ?? []).isEmpty,
            message.menu == nil, message.react == nil, message.reactions == nil
        else {
            (blocks, activity) = (input, nil)
            return
        }
        var result = input
        log.blocks.remove(at: last)
        result[index] = .section(log)
        (blocks, activity) = (result, current)
    }

    private static func working(_ block: Block) -> Bool {
        guard case .composer(let composer) = block else { return false }
        return composer.look == .pill && composer.working != nil
    }

    internal static func runs(_ blocks: [Block]) -> [MessageRun] {
        var result: [MessageRun] = []
        var i = 0
        while i < blocks.count {
            let start = i
            i += 1
            if let state = state(blocks[start]) {
                while state != .failed && i < blocks.count && Self.state(blocks[i]) == state { i += 1 }
                result.append(MessageRun(start: start, end: i, grouped: true))
            } else {
                result.append(MessageRun(start: start, end: i, grouped: false))
            }
        }
        return result
    }

    private static func state(_ block: Block) -> ToolState? {
        guard case .tool(let tool) = block, (tool.kind ?? .tool) == .tool,
            tool.show == nil, tool.settled == nil, tool.tap == nil else { return nil }
        return tool.state
    }

    internal static func title(_ blocks: [Block]) -> String {
        guard case .tool(let tool) = blocks.first else { return "" }
        let count = blocks.count == 1 ? tool.name : "\(blocks.count) tools"
        let status = tool.state == .failed ? "Failed · " : ""
        let detail = blocks.count == 1 ? tool.summary : blocks.compactMap { block -> String? in
            if case .tool(let value) = block { return value.name }
            return nil
        }.joined(separator: ", ")
        return status + count + (detail.flatMap { $0.isEmpty ? nil : " · " + $0 } ?? "")
    }
}

internal struct ConversationProgress: View {
    @Environment(\.look) private var look
    @Environment(\.accessibilityReduceMotion) private var reduce
    internal var body: some View {
        if reduce || look.still || look.motion == 0 {
            Image(systemName: "arrow.triangle.2.circlepath")
        } else {
            ProgressView().controlSize(.small).tint(look.palette.green)
        }
    }
}

internal struct WorkingLine: View {
    @Environment(\.look) private var look
    @Environment(\.blocksConversation) private var profile
    @Environment(\.conversationActivity) private var activity
    @Environment(\.accessibilityReduceMotion) private var reduce
    internal let working: Working
    internal let stop: String?
    internal let act: (String) -> Void

    internal var body: some View {
        let phrase = activity?.phrase ?? "Working…"
        let still = reduce || look.still || look.motion == 0
        HStack(spacing: Token.s2) {
            Group {
                if let avatar = profile?.avatar { avatar() } else { ConversationProgress() }
            }.frame(width: Scale.avatar, height: Scale.avatar).accessibilityHidden(true)
            SheenText(text: phrase, size: Scale.cell, still: still || activity?.shimmer == false)
                .id(phrase).transition(.opacity)
                .animation(still ? nil : eased(look.easing, (look.tiles ?? .default).enter * look.motion), value: phrase)
                .accessibilityLabel(phrase).accessibilityAddTraits(.updatesFrequently)
            Spacer(minLength: 0)
            if let since = working.since.date {
                Clocked(every: 1) { now in
                    Text(clock(Int(max(0, now.timeIntervalSince(since)))))
                        .ui(Scale.meta, .regular, look).monospacedDigit().fixedSize()
                }.accessibilityHidden(true)
            }
            if let stop {
                Button { act(stop) } label: {
                    Label("Stop", systemImage: "stop.fill").ui(Scale.cell, .medium, look)
                        .frame(minHeight: Scale.avatar + Token.s2 * 2).fixedSize()
                }.buttonStyle(.plain).foregroundStyle(look.palette.foreground)
                    .modifier(Identified(id: stop, action: true))
            }
        }.foregroundStyle(look.palette.mute)
    }
}
