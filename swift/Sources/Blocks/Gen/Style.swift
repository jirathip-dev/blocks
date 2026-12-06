
public struct Style: Codable, Equatable, Sendable {
    public var buttons: Buttons?
    public var easing: Easing?
    public var figures: Figures?
    public var fills: Fills
    public var format: UInt8
    public var labels: [String: StyleLabel]
    public var marks: Marks
    public var motion: Double?
    public var page: Backdrop?
    public var radius: Double
    public var sections: Sections
    public var space: Double?
    public var surface: Surface
    public var type: TypeDesign

    public init(buttons: Buttons? = nil, easing: Easing? = nil, figures: Figures? = nil, fills: Fills, format: UInt8, labels: [String: StyleLabel], marks: Marks, motion: Double? = nil, page: Backdrop? = nil, radius: Double, sections: Sections, space: Double? = nil, surface: Surface, type: TypeDesign) {
        self.buttons = buttons
        self.easing = easing
        self.figures = figures
        self.fills = fills
        self.format = format
        self.labels = labels
        self.marks = marks
        self.motion = motion
        self.page = page
        self.radius = radius
        self.sections = sections
        self.space = space
        self.surface = surface
        self.type = type
    }
}

public struct Backdrop: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let dots = Self(rawValue: "dots")
    public static let plain = Self(rawValue: "plain")
    public static let all: [Self] = [.dots, .plain]
}

public struct Buttons: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let plain = Self(rawValue: "plain")
    public static let filled = Self(rawValue: "filled")
    public static let all: [Self] = [.plain, .filled]
}

public struct Easing: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let standard = Self(rawValue: "standard")
    public static let calm = Self(rawValue: "calm")
    public static let bouncy = Self(rawValue: "bouncy")
    public static let spring = Self(rawValue: "spring")
    public static let all: [Self] = [.standard, .calm, .bouncy, .spring]
}

public struct Figures: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let `default` = Self(rawValue: "default")
    public static let tabular = Self(rawValue: "tabular")
    public static let all: [Self] = [.`default`, .tabular]
}

public struct Fills: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let tint = Self(rawValue: "tint")
    public static let outline = Self(rawValue: "outline")
    public static let solid = Self(rawValue: "solid")
    public static let all: [Self] = [.tint, .outline, .solid]
}

public struct LabelCase: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let asIs = Self(rawValue: "as-is")
    public static let lower = Self(rawValue: "lower")
    public static let upper = Self(rawValue: "upper")
    public static let all: [Self] = [.asIs, .lower, .upper]
}

public struct Marks: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let symbols = Self(rawValue: "symbols")
    public static let text = Self(rawValue: "text")
    public static let all: [Self] = [.symbols, .text]
}

public struct Sections: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let title = Self(rawValue: "title")
    public static let quiet = Self(rawValue: "quiet")
    public static let all: [Self] = [.title, .quiet]
}

public struct StyleLabel: Codable, Equatable, Sendable {
    public var `case`: LabelCase?
    public var prefix: String?
    public var suffix: String?

    public init(`case`: LabelCase? = nil, prefix: String? = nil, suffix: String? = nil) {
        self.`case` = `case`
        self.prefix = prefix
        self.suffix = suffix
    }
}

public struct Surface: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let glass = Self(rawValue: "glass")
    public static let dashed = Self(rawValue: "dashed")
    public static let solid = Self(rawValue: "solid")
    public static let all: [Self] = [.glass, .dashed, .solid]
}

public struct TypeDesign: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let `default` = Self(rawValue: "default")
    public static let mono = Self(rawValue: "mono")
    public static let serif = Self(rawValue: "serif")
    public static let all: [Self] = [.`default`, .mono, .serif]
}

public struct LabelRole: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let kind = Self(rawValue: "kind")
    public static let header = Self(rawValue: "header")
    public static let group = Self(rawValue: "group")
    public static let section = Self(rawValue: "section")
    public static let title = Self(rawValue: "title")
    public static let button = Self(rawValue: "button")
    public static let chip = Self(rawValue: "chip")
    public static let back = Self(rawValue: "back")
    public static let said = Self(rawValue: "said")
    public static let picked = Self(rawValue: "picked")
    public static let screen = Self(rawValue: "screen")
    public static let all: [Self] = [.kind, .header, .group, .section, .title, .button, .chip, .back, .said, .picked, .screen]
}

public enum Finish: String, Sendable, CaseIterable {
    case surface = "surface"
    case tint = "tint"
    case button = "button"
    case mark = "mark"
    case gauge = "gauge"
    case kindLabel = "kind-label"
    case headerLabel = "header-label"
    case groupLabel = "group-label"
    case sectionLabel = "section-label"
    case titleLabel = "title-label"
    case buttonLabel = "button-label"
    case chipLabel = "chip-label"
    case backLabel = "back-label"
    case saidLabel = "said-label"
    case pickedLabel = "picked-label"
    case screenLabel = "screen-label"
}

extension Finish {
    public enum Variant: String, Sendable, CaseIterable {
        case primary = "primary"
    }
}
