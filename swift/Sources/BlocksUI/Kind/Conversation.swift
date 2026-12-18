import Blocks
import SwiftUI

/// Opt-in presentation for a transcript and its pill composer.
public struct Conversation: Sendable {
    public var spacious = true
    public var personal = false
    public var avatar: (@MainActor @Sendable () -> AnyView)?
    public var tint: Color?
    public var commands = true
    public var shortcuts: [Act] = []
    public var waveforms: [String: [Float]] = [:]
    public var voice: VoiceBar?

    public init() {}
}

/// Current microphone state supplied by the host recording session.
public struct VoiceBar: Sendable {
    public var time: String
    public var levels: [Float]
    public var locked: Bool
    public var stopped: Bool

    public init(time: String, levels: [Float], locked: Bool, stopped: Bool) {
        self.time = time
        self.levels = levels
        self.locked = locked
        self.stopped = stopped
    }
}

extension EnvironmentValues {
    @Entry public var blocksConversation: Conversation? = nil
}

internal struct RecordingBar: View {
    @Environment(\.look) private var look
    internal let bar: VoiceBar
    internal let post: (String) -> Void

    @Environment(\.accessibilityReduceMotion) private var reduce

    private var motion: Animation? {
        guard !reduce, !look.still, look.motion > 0 else { return nil }
        return eased(look.easing, (look.tiles ?? .default).enter * look.motion)
    }

    internal var body: some View {
        HStack(spacing: Scale.pad) {
            if bar.locked {
                Button { post("cancel") } label: {
                    Image(systemName: "trash").frame(width: Scale.hit, height: Scale.hit)
                }.accessibilityLabel("Discard recording")
            } else {
                Circle().fill(look.palette.red).frame(width: Token.s2, height: Token.s2)
                    .padding(.leading, Scale.gap)
            }
            Text(bar.time).monospacedDigit().fixedSize()
            if bar.locked {
                WaveMeter(levels: bar.levels).foregroundStyle(look.palette.lead)
                    .animation(motion, value: bar.levels)
                if !bar.stopped {
                    Button { post("stop") } label: {
                        Image(systemName: "stop.circle").frame(width: Scale.hit, height: Scale.hit)
                    }.accessibilityLabel("Stop recording")
                }
                Button { post("send") } label: {
                    Image(systemName: "arrow.up.circle.fill").font(.title2).foregroundStyle(look.palette.lead)
                        .frame(width: Scale.hit, height: Scale.hit)
                }.accessibilityLabel("Send voice note")
            } else {
                Button("Cancel") { post("cancel") }.frame(maxWidth: .infinity)
                Button { post("lock") } label: {
                    Image(systemName: "lock.open").frame(width: Scale.hit, height: Scale.hit)
                }.accessibilityLabel("Lock recording")
            }
        }
        .buttonStyle(.plain)
        .ui(Scale.cell, .medium, look).frame(minHeight: Scale.hit).padding(.horizontal, Scale.pad)
        .foregroundStyle(look.palette.foreground)
        .surface(look, radius: Scale.hit, floating: true)
        .animation(motion, value: bar.locked)
        .animation(motion, value: bar.stopped)
    }
}

internal struct WaveMeter: View {
    internal let levels: [Float]

    internal var body: some View {
        HStack(spacing: Scale.pad) {
            ForEach(Array(levels.suffix(18).enumerated()), id: \.offset) { _, level in
                Capsule().frame(maxWidth: Scale.pad)
                    .frame(height: max(Scale.pad, CGFloat(level) * Scale.hit / 2))
            }
        }.frame(maxWidth: .infinity).accessibilityHidden(true)
    }
}

internal struct HoldMic<Content: View>: View {
    internal let recording: Bool
    internal let dictate: () -> Void
    internal let voice: (String) -> Void
    @ViewBuilder internal let content: () -> Content
    @GestureState private var held = false

    internal var body: some View {
        content().contentShape(.rect)
            .gesture(
                LongPressGesture(minimumDuration: 0.35, maximumDistance: Scale.hit)
                    .sequenced(before: LongPressGesture(minimumDuration: .infinity, maximumDistance: .infinity))
                    .updating($held) { value, state, _ in
                        if case .second(true, _) = value { state = true }
                    }
                    .exclusively(before: TapGesture().onEnded { dictate() }))
            .onChange(of: held) { _, now in
                if now { voice("hold") } else if recording { voice("release") }
            }
            .accessibilityLabel("Dictate").accessibilityAddTraits(.isButton)
            .accessibilityAction { dictate() }
            .accessibilityAction(named: "Record voice note") { voice("hold"); voice("lock") }
    }
}

extension Conversation {
    internal static func matches(_ items: [Act], draft: String) -> [Act] {
        let query = draft.dropFirst().lowercased()
        return items.flatMap { $0.menu ?? [$0] }.filter {
            ($0.action != nil || $0.tap != nil) && $0.label.lowercased().hasPrefix(query)
        }
    }
}
