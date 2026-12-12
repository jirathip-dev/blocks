import Blocks
import SwiftUI

/// A form's or lines' autosave status: each change of `values` marks it unsaved and sends `save.action` once, `wait` ms after the last, with the version; a refused send shows the conflict and sends no more.
internal struct Autosaved: View {
    private static let words: [SaveState: String] = [
        .dirty: "Unsaved changes", .saving: "Saving…", .saved: "Saved", .conflict: "Not saved: changed elsewhere, reload to see it",
    ]
    @Environment(\.look) private var look
    @Environment(\.act) private var act
    @Environment(\.acted) private var acted
    @State private var state: SaveState?
    @State private var base: [String: JSONValue]?
    internal let save: Autosave
    internal let values: [String: JSONValue]

    internal init(save: Autosave, values: [String: JSONValue]) {
        (self.save, self.values) = (save, values)
        _state = State(initialValue: save.state)
    }

    internal var body: some View {
        let said = state.map { Self.words[$0] ?? $0.rawValue } ?? ""
        Text(said).ui(Scale.meta, .regular, look).foregroundStyle(state == .conflict ? look.palette.red : look.palette.mute)
            .accessibilityAddTraits(.updatesFrequently).accessibilityHidden(said.isEmpty)
            .task(id: values) { await edited() }
            .onChange(of: save) { (state, base) = (save.state, values) }
            .onChange(of: said) { if !said.isEmpty { AccessibilityNotification.Announcement(said).post() } }
    }

    private func edited() async {
        guard let base else { return base = values }
        guard values != base, state != .conflict else { return }
        state = .dirty
        try? await Task.sleep(for: .milliseconds(Int(save.wait ?? 800)))
        guard !Task.isCancelled else { return }
        state = .saving
        var sent = values
        if let version = save.version { sent["version"] = .string(version) }
        let a = BlockAction(action: save.action, values: sent)
        var ok = true
        if let acted { ok = await acted(a) } else { act(a) }
        if state == .saving { state = ok ? .saved : .conflict }
    }
}
