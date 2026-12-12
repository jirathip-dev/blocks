import Blocks
import Observation
import SwiftUI

/// A tapped act: confirms if asked, sets local state, then follows the tap's link, thread or sheet, or sends its action.
public struct ActButton<Label: View>: View {
    @Environment(\.behaved) private var behaved
    @Environment(\.pending) private var sent
    @State private var pending: Source?
    private let fire = Fire()
    private let action: String?
    private let source: Source
    private let values: [String: JSONValue]
    private let label: Label

    public init(
        action: String? = nil, source: Source, values: [String: JSONValue] = [:], @ViewBuilder label: () -> Label
    ) {
        (self.action, self.source, self.values, self.label) = (action, source, values, label())
    }

    public var body: some View {
        Button {
            if source.confirm == nil { fire(source, action: action, values: values) } else { pending = source }
        } label: {
            label
        }
        .pressable(sends)
        .modifier(Confirming(pending: $pending) { _ in fire(source, action: action, values: values) })
        .modifier(Identified(id: sends, action: true))
        .disabled(sends.map { behaved.view.acts.contains($0) || sent.contains($0) } == true)
        .opacity(sends.map(sent.contains) == true ? 0.5 : 1)
    }

    private var sends: String? {
        let tap = source.tap
        return tap?.url ?? tap?.thread ?? tap?.open ?? tap?.sheet == nil ? source.sent(action)?.action : nil
    }
}

/// What a tapped act does: sets local state, then follows its link, thread or sheet, or sends its action.
@MainActor
internal struct Fire: DynamicProperty {
    @Environment(\.act) private var act
    @Environment(\.behaved) private var behaved
    @Environment(\.forms) private var forms
    @Environment(\.setState) private var setState
    @Environment(\.openURL) private var openURL
    @Environment(\.openThread) private var openThread
    @Environment(\.open) private var open
    @Environment(\.openBeside) private var openBeside

    internal func callAsFunction(_ source: Source, action: String? = nil, values: [String: JSONValue] = [:]) {
        Haptics.play(source.haptic)
        let tap = source.tap
        if let copy = tap?.copy { Clipboard.copy(copy) }
        let set = Behaviour.tap(tap?.set ?? [], state: behaved.state)
        if !set.isEmpty { setState(set) }
        if let link = tap?.url, linkable(link), let url = URL(string: link) {
            openURL(url)
        } else if let thread = tap?.thread {
            openThread(thread)
        } else if let path = tap?.open, let openBeside {
            openBeside(path)
        } else if let tap, let path = tap.sheet ?? tap.open {
            open(tap.focus.map { "\(path)#\($0)" } ?? path)
        } else if let form = source.form, forms?.busy.contains(form) == true {
            return
        } else {
            let carried = (source.form.flatMap { forms?.values[$0] } ?? [:]).merging(values) { $1 }
            if let action = source.sent(action, values: carried) { act(action) }
        }
    }
}

internal struct Confirming: ViewModifier {
    @Binding internal var pending: Source?
    internal let run: (Source) -> Void

    internal func body(content: Content) -> some View {
        let confirm = pending?.confirm
        content.confirmationDialog(
            confirm?.title ?? "",
            isPresented: Binding(get: { pending != nil }, set: { if !$0 { pending = nil } }),
            titleVisibility: .visible,
            presenting: pending
        ) { source in
            Button(confirm?.accept ?? "OK", role: confirm?.destructive == true ? .destructive : nil) { run(source) }
            Button("Cancel", role: .cancel) {}
        } message: { _ in
            if let message = confirm?.message { Text(message) }
        }
    }
}

@MainActor @Observable
internal final class Forms {
    internal var values: [String: [String: JSONValue]] = [:]
    internal var busy: Set<String> = []
}

internal struct WithForms: ViewModifier {
    @State private var forms = Forms()

    internal func body(content: Content) -> some View {
        content.environment(\.forms, forms)
    }
}

extension EnvironmentValues {
    @Entry internal var forms: Forms?
}
