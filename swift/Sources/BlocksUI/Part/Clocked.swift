import SwiftUI

extension EnvironmentValues {
    /// The moment blocks draw time at in place of the wall clock: a snapshot's fixed `now`; `nil` reads the wall clock.
    @Entry public var fixedNow: Date?
}

extension Optional where Wrapped == Date {
    /// The fixed moment, else the wall clock's now: the one wall-clock read in the views.
    internal var orNow: Date { self ?? Date() }
}

/// A view drawn from the time now: each `every` seconds (each minute with none) on the wall clock, or once at the fixed `now`.
internal struct Clocked<Content: View>: View {
    @Environment(\.fixedNow) private var fixed
    internal var every: TimeInterval?
    @ViewBuilder internal let content: (Date) -> Content

    internal var body: some View {
        if let fixed {
            content(fixed)
        } else if let every {
            TimelineView(.periodic(from: fixed.orNow, by: every)) { content($0.date) }
        } else {
            TimelineView(.everyMinute) { content($0.date) }
        }
    }
}

/// Seconds as a running clock: `42s`, `1m 5s`.
internal func clock(_ seconds: Int) -> String { "\(seconds >= 60 ? "\(seconds / 60)m " : "")\(seconds % 60)s" }
