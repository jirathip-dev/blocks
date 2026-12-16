import Foundation
import XCTest

/// A seeded monkey: `try Monkey(seed: 7, steps: 40).run(XCUIApplication())` in a UI test taps, audits and fails with the seed and step.
public struct Monkey: Sendable {
    public let seed: UInt64
    public let steps: Int
    public let hang: Duration
    public let audit: XCUIAccessibilityAuditType

    public init(seed: UInt64, steps: Int, hang: Duration = .seconds(10), audit: XCUIAccessibilityAuditType = .all) {
        (self.seed, self.steps, self.hang, self.audit) = (seed, steps, hang, audit)
    }

    /// Launches the app, audits and taps a seeded pick of hittable elements each step; replays when the app launches from the same saved state.
    @MainActor
    public func run(_ app: XCUIApplication) throws -> [MonkeyTap] {
        var draw = SeededDraw(seed: seed)
        var taps: [MonkeyTap] = []
        app.launch()
        let clock = ContinuousClock()
        var since = clock.now
        for step in 0...steps {
            var shown = try look(app, step: step)
            while true {
                let took = clock.now - since
                guard took <= hang else {
                    throw MonkeyFailure(seed: seed, step: step, what: "no settled UI within \(hang), took \(took)")
                }
                let again = try look(app, step: step)
                if Self.frames(again) == Self.frames(shown) { break }
                shown = again
            }
            try check(app, step: step)
            guard step < steps else { break }
            let targets = Self.targets(shown)
            guard !targets.isEmpty else { throw MonkeyFailure(seed: seed, step: step, what: "no hittable element to tap") }
            let target = targets[draw.below(targets.count)]
            taps.append(MonkeyTap(step: step, type: target.elementType.rawValue, identifier: target.identifier, label: target.label))
            since = clock.now
            app.coordinate(withNormalizedOffset: .zero).withOffset(CGVector(dx: target.frame.midX, dy: target.frame.midY)).tap()
            if app.state == .runningBackground { app.activate() }
        }
        return taps
    }

    @MainActor
    private func look(_ app: XCUIApplication, step: Int) throws -> any XCUIElementSnapshot {
        guard app.state != .notRunning, app.state != .unknown else {
            throw MonkeyFailure(seed: seed, step: step, what: "the app crashed")
        }
        do {
            return try app.snapshot()
        } catch {
            throw MonkeyFailure(seed: seed, step: step, what: "no UI response: \(error.localizedDescription)")
        }
    }

    @MainActor
    private func check(_ app: XCUIApplication, step: Int) throws {
        guard !audit.isEmpty else { return }
        var issues: [String] = []
        let audited = { [audit] in
            try app.performAccessibilityAudit(for: audit) { issue in
                let on = issues.count < 5 ? issue.element.map { " on '\($0.label)' at \($0.frame)" } : nil
                issues.append(issue.compactDescription + (on ?? ""))
                return true
            }
        }
        do {
            try audited()
        } catch {
            issues.removeAll()
            do {
                try audited()
            } catch {
                throw MonkeyFailure(seed: seed, step: step, what: "accessibility audit did not finish twice: \(error.localizedDescription)")
            }
        }
        guard issues.isEmpty else {
            throw MonkeyFailure(seed: seed, step: step, what: "accessibility audit: " + issues.joined(separator: "; "))
        }
    }

    private static let tappable: Set<XCUIElement.ElementType> = [
        .button, .cell, .link, .switch, .toggle, .slider, .segmentedControl, .tab, .menuItem, .menuButton, .popUpButton,
        .checkBox, .radioButton, .disclosureTriangle, .stepper,
    ]

    @MainActor
    private static func targets(_ root: any XCUIElementSnapshot) -> [any XCUIElementSnapshot] {
        let window = root.children.first { $0.elementType == .window }?.frame ?? root.frame
        return walk(root).filter {
            tappable.contains($0.elementType) && $0.isEnabled && $0.frame.width > 1 && $0.frame.height > 1
                && window.contains(CGPoint(x: $0.frame.midX, y: $0.frame.midY))
        }
        .sorted { a, b in
            let (ay, by, ax, bx) = (a.frame.minY.rounded(), b.frame.minY.rounded(), a.frame.minX.rounded(), b.frame.minX.rounded())
            return ay != by ? ay < by : ax != bx ? ax < bx : a.label < b.label
        }
    }

    @MainActor
    private static func frames(_ root: any XCUIElementSnapshot) -> [CGRect] {
        walk(root).map(\.frame)
    }

    @MainActor
    private static func walk(_ node: any XCUIElementSnapshot) -> [any XCUIElementSnapshot] {
        [node] + node.children.flatMap(walk)
    }
}

/// One tap the monkey made: the step and the element's type, identifier and label.
public struct MonkeyTap: Equatable, Sendable, CustomStringConvertible {
    public let step: Int
    public let type: UInt
    public let identifier: String
    public let label: String

    public var description: String { "step \(step): tap type \(type) \"\(identifier)\" \"\(label)\"" }
}

/// Why a monkey run failed, naming the seed and step that replay it.
public struct MonkeyFailure: Error, CustomStringConvertible, LocalizedError {
    public let seed: UInt64
    public let step: Int
    public let what: String

    public var description: String { "monkey seed \(seed) step \(step): \(what)" }
    public var errorDescription: String? { description }
}

struct SeededDraw {
    private var state: UInt64

    init(seed: UInt64) { state = seed }

    mutating func next() -> UInt64 {
        state &+= 0x9E37_79B9_7F4A_7C15
        var z = state
        z = (z ^ (z >> 30)) &* 0xBF58_476D_1CE4_E5B9
        z = (z ^ (z >> 27)) &* 0x94D0_49BB_1331_11EB
        return z ^ (z >> 31)
    }

    mutating func below(_ count: Int) -> Int {
        Int(next() % UInt64(count))
    }
}
