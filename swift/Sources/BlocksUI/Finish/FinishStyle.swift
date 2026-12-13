import Blocks
import SwiftUI

/// How an app draws every part that wears one finish.
public protocol FinishStyle: Sendable {
    associatedtype Body: View
    @ViewBuilder @MainActor func body(_ part: FinishPart) -> Body
}

/// One part, as its finish's style is handed it.
public struct FinishPart {
    public let finish: Finish
    public let content: AnyView
    public let variant: Finish.Variant?
    public let tint: Color?
    public let radius: CGFloat
    public let isPressed: Bool
    public let text: String?
    public let size: CGFloat
    public let weight: Font.Weight
    /// How full a gauge's face is, 0 to 1; nil with no reading, and for every other finish.
    public let fraction: Double?

    /// The radius of a pill: larger than any pill is tall, so a rounded rectangle clamps it.
    public static let pill: CGFloat = 99

    fileprivate init(_ facts: Facts, _ finish: Finish, _ content: AnyView, _ isPressed: Bool) {
        (self.finish, self.content, self.isPressed) = (finish, content, isPressed)
        (variant, tint, radius) = (facts.variant, facts.tint, facts.radius)
        (text, size, weight, fraction) = (facts.text, facts.size, facts.weight, facts.fraction)
    }

    internal struct Facts {
        fileprivate let finish: Finish?
        fileprivate var variant: Finish.Variant?
        fileprivate var tint: Color?
        fileprivate var radius: CGFloat = 0
        fileprivate var text: String?
        fileprivate var size: CGFloat = 0
        fileprivate var weight = Font.Weight.regular
        fileprivate var fraction: Double?

        internal static func ground(
            _ finish: Finish, radius: CGFloat, tint: Color? = nil, variant: Finish.Variant? = nil
        ) -> Self {
            Self(finish: finish, variant: variant, tint: tint, radius: radius)
        }

        internal static func lettered(_ finish: Finish?, _ text: String, _ size: CGFloat, _ weight: Font.Weight) -> Self {
            Self(finish: finish, text: text, size: size, weight: weight)
        }

        internal static func scaled(
            _ finish: Finish, fraction: Double?, variant: Finish.Variant?, text: String?, _ size: CGFloat,
            _ weight: Font.Weight
        ) -> Self {
            Self(finish: finish, variant: variant, text: text, size: size, weight: weight, fraction: fraction)
        }
    }
}

extension View {
    /// Draws every part below that wears `finish` with `style`, in place of Blocks' own paint.
    public func finishStyle<S: FinishStyle>(_ finish: Finish, _ style: S) -> some View {
        transformEnvironment(\.finishStyles) { $0[finish] = { AnyView(style.body($0)) } }
    }

    internal func finished<Plain: View>(_ facts: FinishPart.Facts, @ViewBuilder plain: @escaping (Self) -> Plain)
        -> some View
    {
        Finished(base: self, facts: facts, plain: plain)
    }
}

extension EnvironmentValues {
    @Entry fileprivate var finishStyles: [Finish: @MainActor @Sendable (FinishPart) -> AnyView] = [:]

    internal var paintsGround: Bool { Finish.grounds.contains { finishStyles[$0] != nil } }
}

extension Finish {
    fileprivate static let grounds: [Self] = [.surface, .tint, .button]
}

extension Look {
    internal var pillCorner: CGFloat { square ? 0 : style.corners == .one ? (tiles?.radius ?? 0) : FinishPart.pill }
}

internal struct StyledGround: PreferenceKey {
    internal static var defaultValue: Bool { false }

    internal static func reduce(value: inout Bool, nextValue: () -> Bool) { value = value || nextValue() }
}

private struct Finished<Base: View, Plain: View>: View {
    @Environment(\.finishStyles) private var styles
    @Environment(\.partPressed) private var pressed
    @Environment(\.reportsBlocks) private var reports
    let base: Base
    let facts: FinishPart.Facts
    let plain: (Base) -> Plain

    var body: some View {
        drawn.transformPreference(WornFinishes.self) { worn in
            if reports, let finish = facts.finish { worn["", default: []].insert(finish.rawValue) }
        }
    }

    @ViewBuilder private var drawn: some View {
        if let finish = facts.finish, let style = styles[finish] {
            style(FinishPart(facts, finish, AnyView(base), pressed))
                .transformPreference(StyledGround.self) { $0 = $0 || Finish.grounds.contains(finish) }
        } else {
            plain(base)
        }
    }
}
