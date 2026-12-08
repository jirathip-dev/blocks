import Blocks
import SwiftUI

/// One terminal's input, as statecharts 2 and 3 of the terminal ADR: what waits to go out, the focus, the box's fit and the last size sent.
@MainActor
package final class TermTyping {
    /// How long the box must stay one size before its fit is sent, in ms.
    package static let settle = 300

    private var box = TermOutbox()
    private var due = false
    private var fit: TermSize?
    private var sent: TermSize?
    private var waited = 0
    private var focused = false
    private var grid = TermSize(cols: 1, rows: 1)
    private var input: String?
    private var block: String?
    private var post: @MainActor (BlockAction, @escaping @MainActor (Bool) -> Void) -> Void = { _, ok in ok(false) }

    /// Whether the terminal takes input: a read-only one drops every event where it is made.
    package var typed: Bool { input != nil }

    internal func wire(_ t: Terminal, post: @escaping @MainActor (BlockAction, @escaping @MainActor (Bool) -> Void) -> Void) {
        (input, block, grid, self.post) = (t.input, t.id, TermSize(cols: t.cols, rows: t.rows.count), post)
    }

    /// Text typed or committed.
    package func type(_ text: String) {
        if !text.isEmpty { push(.text(TermEventText(text: text))) }
    }

    /// A key press: true when it is a `key` event and was taken, false when it types text or is the host's own.
    package func press(_ p: Press) -> Bool {
        guard case .key(let k)? = TermEvent.typed(p) else { return false }
        push(.key(k))
        return true
    }

    /// The clipboard's text pasted.
    package func paste(_ text: String) {
        if !text.isEmpty { push(.paste(TermEventPaste(text: text))) }
    }

    /// Focus came: sends `focus`, and the fit when it is not the grid.
    package func focus() {
        guard !focused else { return }
        focused = true
        push(.focus(TermEventFocus()))
        if let fit, fit != grid { resize(fit) }
    }

    /// Focus left: sends `blur`.
    package func blur() {
        guard focused else { return }
        focused = false
        push(.blur(TermEventBlur()))
    }

    /// The box's fit as drawn; a new one starts the settle over.
    package func measured(_ f: TermSize) {
        guard f != fit else { return }
        (fit, waited) = (f, 0)
    }

    /// `ms` of the host's timer passed: once the box has settled, sends its fit when it is not the last size sent.
    package func elapse(_ ms: Int) {
        waited += ms
        guard waited >= Self.settle, let fit, fit != sent else { return }
        resize(fit)
    }

    /// The display frame ended: what was held goes out as one action.
    package func frame() {
        due = false
        send(box.post(.frame))
    }

    private func resize(_ f: TermSize) {
        sent = f
        push(.resize(TermEventResize(cols: f.cols, rows: f.rows)))
    }

    private func push(_ e: TermEvent) {
        guard input != nil else { return }
        _ = box.post(.event(e))
        guard !due else { return }
        due = true
        Task { @MainActor [weak self] in self?.frame() }
    }

    private func send(_ events: [TermEvent]?) {
        guard let events, let input else { return }
        guard let values = try? JSONValue(events) else { return send(box.post(.answer(ok: false))) }
        post(BlockAction(action: input, block: block, values: ["events": values])) { [weak self] ok in
            guard let self else { return }
            send(box.post(.answer(ok: ok)))
        }
    }
}

/// The input of each terminal drawn below, by id, kept across draws.
@MainActor
package final class TermDesk {
    private var typings: [String: TermTyping] = [:]

    package init() {}

    /// The input of terminal `id`, made the first time it is asked for.
    package func typing(_ id: String) -> TermTyping {
        if let t = typings[id] { return t }
        let t = TermTyping()
        typings[id] = t
        return t
    }

    /// The input of terminal `id` once it is drawn.
    package func drawn(_ id: String) -> TermTyping? { typings[id] }

    /// `ms` of the host's timer passed for every terminal.
    package func elapse(_ ms: Int) { for t in typings.values { t.elapse(ms) } }

    /// The display frame ended for every terminal.
    package func frame() { for t in typings.values { t.frame() } }
}

extension View {
    /// Keeps the terminals' input in `desk` across draws, for the harness.
    package func terms(_ desk: TermDesk) -> some View { environment(\.terms, desk) }
}

extension EnvironmentValues {
    @Entry internal var terms: TermDesk?
}
