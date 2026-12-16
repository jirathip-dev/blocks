import Blocks
import SwiftUI

internal struct StepsPlayBlock: View {
    @Environment(\.look) private var look
    @Environment(\.behaved) private var behaved
    @Environment(\.setState) private var setState
    @Environment(\.accessibilityReduceMotion) private var reduce
    @Environment(\.fixedNow) private var fixedNow
    @State private var playing = false
    @State private var seen = false
    @State private var started = false
    internal let block: Steps

    private var at: Steps.At { block.at(block.id.flatMap { behaved.state[$0] }) }
    private var still: Bool { reduce || look.motion == 0 }

    internal var body: some View {
        let at = self.at
        VStack(alignment: .leading, spacing: Token.s2) {
            if let title = block.title {
                LookText(.section, title, 12).foregroundStyle(look.palette.mute)
            }
            HStack(spacing: Token.s2) {
                ScrollView(.horizontal) {
                    HStack(spacing: Scale.gap) { chips(at) }
                }
                .scrollIndicators(.hidden).modifier(ScrollEdgeFade(axis: .horizontal))
                .accessibilityElement(children: .contain).accessibilityLabel("Story")
                Button { toggle() } label: {
                    Text(playing ? "Pause" : "Play").ui(Token.fs, .semibold, look).foregroundStyle(look.palette.link)
                }
                .buttonStyle(.plain).pointer().frame(minHeight: 44)
                .accessibilityLabel(playing ? "Pause demo" : "Play demo")
            }
            Text(block.line(at)).ui(Token.fs, .regular, look).foregroundStyle(look.palette.foreground)
            BlockStack(blocks: block.blocks ?? []).contentShape(Rectangle()).onTapGesture {
                let len = block.storylines.indices.contains(at.story) ? block.storylines[at.story].steps.count : 0
                user((at.story, at.step < len ? at.step + 1 : 1))
            }
            captions(at)
        }
        .accessibilityElement(children: .contain).accessibilityLabel(block.title ?? "")
        .task(id: "\(playing) \(seen) \(block.held(at))") {
            guard playing, seen else { return }
            try? await Task.sleep(for: .seconds(block.hold(at)))
            guard !Task.isCancelled else { return }
            if let next = block.next(at) { go(next) } else { playing = false }
        }
        .onAppear {
            seen = true
            guard !still, !started, fixedNow == nil else { return }
            started = true
            playing = true
            go((0, 1))
        }
        .onDisappear { seen = false }
    }

    @ViewBuilder private func chips(_ at: Steps.At) -> some View {
        ForEach(Array(block.storylines.enumerated()), id: \.offset) { i, story in
            let on = i == at.story
            Button { user((i, 1)) } label: {
                Text(story.label).ui(Scale.cell, .semibold, look)
                    .foregroundStyle(on ? look.palette.background : look.palette.foreground)
                    .padding(.horizontal, Token.s3).frame(minHeight: 44)
            }
            .buttonStyle(.plain).pointer()
            .background(on ? look.palette.link : look.palette.edge.opacity(Token.wash), in: look.pill)
            .accessibilityAddTraits(on ? .isSelected : [])
        }
    }

    @ViewBuilder private func captions(_ at: Steps.At) -> some View {
        let lit = block.lit(at.step)
        let caps = block.captions ?? []
        if !caps.isEmpty {
            ViewThatFits(in: .horizontal) {
                HStack(alignment: .top, spacing: Token.s2) { caption(caps, lit, at) }
                VStack(alignment: .leading, spacing: Token.s2) { caption(caps, lit, at) }
            }
            .accessibilityElement(children: .contain).accessibilityLabel("Captions")
        }
    }

    @ViewBuilder private func caption(_ caps: [StoryCaption], _ lit: Int?, _ at: Steps.At) -> some View {
        ForEach(Array(caps.enumerated()), id: \.offset) { i, c in
            Button { user((at.story, Int(c.step))) } label: {
                VStack(alignment: .leading, spacing: Scale.pad) {
                    Text(c.title).ui(Token.fs, .semibold, look).foregroundStyle(look.palette.foreground)
                    if let sub = c.subtitle, !sub.isEmpty {
                        Text(sub).ui(Token.meta, .regular, look).foregroundStyle(look.palette.mute)
                    }
                }
                .frame(maxWidth: .infinity, alignment: .leading).padding(Token.s3)
                .overlay(
                    RoundedRectangle(cornerRadius: look.radius(Token.s3))
                        .strokeBorder(i == lit ? look.palette.link : look.palette.edge, lineWidth: i == lit ? Token.ring : 1))
            }
            .buttonStyle(.plain).pointer()
            .accessibilityAddTraits(i == lit ? .isSelected : [])
            .accessibilityValue(i == lit ? "Current step" : "")
        }
    }

    private func toggle() {
        if !playing, !started {
            started = true
            go((0, 1))
        }
        playing.toggle()
    }

    private func user(_ next: Steps.At) {
        playing = false
        started = true
        go(next)
        AccessibilityNotification.Announcement(block.line(next)).post()
    }

    private func go(_ next: Steps.At) {
        guard let id = block.id else { return }
        let tiles = look.tiles ?? .default
        withAnimation(still ? nil : eased(look.easing, tiles.enter * 2 * look.motion)) {
            setState([id: .string(block.held(next))])
        }
    }
}
