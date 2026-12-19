public let blocksSchemaVersion = 3

public struct Frame: Codable, Equatable, Sendable {
    public var from: UInt64?
    public var k: String
    public var ops: [Op]?
    public var rev: UInt64
    public var screen: Block?

    public init(from: UInt64? = nil, k: String, ops: [Op]? = nil, rev: UInt64, screen: Block? = nil) {
        self.from = from
        self.k = k
        self.ops = ops
        self.rev = rev
        self.screen = screen
    }
}

public struct Accept: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let image = Self(rawValue: "image")
    public static let pdf = Self(rawValue: "pdf")
    public static let sheet = Self(rawValue: "sheet")
    public static let all: [Self] = [.image, .pdf, .sheet]
}

public struct Accessory: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let chevron = Self(rawValue: "chevron")
    public static let none = Self(rawValue: "none")
    public static let all: [Self] = [.chevron, .none]
}

public struct Act: Codable, Equatable, Sendable {
    public var action: String?
    public var confirm: Confirm?
    public var enabled: Expr?
    public var form: String?
    public var haptic: Haptic?
    public var icon: String?
    public var kbd: [String]?
    public var label: String
    public var menu: [Act]?
    public var pressed: Bool?
    public var style: ButtonStyle?
    public var tap: Tap?
    public var tone: Tone?
    public var values: [String: JSONValue]?

    public init(action: String? = nil, confirm: Confirm? = nil, enabled: Expr? = nil, form: String? = nil, haptic: Haptic? = nil, icon: String? = nil, kbd: [String]? = nil, label: String, menu: [Act]? = nil, pressed: Bool? = nil, style: ButtonStyle? = nil, tap: Tap? = nil, tone: Tone? = nil, values: [String: JSONValue]? = nil) {
        self.action = action
        self.confirm = confirm
        self.enabled = enabled
        self.form = form
        self.haptic = haptic
        self.icon = icon
        self.kbd = kbd
        self.label = label
        self.menu = menu
        self.pressed = pressed
        self.style = style
        self.tap = tap
        self.tone = tone
        self.values = values
    }
}

public struct Action: Codable, Equatable, Sendable {
    public var action: String
    public var block: String?
    public var screen: String
    public var values: [String: JSONValue]?

    public init(action: String, block: String? = nil, screen: String, values: [String: JSONValue]? = nil) {
        self.action = action
        self.block = block
        self.screen = screen
        self.values = values
    }
}

public struct Activity: Codable, Equatable, Sendable {
    public var phrase: String
    public var shimmer: Bool?
    public var since: String

    public init(phrase: String, shimmer: Bool? = nil, since: String) {
        self.phrase = phrase
        self.shimmer = shimmer
        self.since = since
    }
}

public enum Affix: Codable, Equatable, Sendable {
    case string(String)
    case affixPart(AffixPart)

    public init(from decoder: any Decoder) throws {
        if let v = try? String(from: decoder) { self = .string(v) } else if let v = try? AffixPart(from: decoder) { self = .affixPart(v) } else { throw DecodingError.dataCorrupted(.init(codingPath: decoder.codingPath, debugDescription: "no Affix")) }
    }

    public func encode(to encoder: any Encoder) throws {
        switch self {
        case .string(let v): try v.encode(to: encoder)
        case .affixPart(let v): try v.encode(to: encoder)
        }
    }
}

public struct AffixPart: Codable, Equatable, Sendable {
    public var icon: String?
    public var kbd: [String]?
    public var text: String?

    public init(icon: String? = nil, kbd: [String]? = nil, text: String? = nil) {
        self.icon = icon
        self.kbd = kbd
        self.text = text
    }
}

public struct Alert: Codable, Equatable, Sendable {
    public var actions: [Act]?
    public var body: String?
    public var dismiss: AlertDismiss?
    public var icon: String?
    public var id: String?
    public var show: Expr?
    public var title: String
    public var tone: AlertTone?

    public init(actions: [Act]? = nil, body: String? = nil, dismiss: AlertDismiss? = nil, icon: String? = nil, id: String? = nil, show: Expr? = nil, title: String, tone: AlertTone? = nil) {
        self.actions = actions
        self.body = body
        self.dismiss = dismiss
        self.icon = icon
        self.id = id
        self.show = show
        self.title = title
        self.tone = tone
    }
}

public enum AlertDismiss: Codable, Equatable, Sendable {
    case bool(Bool)
    case string(String)

    public init(from decoder: any Decoder) throws {
        if let v = try? Bool(from: decoder) { self = .bool(v) } else if let v = try? String(from: decoder) { self = .string(v) } else { throw DecodingError.dataCorrupted(.init(codingPath: decoder.codingPath, debugDescription: "no AlertDismiss")) }
    }

    public func encode(to encoder: any Encoder) throws {
        switch self {
        case .bool(let v): try v.encode(to: encoder)
        case .string(let v): try v.encode(to: encoder)
        }
    }
}

public struct AlertTone: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let info = Self(rawValue: "info")
    public static let ok = Self(rawValue: "ok")
    public static let warn = Self(rawValue: "warn")
    public static let bad = Self(rawValue: "bad")
    public static let all: [Self] = [.info, .ok, .warn, .bad]
}

public struct Align: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let start = Self(rawValue: "start")
    public static let end = Self(rawValue: "end")
    public static let all: [Self] = [.start, .end]
}

public struct Answer: Codable, Equatable, Sendable {
    public var close: Bool?
    public var open: String?
    public var ops: [Op]?
    public var toast: Toast?

    public init(close: Bool? = nil, open: String? = nil, ops: [Op]? = nil, toast: Toast? = nil) {
        self.close = close
        self.open = open
        self.ops = ops
        self.toast = toast
    }
}

public struct AppBlock: Codable, Equatable, Sendable {
    public var fallback: Fallback?
    public var id: String?
    public var type: String

    public init(fallback: Fallback? = nil, id: String? = nil, type: String) {
        self.fallback = fallback
        self.id = id
        self.type = type
    }
}

public struct Attachment: Codable, Equatable, Sendable {
    public var name: String
    public var src: String?
    public var tap: Tap

    public init(name: String, src: String? = nil, tap: Tap) {
        self.name = name
        self.src = src
        self.tap = tap
    }
}

public struct Autosave: Codable, Equatable, Sendable {
    public var action: String
    public var state: SaveState?
    public var version: String?
    public var wait: UInt32?

    public init(action: String, state: SaveState? = nil, version: String? = nil, wait: UInt32? = nil) {
        self.action = action
        self.state = state
        self.version = version
        self.wait = wait
    }
}

public struct AxisScale: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let number = Self(rawValue: "number")
    public static let time = Self(rawValue: "time")
    public static let all: [Self] = [.number, .time]
}

public struct BackdropFrames: Codable, Equatable, Sendable {
    public var blink: String?
    public var faces: Facing?
    public var looks: [BackdropLook]?
    public var rest: String

    public init(blink: String? = nil, faces: Facing? = nil, looks: [BackdropLook]? = nil, rest: String) {
        self.blink = blink
        self.faces = faces
        self.looks = looks
        self.rest = rest
    }
}

public struct BackdropItem: Codable, Equatable, Sendable {
    public var at: BackdropSpot
    public var compact: BackdropSpot?
    public var depth: UInt8
    public var image: BackdropFrames
    public var land: BackdropLand?

    public init(at: BackdropSpot, compact: BackdropSpot? = nil, depth: UInt8, image: BackdropFrames, land: BackdropLand? = nil) {
        self.at = at
        self.compact = compact
        self.depth = depth
        self.image = image
        self.land = land
    }
}

public struct BackdropLand: Codable, Equatable, Sendable {
    public var on: String
    public var x: UInt8

    public init(on: String, x: UInt8) {
        self.on = on
        self.x = x
    }
}

public struct BackdropLayer: Codable, Equatable, Sendable {
    public var items: [BackdropItem]
    public var label: String

    public init(items: [BackdropItem], label: String) {
        self.items = items
        self.label = label
    }
}

public struct BackdropLook: Codable, Equatable, Sendable {
    public var src: String
    public var toward: Toward

    public init(src: String, toward: Toward) {
        self.src = src
        self.toward = toward
    }
}

public struct BackdropSpot: Codable, Equatable, Sendable {
    public var x: UInt8
    public var y: UInt8

    public init(x: UInt8, y: UInt8) {
        self.x = x
        self.y = y
    }
}

public struct Band: Codable, Equatable, Sendable {
    public var blocks: [Block]?
    public var header: String?
    public var id: String
    public var rows: [SceneRow]?
    public var type: String

    public init(blocks: [Block]? = nil, header: String? = nil, id: String, rows: [SceneRow]? = nil, type: String) {
        self.blocks = blocks
        self.header = header
        self.id = id
        self.rows = rows
        self.type = type
    }
}

public struct Bar: Codable, Equatable, Sendable {
    public var label: String
    public var sub: String?
    public var tone: Tone?
    public var value: UInt8

    public init(label: String, sub: String? = nil, tone: Tone? = nil, value: UInt8) {
        self.label = label
        self.sub = sub
        self.tone = tone
        self.value = value
    }
}

public enum BarSeries: Codable, Equatable, Sendable {
    case seriesColour(SeriesColour)
    case list([SeriesColour])

    public init(from decoder: any Decoder) throws {
        if let v = try? SeriesColour(from: decoder) { self = .seriesColour(v) } else if let v = try? [SeriesColour](from: decoder) { self = .list(v) } else { throw DecodingError.dataCorrupted(.init(codingPath: decoder.codingPath, debugDescription: "no BarSeries")) }
    }

    public func encode(to encoder: any Encoder) throws {
        switch self {
        case .seriesColour(let v): try v.encode(to: encoder)
        case .list(let v): try v.encode(to: encoder)
        }
    }
}

public struct BarToken: Codable, Equatable, Sendable {
    public var avatar: String?
    public var color: SeriesColour?
    public var id: String
    public var name: String

    public init(avatar: String? = nil, color: SeriesColour? = nil, id: String, name: String) {
        self.avatar = avatar
        self.color = color
        self.id = id
        self.name = name
    }
}

public indirect enum Block: Codable, Equatable, Sendable {
    case screen(Screen)
    case modal(Modal)
    case sheet(Modal)
    case section(Section)
    case list(List)
    case row(Row)
    case card(Card)
    case choice(Choice)
    case form(Form)
    case config(Form)
    case secret(Secret)
    case run(Run)
    case button(Button)
    case chips(Choice)
    case stat(Stat)
    case text(Text)
    case images(Images)
    case web(Web)
    case diff(Diff)
    case editor(Editor)
    case scene(Scene)
    case diagram(Diagram)
    case composer(Composer)
    case lines(Lines)
    case prose(Text)
    case hero(Hero)
    case media(Media)
    case nav(Nav)
    case sidebar(Nav)
    case island(Island)
    case table(Table)
    case steps(Steps)
    case chart(Chart)
    case toast(Toast)
    case pages(Pages)
    case timeline(Timeline)
    case `import`(Import)
    case message(Message)
    case tool(Tool)
    case boxplot(Boxplot)
    case heat(Heat)
    case plot(Plot)
    case glance(Glance)
    case gauge(Gauge)
    case terminal(Terminal)
    case face(Face)
    case keyrow(Keyrow)
    case tokens(Tokens)
    case alert(Alert)
    case filter(Filter)
    case skeleton(Skeleton)
    case pagination(Pagination)
    case tree(Tree)
    case command(Command)
    case carousel(Carousel)
    case toolbar(Toolbar)
    case hoverCard(HoverCard)
    case appBlock(JSONValue)

    public static let tags: Set<String> = ["screen", "modal", "sheet", "section", "list", "row", "card", "choice", "form", "config", "secret", "run", "button", "chips", "stat", "text", "images", "web", "diff", "editor", "scene", "diagram", "composer", "lines", "prose", "hero", "media", "nav", "sidebar", "island", "table", "steps", "chart", "toast", "pages", "timeline", "import", "message", "tool", "boxplot", "heat", "plot", "glance", "gauge", "terminal", "face", "keyrow", "tokens", "alert", "filter", "skeleton", "pagination", "tree", "command", "carousel", "toolbar", "hover_card"]

    private enum Tag: String, CodingKey { case tag = "type" }

    public init(from decoder: any Decoder) throws {
        switch try decoder.container(keyedBy: Tag.self).decode(String.self, forKey: .tag) {
        case "screen": self = try (try? Screen(from: decoder)).map(Self.screen) ?? .appBlock(JSONValue(from: decoder))
        case "modal": self = try (try? Modal(from: decoder)).map(Self.modal) ?? .appBlock(JSONValue(from: decoder))
        case "sheet": self = try (try? Modal(from: decoder)).map(Self.sheet) ?? .appBlock(JSONValue(from: decoder))
        case "section": self = try (try? Section(from: decoder)).map(Self.section) ?? .appBlock(JSONValue(from: decoder))
        case "list": self = try (try? List(from: decoder)).map(Self.list) ?? .appBlock(JSONValue(from: decoder))
        case "row": self = try (try? Row(from: decoder)).map(Self.row) ?? .appBlock(JSONValue(from: decoder))
        case "card": self = try (try? Card(from: decoder)).map(Self.card) ?? .appBlock(JSONValue(from: decoder))
        case "choice": self = try (try? Choice(from: decoder)).map(Self.choice) ?? .appBlock(JSONValue(from: decoder))
        case "form": self = try (try? Form(from: decoder)).map(Self.form) ?? .appBlock(JSONValue(from: decoder))
        case "config": self = try (try? Form(from: decoder)).map(Self.config) ?? .appBlock(JSONValue(from: decoder))
        case "secret": self = try (try? Secret(from: decoder)).map(Self.secret) ?? .appBlock(JSONValue(from: decoder))
        case "run": self = try (try? Run(from: decoder)).map(Self.run) ?? .appBlock(JSONValue(from: decoder))
        case "button": self = try (try? Button(from: decoder)).map(Self.button) ?? .appBlock(JSONValue(from: decoder))
        case "chips": self = try (try? Choice(from: decoder)).map(Self.chips) ?? .appBlock(JSONValue(from: decoder))
        case "stat": self = try (try? Stat(from: decoder)).map(Self.stat) ?? .appBlock(JSONValue(from: decoder))
        case "text": self = try (try? Text(from: decoder)).map(Self.text) ?? .appBlock(JSONValue(from: decoder))
        case "images": self = try (try? Images(from: decoder)).map(Self.images) ?? .appBlock(JSONValue(from: decoder))
        case "web": self = try (try? Web(from: decoder)).map(Self.web) ?? .appBlock(JSONValue(from: decoder))
        case "diff": self = try (try? Diff(from: decoder)).map(Self.diff) ?? .appBlock(JSONValue(from: decoder))
        case "editor": self = try (try? Editor(from: decoder)).map(Self.editor) ?? .appBlock(JSONValue(from: decoder))
        case "scene": self = try (try? Scene(from: decoder)).map(Self.scene) ?? .appBlock(JSONValue(from: decoder))
        case "diagram": self = try (try? Diagram(from: decoder)).map(Self.diagram) ?? .appBlock(JSONValue(from: decoder))
        case "composer": self = try (try? Composer(from: decoder)).map(Self.composer) ?? .appBlock(JSONValue(from: decoder))
        case "lines": self = try (try? Lines(from: decoder)).map(Self.lines) ?? .appBlock(JSONValue(from: decoder))
        case "prose": self = try (try? Text(from: decoder)).map(Self.prose) ?? .appBlock(JSONValue(from: decoder))
        case "hero": self = try (try? Hero(from: decoder)).map(Self.hero) ?? .appBlock(JSONValue(from: decoder))
        case "media": self = try (try? Media(from: decoder)).map(Self.media) ?? .appBlock(JSONValue(from: decoder))
        case "nav": self = try (try? Nav(from: decoder)).map(Self.nav) ?? .appBlock(JSONValue(from: decoder))
        case "sidebar": self = try (try? Nav(from: decoder)).map(Self.sidebar) ?? .appBlock(JSONValue(from: decoder))
        case "island": self = try (try? Island(from: decoder)).map(Self.island) ?? .appBlock(JSONValue(from: decoder))
        case "table": self = try (try? Table(from: decoder)).map(Self.table) ?? .appBlock(JSONValue(from: decoder))
        case "steps": self = try (try? Steps(from: decoder)).map(Self.steps) ?? .appBlock(JSONValue(from: decoder))
        case "chart": self = try (try? Chart(from: decoder)).map(Self.chart) ?? .appBlock(JSONValue(from: decoder))
        case "toast": self = try (try? Toast(from: decoder)).map(Self.toast) ?? .appBlock(JSONValue(from: decoder))
        case "pages": self = try (try? Pages(from: decoder)).map(Self.pages) ?? .appBlock(JSONValue(from: decoder))
        case "timeline": self = try (try? Timeline(from: decoder)).map(Self.timeline) ?? .appBlock(JSONValue(from: decoder))
        case "import": self = try (try? Import(from: decoder)).map(Self.`import`) ?? .appBlock(JSONValue(from: decoder))
        case "message": self = try (try? Message(from: decoder)).map(Self.message) ?? .appBlock(JSONValue(from: decoder))
        case "tool": self = try (try? Tool(from: decoder)).map(Self.tool) ?? .appBlock(JSONValue(from: decoder))
        case "boxplot": self = try (try? Boxplot(from: decoder)).map(Self.boxplot) ?? .appBlock(JSONValue(from: decoder))
        case "heat": self = try (try? Heat(from: decoder)).map(Self.heat) ?? .appBlock(JSONValue(from: decoder))
        case "plot": self = try (try? Plot(from: decoder)).map(Self.plot) ?? .appBlock(JSONValue(from: decoder))
        case "glance": self = try (try? Glance(from: decoder)).map(Self.glance) ?? .appBlock(JSONValue(from: decoder))
        case "gauge": self = try (try? Gauge(from: decoder)).map(Self.gauge) ?? .appBlock(JSONValue(from: decoder))
        case "terminal": self = try (try? Terminal(from: decoder)).map(Self.terminal) ?? .appBlock(JSONValue(from: decoder))
        case "face": self = try (try? Face(from: decoder)).map(Self.face) ?? .appBlock(JSONValue(from: decoder))
        case "keyrow": self = try (try? Keyrow(from: decoder)).map(Self.keyrow) ?? .appBlock(JSONValue(from: decoder))
        case "tokens": self = try (try? Tokens(from: decoder)).map(Self.tokens) ?? .appBlock(JSONValue(from: decoder))
        case "alert": self = try (try? Alert(from: decoder)).map(Self.alert) ?? .appBlock(JSONValue(from: decoder))
        case "filter": self = try (try? Filter(from: decoder)).map(Self.filter) ?? .appBlock(JSONValue(from: decoder))
        case "skeleton": self = try (try? Skeleton(from: decoder)).map(Self.skeleton) ?? .appBlock(JSONValue(from: decoder))
        case "pagination": self = try (try? Pagination(from: decoder)).map(Self.pagination) ?? .appBlock(JSONValue(from: decoder))
        case "tree": self = try (try? Tree(from: decoder)).map(Self.tree) ?? .appBlock(JSONValue(from: decoder))
        case "command": self = try (try? Command(from: decoder)).map(Self.command) ?? .appBlock(JSONValue(from: decoder))
        case "carousel": self = try (try? Carousel(from: decoder)).map(Self.carousel) ?? .appBlock(JSONValue(from: decoder))
        case "toolbar": self = try (try? Toolbar(from: decoder)).map(Self.toolbar) ?? .appBlock(JSONValue(from: decoder))
        case "hover_card": self = try (try? HoverCard(from: decoder)).map(Self.hoverCard) ?? .appBlock(JSONValue(from: decoder))
        default: self = .appBlock(try JSONValue(from: decoder))
        }
    }

    public func encode(to encoder: any Encoder) throws {
        switch self {
        case .screen(let v): try v.encode(to: encoder); var c = encoder.container(keyedBy: Tag.self); try c.encode("screen", forKey: .tag)
        case .modal(let v): try v.encode(to: encoder); var c = encoder.container(keyedBy: Tag.self); try c.encode("modal", forKey: .tag)
        case .sheet(let v): try v.encode(to: encoder); var c = encoder.container(keyedBy: Tag.self); try c.encode("sheet", forKey: .tag)
        case .section(let v): try v.encode(to: encoder); var c = encoder.container(keyedBy: Tag.self); try c.encode("section", forKey: .tag)
        case .list(let v): try v.encode(to: encoder); var c = encoder.container(keyedBy: Tag.self); try c.encode("list", forKey: .tag)
        case .row(let v): try v.encode(to: encoder); var c = encoder.container(keyedBy: Tag.self); try c.encode("row", forKey: .tag)
        case .card(let v): try v.encode(to: encoder); var c = encoder.container(keyedBy: Tag.self); try c.encode("card", forKey: .tag)
        case .choice(let v): try v.encode(to: encoder); var c = encoder.container(keyedBy: Tag.self); try c.encode("choice", forKey: .tag)
        case .form(let v): try v.encode(to: encoder); var c = encoder.container(keyedBy: Tag.self); try c.encode("form", forKey: .tag)
        case .config(let v): try v.encode(to: encoder); var c = encoder.container(keyedBy: Tag.self); try c.encode("config", forKey: .tag)
        case .secret(let v): try v.encode(to: encoder); var c = encoder.container(keyedBy: Tag.self); try c.encode("secret", forKey: .tag)
        case .run(let v): try v.encode(to: encoder); var c = encoder.container(keyedBy: Tag.self); try c.encode("run", forKey: .tag)
        case .button(let v): try v.encode(to: encoder); var c = encoder.container(keyedBy: Tag.self); try c.encode("button", forKey: .tag)
        case .chips(let v): try v.encode(to: encoder); var c = encoder.container(keyedBy: Tag.self); try c.encode("chips", forKey: .tag)
        case .stat(let v): try v.encode(to: encoder); var c = encoder.container(keyedBy: Tag.self); try c.encode("stat", forKey: .tag)
        case .text(let v): try v.encode(to: encoder); var c = encoder.container(keyedBy: Tag.self); try c.encode("text", forKey: .tag)
        case .images(let v): try v.encode(to: encoder); var c = encoder.container(keyedBy: Tag.self); try c.encode("images", forKey: .tag)
        case .web(let v): try v.encode(to: encoder); var c = encoder.container(keyedBy: Tag.self); try c.encode("web", forKey: .tag)
        case .diff(let v): try v.encode(to: encoder); var c = encoder.container(keyedBy: Tag.self); try c.encode("diff", forKey: .tag)
        case .editor(let v): try v.encode(to: encoder); var c = encoder.container(keyedBy: Tag.self); try c.encode("editor", forKey: .tag)
        case .scene(let v): try v.encode(to: encoder); var c = encoder.container(keyedBy: Tag.self); try c.encode("scene", forKey: .tag)
        case .diagram(let v): try v.encode(to: encoder); var c = encoder.container(keyedBy: Tag.self); try c.encode("diagram", forKey: .tag)
        case .composer(let v): try v.encode(to: encoder); var c = encoder.container(keyedBy: Tag.self); try c.encode("composer", forKey: .tag)
        case .lines(let v): try v.encode(to: encoder); var c = encoder.container(keyedBy: Tag.self); try c.encode("lines", forKey: .tag)
        case .prose(let v): try v.encode(to: encoder); var c = encoder.container(keyedBy: Tag.self); try c.encode("prose", forKey: .tag)
        case .hero(let v): try v.encode(to: encoder); var c = encoder.container(keyedBy: Tag.self); try c.encode("hero", forKey: .tag)
        case .media(let v): try v.encode(to: encoder); var c = encoder.container(keyedBy: Tag.self); try c.encode("media", forKey: .tag)
        case .nav(let v): try v.encode(to: encoder); var c = encoder.container(keyedBy: Tag.self); try c.encode("nav", forKey: .tag)
        case .sidebar(let v): try v.encode(to: encoder); var c = encoder.container(keyedBy: Tag.self); try c.encode("sidebar", forKey: .tag)
        case .island(let v): try v.encode(to: encoder); var c = encoder.container(keyedBy: Tag.self); try c.encode("island", forKey: .tag)
        case .table(let v): try v.encode(to: encoder); var c = encoder.container(keyedBy: Tag.self); try c.encode("table", forKey: .tag)
        case .steps(let v): try v.encode(to: encoder); var c = encoder.container(keyedBy: Tag.self); try c.encode("steps", forKey: .tag)
        case .chart(let v): try v.encode(to: encoder); var c = encoder.container(keyedBy: Tag.self); try c.encode("chart", forKey: .tag)
        case .toast(let v): try v.encode(to: encoder); var c = encoder.container(keyedBy: Tag.self); try c.encode("toast", forKey: .tag)
        case .pages(let v): try v.encode(to: encoder); var c = encoder.container(keyedBy: Tag.self); try c.encode("pages", forKey: .tag)
        case .timeline(let v): try v.encode(to: encoder); var c = encoder.container(keyedBy: Tag.self); try c.encode("timeline", forKey: .tag)
        case .`import`(let v): try v.encode(to: encoder); var c = encoder.container(keyedBy: Tag.self); try c.encode("import", forKey: .tag)
        case .message(let v): try v.encode(to: encoder); var c = encoder.container(keyedBy: Tag.self); try c.encode("message", forKey: .tag)
        case .tool(let v): try v.encode(to: encoder); var c = encoder.container(keyedBy: Tag.self); try c.encode("tool", forKey: .tag)
        case .boxplot(let v): try v.encode(to: encoder); var c = encoder.container(keyedBy: Tag.self); try c.encode("boxplot", forKey: .tag)
        case .heat(let v): try v.encode(to: encoder); var c = encoder.container(keyedBy: Tag.self); try c.encode("heat", forKey: .tag)
        case .plot(let v): try v.encode(to: encoder); var c = encoder.container(keyedBy: Tag.self); try c.encode("plot", forKey: .tag)
        case .glance(let v): try v.encode(to: encoder); var c = encoder.container(keyedBy: Tag.self); try c.encode("glance", forKey: .tag)
        case .gauge(let v): try v.encode(to: encoder); var c = encoder.container(keyedBy: Tag.self); try c.encode("gauge", forKey: .tag)
        case .terminal(let v): try v.encode(to: encoder); var c = encoder.container(keyedBy: Tag.self); try c.encode("terminal", forKey: .tag)
        case .face(let v): try v.encode(to: encoder); var c = encoder.container(keyedBy: Tag.self); try c.encode("face", forKey: .tag)
        case .keyrow(let v): try v.encode(to: encoder); var c = encoder.container(keyedBy: Tag.self); try c.encode("keyrow", forKey: .tag)
        case .tokens(let v): try v.encode(to: encoder); var c = encoder.container(keyedBy: Tag.self); try c.encode("tokens", forKey: .tag)
        case .alert(let v): try v.encode(to: encoder); var c = encoder.container(keyedBy: Tag.self); try c.encode("alert", forKey: .tag)
        case .filter(let v): try v.encode(to: encoder); var c = encoder.container(keyedBy: Tag.self); try c.encode("filter", forKey: .tag)
        case .skeleton(let v): try v.encode(to: encoder); var c = encoder.container(keyedBy: Tag.self); try c.encode("skeleton", forKey: .tag)
        case .pagination(let v): try v.encode(to: encoder); var c = encoder.container(keyedBy: Tag.self); try c.encode("pagination", forKey: .tag)
        case .tree(let v): try v.encode(to: encoder); var c = encoder.container(keyedBy: Tag.self); try c.encode("tree", forKey: .tag)
        case .command(let v): try v.encode(to: encoder); var c = encoder.container(keyedBy: Tag.self); try c.encode("command", forKey: .tag)
        case .carousel(let v): try v.encode(to: encoder); var c = encoder.container(keyedBy: Tag.self); try c.encode("carousel", forKey: .tag)
        case .toolbar(let v): try v.encode(to: encoder); var c = encoder.container(keyedBy: Tag.self); try c.encode("toolbar", forKey: .tag)
        case .hoverCard(let v): try v.encode(to: encoder); var c = encoder.container(keyedBy: Tag.self); try c.encode("hover_card", forKey: .tag)
        case .appBlock(let v): try v.encode(to: encoder)
        }
    }
}

public struct Bound: Codable, Equatable, Sendable {
    public var get: String

    public init(get: String) {
        self.get = get
    }
}

public struct Boxplot: Codable, Equatable, Sendable {
    public var axis: String
    public var boxes: [PlotBox]
    public var empty: String?
    public var id: String?
    public var selected: String?
    public var show: Expr?
    public var tap: Tap?
    public var title: String
    public var unit: String?

    public init(axis: String, boxes: [PlotBox], empty: String? = nil, id: String? = nil, selected: String? = nil, show: Expr? = nil, tap: Tap? = nil, title: String, unit: String? = nil) {
        self.axis = axis
        self.boxes = boxes
        self.empty = empty
        self.id = id
        self.selected = selected
        self.show = show
        self.tap = tap
        self.title = title
        self.unit = unit
    }
}

public struct BulkAction: Codable, Equatable, Sendable {
    public var action: String
    public var bad: Bool?
    public var label: String

    public init(action: String, bad: Bool? = nil, label: String) {
        self.action = action
        self.bad = bad
        self.label = label
    }
}

public struct Button: Codable, Equatable, Sendable {
    public var action: String?
    public var confirm: Confirm?
    public var enabled: Expr?
    public var form: String?
    public var group: String?
    public var hint: String?
    public var icon: String?
    public var icon_only: Bool?
    public var id: String?
    public var kbd: [String]?
    public var label: String
    public var menu: [Act]?
    public var pressed: Bool?
    public var show: Expr?
    public var style: ButtonStyle?
    public var tap: Tap?
    public var values: [String: JSONValue]?

    public init(action: String? = nil, confirm: Confirm? = nil, enabled: Expr? = nil, form: String? = nil, group: String? = nil, hint: String? = nil, icon: String? = nil, icon_only: Bool? = nil, id: String? = nil, kbd: [String]? = nil, label: String, menu: [Act]? = nil, pressed: Bool? = nil, show: Expr? = nil, style: ButtonStyle? = nil, tap: Tap? = nil, values: [String: JSONValue]? = nil) {
        self.action = action
        self.confirm = confirm
        self.enabled = enabled
        self.form = form
        self.group = group
        self.hint = hint
        self.icon = icon
        self.icon_only = icon_only
        self.id = id
        self.kbd = kbd
        self.label = label
        self.menu = menu
        self.pressed = pressed
        self.show = show
        self.style = style
        self.tap = tap
        self.values = values
    }
}

public struct ButtonStyle: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let primary = Self(rawValue: "primary")
    public static let plain = Self(rawValue: "plain")
    public static let destructive = Self(rawValue: "destructive")
    public static let all: [Self] = [.primary, .plain, .destructive]
}

public struct ButtonsAt: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let footer = Self(rawValue: "footer")
    public static let header = Self(rawValue: "header")
    public static let all: [Self] = [.footer, .header]
}

public struct Bye: Codable, Equatable, Sendable {
    public var why: Why

    public init(why: Why) {
        self.why = why
    }
}

public struct Card: Codable, Equatable, Sendable {
    public var avatars: [String]?
    public var badge: Label?
    public var badges: [Chip]?
    public var blocks: [Block]?
    public var buttons: [Block]?
    public var buttons_at: ButtonsAt?
    public var buttons_joined: Bool?
    public var color: String?
    public var divider: Bool?
    public var dot: Tone?
    public var fold: Fold?
    public var front: Block?
    public var id: String?
    public var kind: CardKind?
    public var menu: [Act]?
    public var meta: Shown?
    public var push: Bool?
    public var show: Expr?
    public var subtitle: Toned?
    public var tap: Tap?
    public var title: String?
    public var tone: Tone?

    public init(avatars: [String]? = nil, badge: Label? = nil, badges: [Chip]? = nil, blocks: [Block]? = nil, buttons: [Block]? = nil, buttons_at: ButtonsAt? = nil, buttons_joined: Bool? = nil, color: String? = nil, divider: Bool? = nil, dot: Tone? = nil, fold: Fold? = nil, front: Block? = nil, id: String? = nil, kind: CardKind? = nil, menu: [Act]? = nil, meta: Shown? = nil, push: Bool? = nil, show: Expr? = nil, subtitle: Toned? = nil, tap: Tap? = nil, title: String? = nil, tone: Tone? = nil) {
        self.avatars = avatars
        self.badge = badge
        self.badges = badges
        self.blocks = blocks
        self.buttons = buttons
        self.buttons_at = buttons_at
        self.buttons_joined = buttons_joined
        self.color = color
        self.divider = divider
        self.dot = dot
        self.fold = fold
        self.front = front
        self.id = id
        self.kind = kind
        self.menu = menu
        self.meta = meta
        self.push = push
        self.show = show
        self.subtitle = subtitle
        self.tap = tap
        self.title = title
        self.tone = tone
    }
}

public struct CardKind: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let ask = Self(rawValue: "ask")
    public static let run = Self(rawValue: "run")
    public static let secret = Self(rawValue: "secret")
    public static let config = Self(rawValue: "config")
    public static let proposal = Self(rawValue: "proposal")
    public static let all: [Self] = [.ask, .run, .secret, .config, .proposal]
}

public struct Carousel: Codable, Equatable, Sendable {
    public var blocks: [Block]
    public var empty: String?
    public var id: String?
    public var indicators: CarouselIndicator?
    public var item_width: CarouselWidth?
    public var label: String?
    public var peek: Bool?
    public var show: Expr?

    public init(blocks: [Block], empty: String? = nil, id: String? = nil, indicators: CarouselIndicator? = nil, item_width: CarouselWidth? = nil, label: String? = nil, peek: Bool? = nil, show: Expr? = nil) {
        self.blocks = blocks
        self.empty = empty
        self.id = id
        self.indicators = indicators
        self.item_width = item_width
        self.label = label
        self.peek = peek
        self.show = show
    }
}

public struct CarouselIndicator: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let none = Self(rawValue: "none")
    public static let dots = Self(rawValue: "dots")
    public static let counter = Self(rawValue: "counter")
    public static let all: [Self] = [.none, .dots, .counter]
}

public struct CarouselWidth: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let compact = Self(rawValue: "compact")
    public static let medium = Self(rawValue: "medium")
    public static let wide = Self(rawValue: "wide")
    public static let full = Self(rawValue: "full")
    public static let all: [Self] = [.compact, .medium, .wide, .full]
}

public struct CascaderField: Codable, Equatable, Sendable {
    public var badge: Label?
    public var change_on_select: Bool?
    public var changed: Bool?
    public var checks: [Check]?
    public var clear: Bool?
    public var `default`: FieldDefault?
    public var divider: Bool?
    public var doc: String?
    public var enabled: Expr?
    public var error: String?
    public var label: String?
    public var name: String
    public var open: Bool?
    public var options: [CascaderOption]
    public var path_separator: String?
    public var placeholder: String?
    public var search: Bool?
    public var show: Expr?
    public var value: [String]?
    public var was: String?

    public init(badge: Label? = nil, change_on_select: Bool? = nil, changed: Bool? = nil, checks: [Check]? = nil, clear: Bool? = nil, `default`: FieldDefault? = nil, divider: Bool? = nil, doc: String? = nil, enabled: Expr? = nil, error: String? = nil, label: String? = nil, name: String, open: Bool? = nil, options: [CascaderOption], path_separator: String? = nil, placeholder: String? = nil, search: Bool? = nil, show: Expr? = nil, value: [String]? = nil, was: String? = nil) {
        self.badge = badge
        self.change_on_select = change_on_select
        self.changed = changed
        self.checks = checks
        self.clear = clear
        self.`default` = `default`
        self.divider = divider
        self.doc = doc
        self.enabled = enabled
        self.error = error
        self.label = label
        self.name = name
        self.open = open
        self.options = options
        self.path_separator = path_separator
        self.placeholder = placeholder
        self.search = search
        self.show = show
        self.value = value
        self.was = was
    }
}

public struct CascaderOption: Codable, Equatable, Sendable {
    public var children: [CascaderOption]?
    public var disabled: Bool?
    public var icon: String?
    public var label: String
    public var value: String

    public init(children: [CascaderOption]? = nil, disabled: Bool? = nil, icon: String? = nil, label: String, value: String) {
        self.children = children
        self.disabled = disabled
        self.icon = icon
        self.label = label
        self.value = value
    }
}

public enum Cell: Codable, Equatable, Sendable {
    case string(String)
    case number(Double)
    case list([Double])
    case label(Label)
    case bool(Bool)
    case act(Act)
    case dressedCell(DressedCell)

    public init(from decoder: any Decoder) throws {
        if let v = try? String(from: decoder) { self = .string(v) } else if let v = try? Double(from: decoder) { self = .number(v) } else if let v = try? [Double](from: decoder) { self = .list(v) } else if let v = try? Label(from: decoder) { self = .label(v) } else if let v = try? Bool(from: decoder) { self = .bool(v) } else if let v = try? Act(from: decoder) { self = .act(v) } else if let v = try? DressedCell(from: decoder) { self = .dressedCell(v) } else { throw DecodingError.dataCorrupted(.init(codingPath: decoder.codingPath, debugDescription: "no Cell")) }
    }

    public func encode(to encoder: any Encoder) throws {
        switch self {
        case .string(let v): try v.encode(to: encoder)
        case .number(let v): try v.encode(to: encoder)
        case .list(let v): try v.encode(to: encoder)
        case .label(let v): try v.encode(to: encoder)
        case .bool(let v): try v.encode(to: encoder)
        case .act(let v): try v.encode(to: encoder)
        case .dressedCell(let v): try v.encode(to: encoder)
        }
    }
}

public struct CellAlign: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let auto = Self(rawValue: "auto")
    public static let start = Self(rawValue: "start")
    public static let center = Self(rawValue: "center")
    public static let end = Self(rawValue: "end")
    public static let all: [Self] = [.auto, .start, .center, .end]
}

public struct CellBadge: Codable, Equatable, Sendable {
    public var hint: String?
    public var text: String
    public var tone: Tone?

    public init(hint: String? = nil, text: String, tone: Tone? = nil) {
        self.hint = hint
        self.text = text
        self.tone = tone
    }
}

public enum CellValue: Codable, Equatable, Sendable {
    case string(String)
    case number(Double)
    case list([Double])
    case label(Label)
    case bool(Bool)
    case act(Act)

    public init(from decoder: any Decoder) throws {
        if let v = try? String(from: decoder) { self = .string(v) } else if let v = try? Double(from: decoder) { self = .number(v) } else if let v = try? [Double](from: decoder) { self = .list(v) } else if let v = try? Label(from: decoder) { self = .label(v) } else if let v = try? Bool(from: decoder) { self = .bool(v) } else if let v = try? Act(from: decoder) { self = .act(v) } else { throw DecodingError.dataCorrupted(.init(codingPath: decoder.codingPath, debugDescription: "no CellValue")) }
    }

    public func encode(to encoder: any Encoder) throws {
        switch self {
        case .string(let v): try v.encode(to: encoder)
        case .number(let v): try v.encode(to: encoder)
        case .list(let v): try v.encode(to: encoder)
        case .label(let v): try v.encode(to: encoder)
        case .bool(let v): try v.encode(to: encoder)
        case .act(let v): try v.encode(to: encoder)
        }
    }
}

public indirect enum Chart: Codable, Equatable, Sendable {
    case plot(Plot)
    case box(Boxplot)
    case heat(Heat)
    case named(Named)

    private enum Tag: String, CodingKey { case tag = "chart" }

    public init(from decoder: any Decoder) throws {
        switch try decoder.container(keyedBy: Tag.self).decode(String.self, forKey: .tag) {
        case "plot": self = .plot(try Plot(from: decoder))
        case "box": self = .box(try Boxplot(from: decoder))
        case "heat": self = .heat(try Heat(from: decoder))
        default: self = .named(try Named(from: decoder))
        }
    }

    public func encode(to encoder: any Encoder) throws {
        switch self {
        case .plot(let v): try v.encode(to: encoder); var c = encoder.container(keyedBy: Tag.self); try c.encode("plot", forKey: .tag)
        case .box(let v): try v.encode(to: encoder); var c = encoder.container(keyedBy: Tag.self); try c.encode("box", forKey: .tag)
        case .heat(let v): try v.encode(to: encoder); var c = encoder.container(keyedBy: Tag.self); try c.encode("heat", forKey: .tag)
        case .named(let v): try v.encode(to: encoder)
        }
    }
}

public struct ChartFormat: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let count = Self(rawValue: "count")
    public static let money = Self(rawValue: "money")
    public static let percent = Self(rawValue: "percent")
    public static let all: [Self] = [.count, .money, .percent]
}

public struct ChartKind: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let bar = Self(rawValue: "bar")
    public static let stacked = Self(rawValue: "stacked")
    public static let line = Self(rawValue: "line")
    public static let combo = Self(rawValue: "combo")
    public static let donut = Self(rawValue: "donut")
    public static let all: [Self] = [.bar, .stacked, .line, .combo, .donut]
}

public struct Check: Codable, Equatable, Sendable {
    public var ok: Expr
    public var say: String

    public init(ok: Expr, say: String) {
        self.ok = ok
        self.say = say
    }
}

public enum Child: Codable, Equatable, Sendable {
    case block(Block)
    case lane(Lane)
    case round(Round)
    case tableRow(TableRow)

    public init(from decoder: any Decoder) throws {
        if let v = try? Block(from: decoder) { self = .block(v) } else if let v = try? Lane(from: decoder) { self = .lane(v) } else if let v = try? Round(from: decoder) { self = .round(v) } else if let v = try? TableRow(from: decoder) { self = .tableRow(v) } else { throw DecodingError.dataCorrupted(.init(codingPath: decoder.codingPath, debugDescription: "no Child")) }
    }

    public func encode(to encoder: any Encoder) throws {
        switch self {
        case .block(let v): try v.encode(to: encoder)
        case .lane(let v): try v.encode(to: encoder)
        case .round(let v): try v.encode(to: encoder)
        case .tableRow(let v): try v.encode(to: encoder)
        }
    }
}

public struct Chip: Codable, Equatable, Sendable {
    public var color: String?
    public var glyph: String?
    public var mono: Bool?
    public var popover: Popover?
    public var tap: Tap?
    public var text: Shown
    public var tone: Tone?

    public init(color: String? = nil, glyph: String? = nil, mono: Bool? = nil, popover: Popover? = nil, tap: Tap? = nil, text: Shown, tone: Tone? = nil) {
        self.color = color
        self.glyph = glyph
        self.mono = mono
        self.popover = popover
        self.tap = tap
        self.text = text
        self.tone = tone
    }
}

public struct Choice: Codable, Equatable, Sendable {
    public var across: Bool?
    public var action: String?
    public var `default`: ChoiceDefault?
    public var id: String?
    public var layout: ChoiceLayout?
    public var mode: ChoiceMode?
    public var multi: Bool?
    public var name: String?
    public var options: [ChoiceOption]
    public var other: Other?
    public var question: String?
    public var recommended: String?
    public var selected: Picked?
    public var settled: Settled?
    public var show: Expr?
    public var style: ChoiceStyle?
    public var values: [String: JSONValue]?

    public init(across: Bool? = nil, action: String? = nil, `default`: ChoiceDefault? = nil, id: String? = nil, layout: ChoiceLayout? = nil, mode: ChoiceMode? = nil, multi: Bool? = nil, name: String? = nil, options: [ChoiceOption], other: Other? = nil, question: String? = nil, recommended: String? = nil, selected: Picked? = nil, settled: Settled? = nil, show: Expr? = nil, style: ChoiceStyle? = nil, values: [String: JSONValue]? = nil) {
        self.across = across
        self.action = action
        self.`default` = `default`
        self.id = id
        self.layout = layout
        self.mode = mode
        self.multi = multi
        self.name = name
        self.options = options
        self.other = other
        self.question = question
        self.recommended = recommended
        self.selected = selected
        self.settled = settled
        self.show = show
        self.style = style
        self.values = values
    }
}

public struct ChoiceDefault: Codable, Equatable, Sendable {
    public var label: String?
    public var until: String
    public var value: String

    public init(label: String? = nil, until: String, value: String) {
        self.label = label
        self.until = until
        self.value = value
    }
}

public struct ChoiceLayout: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let cards = Self(rawValue: "cards")
    public static let chips = Self(rawValue: "chips")
    public static let all: [Self] = [.cards, .chips]
}

public struct ChoiceMode: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let send = Self(rawValue: "send")
    public static let fill = Self(rawValue: "fill")
    public static let all: [Self] = [.send, .fill]
}

public struct ChoiceOption: Codable, Equatable, Sendable {
    public var acts: [Act]?
    public var badge: Label?
    public var confirm: Confirm?
    public var icon: String?
    public var image: String?
    public var label: String
    public var muted: Muted?
    public var src: String?
    public var subtitle: String?
    public var tap: Tap?
    public var tone: Tone?
    public var value: String
    public var values: [String: JSONValue]?

    public init(acts: [Act]? = nil, badge: Label? = nil, confirm: Confirm? = nil, icon: String? = nil, image: String? = nil, label: String, muted: Muted? = nil, src: String? = nil, subtitle: String? = nil, tap: Tap? = nil, tone: Tone? = nil, value: String, values: [String: JSONValue]? = nil) {
        self.acts = acts
        self.badge = badge
        self.confirm = confirm
        self.icon = icon
        self.image = image
        self.label = label
        self.muted = muted
        self.src = src
        self.subtitle = subtitle
        self.tap = tap
        self.tone = tone
        self.value = value
        self.values = values
    }
}

public struct ChoiceStyle: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let followUp = Self(rawValue: "follow_up")
    public static let all: [Self] = [.followUp]
}

public struct ColourField: Codable, Equatable, Sendable {
    public var badge: Label?
    public var changed: Bool?
    public var checks: [Check]?
    public var `default`: FieldDefault?
    public var divider: Bool?
    public var doc: String?
    public var enabled: Expr?
    public var error: String?
    public var label: String?
    public var name: String
    public var open: Bool?
    public var palette: [SeriesHue]?
    public var show: Expr?
    public var value: SeriesHue?
    public var was: String?

    public init(badge: Label? = nil, changed: Bool? = nil, checks: [Check]? = nil, `default`: FieldDefault? = nil, divider: Bool? = nil, doc: String? = nil, enabled: Expr? = nil, error: String? = nil, label: String? = nil, name: String, open: Bool? = nil, palette: [SeriesHue]? = nil, show: Expr? = nil, value: SeriesHue? = nil, was: String? = nil) {
        self.badge = badge
        self.changed = changed
        self.checks = checks
        self.`default` = `default`
        self.divider = divider
        self.doc = doc
        self.enabled = enabled
        self.error = error
        self.label = label
        self.name = name
        self.open = open
        self.palette = palette
        self.show = show
        self.value = value
        self.was = was
    }
}

public struct Column: Codable, Equatable, Sendable {
    public var align: Align?
    public var currency: String?
    public var digits: UInt8?
    public var edit: Bool?
    public var era: Era?
    public var facet: Bool?
    public var fill: ColumnFill?
    public var hide: Bool?
    public var highlight: Bool?
    public var id: String
    public var kind: ColumnKind
    public var label: String
    public var max: Double?
    public var options: [PickOption]?
    public var phone: PhonePart?
    public var pin: Align?
    public var sort: Bool?
    public var tone: Tone?
    public var total: Total?
    public var unit: String?
    public var width: Int?

    public init(align: Align? = nil, currency: String? = nil, digits: UInt8? = nil, edit: Bool? = nil, era: Era? = nil, facet: Bool? = nil, fill: ColumnFill? = nil, hide: Bool? = nil, highlight: Bool? = nil, id: String, kind: ColumnKind, label: String, max: Double? = nil, options: [PickOption]? = nil, phone: PhonePart? = nil, pin: Align? = nil, sort: Bool? = nil, tone: Tone? = nil, total: Total? = nil, unit: String? = nil, width: Int? = nil) {
        self.align = align
        self.currency = currency
        self.digits = digits
        self.edit = edit
        self.era = era
        self.facet = facet
        self.fill = fill
        self.hide = hide
        self.highlight = highlight
        self.id = id
        self.kind = kind
        self.label = label
        self.max = max
        self.options = options
        self.phone = phone
        self.pin = pin
        self.sort = sort
        self.tone = tone
        self.total = total
        self.unit = unit
        self.width = width
    }
}

public struct ColumnBand: Codable, Equatable, Sendable {
    public var columns: [String]
    public var label: String

    public init(columns: [String], label: String) {
        self.columns = columns
        self.label = label
    }
}

public enum ColumnFill: Codable, Equatable, Sendable {
    case bool(Bool)
    case fillScope(FillScope)

    public init(from decoder: any Decoder) throws {
        if let v = try? Bool(from: decoder) { self = .bool(v) } else if let v = try? FillScope(from: decoder) { self = .fillScope(v) } else { throw DecodingError.dataCorrupted(.init(codingPath: decoder.codingPath, debugDescription: "no ColumnFill")) }
    }

    public func encode(to encoder: any Encoder) throws {
        switch self {
        case .bool(let v): try v.encode(to: encoder)
        case .fillScope(let v): try v.encode(to: encoder)
        }
    }
}

public struct ColumnKind: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let text = Self(rawValue: "text")
    public static let number = Self(rawValue: "number")
    public static let money = Self(rawValue: "money")
    public static let date = Self(rawValue: "date")
    public static let tone = Self(rawValue: "tone")
    public static let bar = Self(rawValue: "bar")
    public static let spark = Self(rawValue: "spark")
    public static let check = Self(rawValue: "check")
    public static let pick = Self(rawValue: "pick")
    public static let act = Self(rawValue: "act")
    public static let all: [Self] = [.text, .number, .money, .date, .tone, .bar, .spark, .check, .pick, .act]
}

public struct Command: Codable, Equatable, Sendable {
    public var empty: EmptyState?
    public var footer: [CommandHint]?
    public var groups: [CommandGroup]
    public var id: String?
    public var placeholder: String?
    public var query: String?
    public var show: Expr?

    public init(empty: EmptyState? = nil, footer: [CommandHint]? = nil, groups: [CommandGroup], id: String? = nil, placeholder: String? = nil, query: String? = nil, show: Expr? = nil) {
        self.empty = empty
        self.footer = footer
        self.groups = groups
        self.id = id
        self.placeholder = placeholder
        self.query = query
        self.show = show
    }
}

public struct CommandGroup: Codable, Equatable, Sendable {
    public var heading: String?
    public var items: [CommandItem]

    public init(heading: String? = nil, items: [CommandItem]) {
        self.heading = heading
        self.items = items
    }
}

public struct CommandHint: Codable, Equatable, Sendable {
    public var kbd: [String]
    public var label: String

    public init(kbd: [String], label: String) {
        self.kbd = kbd
        self.label = label
    }
}

public struct CommandItem: Codable, Equatable, Sendable {
    public var badge: Label?
    public var disabled: Bool?
    public var icon: String?
    public var id: String
    public var keywords: [String]?
    public var label: String
    public var shortcut: [String]?
    public var subtitle: String?
    public var tap: Tap?

    public init(badge: Label? = nil, disabled: Bool? = nil, icon: String? = nil, id: String, keywords: [String]? = nil, label: String, shortcut: [String]? = nil, subtitle: String? = nil, tap: Tap? = nil) {
        self.badge = badge
        self.disabled = disabled
        self.icon = icon
        self.id = id
        self.keywords = keywords
        self.label = label
        self.shortcut = shortcut
        self.subtitle = subtitle
        self.tap = tap
    }
}

public struct Composer: Codable, Equatable, Sendable {
    public var action: String
    public var acts: [String: String]?
    public var add: Act?
    public var caret: SeriesColour?
    public var chips: [ComposerChip]?
    public var dictating: Dictating?
    public var id: String?
    public var label: String?
    public var look: ComposerLook?
    public var placeholder: String?
    public var queued: [Queued]?
    public var show: Expr?
    public var values: [String: JSONValue]?
    public var working: Working?

    public init(action: String, acts: [String: String]? = nil, add: Act? = nil, caret: SeriesColour? = nil, chips: [ComposerChip]? = nil, dictating: Dictating? = nil, id: String? = nil, label: String? = nil, look: ComposerLook? = nil, placeholder: String? = nil, queued: [Queued]? = nil, show: Expr? = nil, values: [String: JSONValue]? = nil, working: Working? = nil) {
        self.action = action
        self.acts = acts
        self.add = add
        self.caret = caret
        self.chips = chips
        self.dictating = dictating
        self.id = id
        self.label = label
        self.look = look
        self.placeholder = placeholder
        self.queued = queued
        self.show = show
        self.values = values
        self.working = working
    }
}

public struct ComposerChip: Codable, Equatable, Sendable {
    public var all: [String]
    public var cur: String?
    public var icon: String?
    public var name: String

    public init(all: [String], cur: String? = nil, icon: String? = nil, name: String) {
        self.all = all
        self.cur = cur
        self.icon = icon
        self.name = name
    }
}

public struct ComposerLook: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let box = Self(rawValue: "box")
    public static let pill = Self(rawValue: "pill")
    public static let all: [Self] = [.box, .pill]
}

public struct Confirm: Codable, Equatable, Sendable {
    public var destructive: Bool?
    public var message: String?
    public var ok: String?
    public var title: String

    public init(destructive: Bool? = nil, message: String? = nil, ok: String? = nil, title: String) {
        self.destructive = destructive
        self.message = message
        self.ok = ok
        self.title = title
    }
}

public struct CursorShape: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let block = Self(rawValue: "block")
    public static let bar = Self(rawValue: "bar")
    public static let underline = Self(rawValue: "underline")
    public static let all: [Self] = [.block, .bar, .underline]
}

public struct CustomPreset: Codable, Equatable, Sendable {
    public var label: String
    public var value: String

    public init(label: String, value: String) {
        self.label = label
        self.value = value
    }
}

public struct DateField: Codable, Equatable, Sendable {
    public var badge: Label?
    public var changed: Bool?
    public var checks: [Check]?
    public var `default`: FieldDefault?
    public var divider: Bool?
    public var doc: String?
    public var enabled: Expr?
    public var error: String?
    public var label: String?
    public var max: String?
    public var min: String?
    public var name: String
    public var open: Bool?
    public var presets: [DatePreset]?
    public var range: Bool?
    public var show: Expr?
    public var today: Bool?
    public var value: String?
    public var was: String?

    public init(badge: Label? = nil, changed: Bool? = nil, checks: [Check]? = nil, `default`: FieldDefault? = nil, divider: Bool? = nil, doc: String? = nil, enabled: Expr? = nil, error: String? = nil, label: String? = nil, max: String? = nil, min: String? = nil, name: String, open: Bool? = nil, presets: [DatePreset]? = nil, range: Bool? = nil, show: Expr? = nil, today: Bool? = nil, value: String? = nil, was: String? = nil) {
        self.badge = badge
        self.changed = changed
        self.checks = checks
        self.`default` = `default`
        self.divider = divider
        self.doc = doc
        self.enabled = enabled
        self.error = error
        self.label = label
        self.max = max
        self.min = min
        self.name = name
        self.open = open
        self.presets = presets
        self.range = range
        self.show = show
        self.today = today
        self.value = value
        self.was = was
    }
}

public enum DatePreset: Codable, Equatable, Sendable {
    case datePresetToken(DatePresetToken)
    case customPreset(CustomPreset)

    public init(from decoder: any Decoder) throws {
        if let v = try? DatePresetToken(from: decoder) { self = .datePresetToken(v) } else if let v = try? CustomPreset(from: decoder) { self = .customPreset(v) } else { throw DecodingError.dataCorrupted(.init(codingPath: decoder.codingPath, debugDescription: "no DatePreset")) }
    }

    public func encode(to encoder: any Encoder) throws {
        switch self {
        case .datePresetToken(let v): try v.encode(to: encoder)
        case .customPreset(let v): try v.encode(to: encoder)
        }
    }
}

public struct DatePresetToken: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let today = Self(rawValue: "today")
    public static let yesterday = Self(rawValue: "yesterday")
    public static let last7Days = Self(rawValue: "last-7-days")
    public static let last30Days = Self(rawValue: "last-30-days")
    public static let thisMonth = Self(rawValue: "this-month")
    public static let lastMonth = Self(rawValue: "last-month")
    public static let thisQuarter = Self(rawValue: "this-quarter")
    public static let all: [Self] = [.today, .yesterday, .last7Days, .last30Days, .thisMonth, .lastMonth, .thisQuarter]
}

public struct DaySpan: Codable, Equatable, Sendable {
    public var end: String
    public var id: String?
    public var row: String?
    public var start: String

    public init(end: String, id: String? = nil, row: String? = nil, start: String) {
        self.end = end
        self.id = id
        self.row = row
        self.start = start
    }
}

public struct Density: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let `default` = Self(rawValue: "default")
    public static let compact = Self(rawValue: "compact")
    public static let all: [Self] = [.`default`, .compact]
}

public struct Diagram: Codable, Equatable, Sendable {
    public var counts: [String: Double]?
    public var edges: [DiagramEdge]?
    public var id: String?
    public var layout: DiagramLayout?
    public var nodes: Nodes?
    public var selected: String?
    public var show: Expr?
    public var source: String
    public var title: String?

    public init(counts: [String: Double]? = nil, edges: [DiagramEdge]? = nil, id: String? = nil, layout: DiagramLayout? = nil, nodes: Nodes? = nil, selected: String? = nil, show: Expr? = nil, source: String, title: String? = nil) {
        self.counts = counts
        self.edges = edges
        self.id = id
        self.layout = layout
        self.nodes = nodes
        self.selected = selected
        self.show = show
        self.source = source
        self.title = title
    }
}

public struct DiagramEdge: Codable, Equatable, Sendable {
    public var from: String
    public var to: String

    public init(from: String, to: String) {
        self.from = from
        self.to = to
    }
}

public struct DiagramLayout: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let states = Self(rawValue: "states")
    public static let layers = Self(rawValue: "layers")
    public static let all: [Self] = [.states, .layers]
}

public struct Dictating: Codable, Equatable, Sendable {
    public var heard: String?
    public var level: Double?
    public var send: String
    public var stop: String

    public init(heard: String? = nil, level: Double? = nil, send: String, stop: String) {
        self.heard = heard
        self.level = level
        self.send = send
        self.stop = stop
    }
}

public struct Diff: Codable, Equatable, Sendable {
    public var added: UInt32?
    public var file: String
    public var folded: Bool?
    public var from: String?
    public var hunks: [Hunk]
    public var id: String?
    public var removed: UInt32?
    public var show: Expr?
    public var status: DiffStatus?
    public var summary: String?
    public var trimmed: DiffTrim?

    public init(added: UInt32? = nil, file: String, folded: Bool? = nil, from: String? = nil, hunks: [Hunk], id: String? = nil, removed: UInt32? = nil, show: Expr? = nil, status: DiffStatus? = nil, summary: String? = nil, trimmed: DiffTrim? = nil) {
        self.added = added
        self.file = file
        self.folded = folded
        self.from = from
        self.hunks = hunks
        self.id = id
        self.removed = removed
        self.show = show
        self.status = status
        self.summary = summary
        self.trimmed = trimmed
    }
}

public struct DiffStatus: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let modified = Self(rawValue: "modified")
    public static let added = Self(rawValue: "added")
    public static let deleted = Self(rawValue: "deleted")
    public static let renamed = Self(rawValue: "renamed")
    public static let binary = Self(rawValue: "binary")
    public static let all: [Self] = [.modified, .added, .deleted, .renamed, .binary]
}

public struct DiffTrim: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let lockfile = Self(rawValue: "lockfile")
    public static let generated = Self(rawValue: "generated")
    public static let tooBig = Self(rawValue: "too-big")
    public static let all: [Self] = [.lockfile, .generated, .tooBig]
}

public struct DressedCell: Codable, Equatable, Sendable {
    public var badge: CellBadge?
    public var sub: String?
    public var value: CellValue

    public init(badge: CellBadge? = nil, sub: String? = nil, value: CellValue) {
        self.badge = badge
        self.sub = sub
        self.value = value
    }
}

public struct Editor: Codable, Equatable, Sendable {
    public var action: String
    public var errors: [LineError]?
    public var first: UInt32?
    public var id: String?
    public var name: String
    public var show: Expr?
    public var text: String

    public init(action: String, errors: [LineError]? = nil, first: UInt32? = nil, id: String? = nil, name: String, show: Expr? = nil, text: String) {
        self.action = action
        self.errors = errors
        self.first = first
        self.id = id
        self.name = name
        self.show = show
        self.text = text
    }
}

public enum EmptyState: Codable, Equatable, Sendable {
    case string(String)
    case richEmpty(RichEmpty)

    public init(from decoder: any Decoder) throws {
        if let v = try? String(from: decoder) { self = .string(v) } else if let v = try? RichEmpty(from: decoder) { self = .richEmpty(v) } else { throw DecodingError.dataCorrupted(.init(codingPath: decoder.codingPath, debugDescription: "no EmptyState")) }
    }

    public func encode(to encoder: any Encoder) throws {
        switch self {
        case .string(let v): try v.encode(to: encoder)
        case .richEmpty(let v): try v.encode(to: encoder)
        }
    }
}

public struct Era: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let ce = Self(rawValue: "ce")
    public static let be = Self(rawValue: "be")
    public static let all: [Self] = [.ce, .be]
}

public struct ExportFormat: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let csv = Self(rawValue: "csv")
    public static let xlsx = Self(rawValue: "xlsx")
    public static let all: [Self] = [.csv, .xlsx]
}

public indirect enum Expr: Codable, Equatable, Sendable {
    case get(String)
    case not(Expr)
    case all([Expr])
    case `any`([Expr])
    case eq([Expr])
    case lt([Expr])
    case len(Expr)
    case has([Expr])
    case `is`(Match)
    case add([Expr])
    case sub([Expr])
    case mul([Expr])
    case div([Expr])
    case cat([Expr])
    case pick([Expr])
    case lit(Lit)
    case unknown(JSONValue)

    private struct Key: CodingKey {
        let stringValue: String
        var intValue: Int? { nil }
        init(_ s: String) { stringValue = s }
        init?(stringValue: String) { self.init(stringValue) }
        init?(intValue: Int) { nil }
    }

    public init(from decoder: any Decoder) throws {
        if let c = try? decoder.container(keyedBy: Key.self), c.allKeys.count == 1, let k = c.allKeys.first {
            switch k.stringValue {
            case "get": if let v = try? c.decode(String.self, forKey: k) { self = .get(v); return }
            case "not": if let v = try? c.decode(Expr.self, forKey: k) { self = .not(v); return }
            case "all": if let v = try? c.decode([Expr].self, forKey: k) { self = .all(v); return }
            case "any": if let v = try? c.decode([Expr].self, forKey: k) { self = .`any`(v); return }
            case "eq": if let v = try? c.decode([Expr].self, forKey: k) { self = .eq(v); return }
            case "lt": if let v = try? c.decode([Expr].self, forKey: k) { self = .lt(v); return }
            case "len": if let v = try? c.decode(Expr.self, forKey: k) { self = .len(v); return }
            case "has": if let v = try? c.decode([Expr].self, forKey: k) { self = .has(v); return }
            case "is": if let v = try? c.decode(Match.self, forKey: k) { self = .`is`(v); return }
            case "add": if let v = try? c.decode([Expr].self, forKey: k) { self = .add(v); return }
            case "sub": if let v = try? c.decode([Expr].self, forKey: k) { self = .sub(v); return }
            case "mul": if let v = try? c.decode([Expr].self, forKey: k) { self = .mul(v); return }
            case "div": if let v = try? c.decode([Expr].self, forKey: k) { self = .div(v); return }
            case "cat": if let v = try? c.decode([Expr].self, forKey: k) { self = .cat(v); return }
            case "pick": if let v = try? c.decode([Expr].self, forKey: k) { self = .pick(v); return }
            default: break
            }
            self = .unknown(try JSONValue(from: decoder)); return
        }
        self = .lit(try Lit(from: decoder))
    }

    public func encode(to encoder: any Encoder) throws {
        switch self {
        case .get(let v): var c = encoder.container(keyedBy: Key.self); try c.encode(v, forKey: Key("get"))
        case .not(let v): var c = encoder.container(keyedBy: Key.self); try c.encode(v, forKey: Key("not"))
        case .all(let v): var c = encoder.container(keyedBy: Key.self); try c.encode(v, forKey: Key("all"))
        case .`any`(let v): var c = encoder.container(keyedBy: Key.self); try c.encode(v, forKey: Key("any"))
        case .eq(let v): var c = encoder.container(keyedBy: Key.self); try c.encode(v, forKey: Key("eq"))
        case .lt(let v): var c = encoder.container(keyedBy: Key.self); try c.encode(v, forKey: Key("lt"))
        case .len(let v): var c = encoder.container(keyedBy: Key.self); try c.encode(v, forKey: Key("len"))
        case .has(let v): var c = encoder.container(keyedBy: Key.self); try c.encode(v, forKey: Key("has"))
        case .`is`(let v): var c = encoder.container(keyedBy: Key.self); try c.encode(v, forKey: Key("is"))
        case .add(let v): var c = encoder.container(keyedBy: Key.self); try c.encode(v, forKey: Key("add"))
        case .sub(let v): var c = encoder.container(keyedBy: Key.self); try c.encode(v, forKey: Key("sub"))
        case .mul(let v): var c = encoder.container(keyedBy: Key.self); try c.encode(v, forKey: Key("mul"))
        case .div(let v): var c = encoder.container(keyedBy: Key.self); try c.encode(v, forKey: Key("div"))
        case .cat(let v): var c = encoder.container(keyedBy: Key.self); try c.encode(v, forKey: Key("cat"))
        case .pick(let v): var c = encoder.container(keyedBy: Key.self); try c.encode(v, forKey: Key("pick"))
        case .lit(let v): try v.encode(to: encoder)
        case .unknown(let v): try v.encode(to: encoder)
        }
    }
}

public struct Face: Codable, Equatable, Sendable {
    public var face: FaceName?
    public var id: String?
    public var name: String
    public var show: Expr?
    public var state: LaneState?

    public init(face: FaceName? = nil, id: String? = nil, name: String, show: Expr? = nil, state: LaneState? = nil) {
        self.face = face
        self.id = id
        self.name = name
        self.show = show
        self.state = state
    }
}

public struct FaceName: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let kook = Self(rawValue: "kook")
    public static let owo = Self(rawValue: "owo")
    public static let zap = Self(rawValue: "zap")
    public static let tin = Self(rawValue: "tin")
    public static let bit = Self(rawValue: "bit")
    public static let dj = Self(rawValue: "dj")
    public static let moss = Self(rawValue: "moss")
    public static let cat = Self(rawValue: "cat")
    public static let all: [Self] = [.kook, .owo, .zap, .tin, .bit, .dj, .moss, .cat]
}

public struct Facing: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let left = Self(rawValue: "left")
    public static let right = Self(rawValue: "right")
    public static let all: [Self] = [.left, .right]
}

public struct Fallback: Codable, Equatable, Sendable {
    public var subtitle: String?
    public var tap: Tap?
    public var title: String

    public init(subtitle: String? = nil, tap: Tap? = nil, title: String) {
        self.subtitle = subtitle
        self.tap = tap
        self.title = title
    }
}

public indirect enum Field: Codable, Equatable, Sendable {
    case text(TextField)
    case toggle(ToggleField)
    case picker(PickerField)
    case secret(SecretField)
    case search(SearchField)
    case upload(UploadField)
    case scan(ScanField)
    case slider(SliderField)
    case tick(TickField)
    case date(DateField)
    case time(TimeField)
    case colour(ColourField)
    case signature(SignatureField)
    case number(NumberField)
    case cascader(CascaderField)
    case otherField(JSONValue)

    public static let tags: Set<String> = ["text", "toggle", "picker", "secret", "search", "upload", "scan", "slider", "tick", "date", "time", "colour", "signature", "number", "cascader"]

    private enum Tag: String, CodingKey { case tag = "type" }

    public init(from decoder: any Decoder) throws {
        switch try decoder.container(keyedBy: Tag.self).decode(String.self, forKey: .tag) {
        case "text": self = try (try? TextField(from: decoder)).map(Self.text) ?? .otherField(JSONValue(from: decoder))
        case "toggle": self = try (try? ToggleField(from: decoder)).map(Self.toggle) ?? .otherField(JSONValue(from: decoder))
        case "picker": self = try (try? PickerField(from: decoder)).map(Self.picker) ?? .otherField(JSONValue(from: decoder))
        case "secret": self = try (try? SecretField(from: decoder)).map(Self.secret) ?? .otherField(JSONValue(from: decoder))
        case "search": self = try (try? SearchField(from: decoder)).map(Self.search) ?? .otherField(JSONValue(from: decoder))
        case "upload": self = try (try? UploadField(from: decoder)).map(Self.upload) ?? .otherField(JSONValue(from: decoder))
        case "scan": self = try (try? ScanField(from: decoder)).map(Self.scan) ?? .otherField(JSONValue(from: decoder))
        case "slider": self = try (try? SliderField(from: decoder)).map(Self.slider) ?? .otherField(JSONValue(from: decoder))
        case "tick": self = try (try? TickField(from: decoder)).map(Self.tick) ?? .otherField(JSONValue(from: decoder))
        case "date": self = try (try? DateField(from: decoder)).map(Self.date) ?? .otherField(JSONValue(from: decoder))
        case "time": self = try (try? TimeField(from: decoder)).map(Self.time) ?? .otherField(JSONValue(from: decoder))
        case "colour": self = try (try? ColourField(from: decoder)).map(Self.colour) ?? .otherField(JSONValue(from: decoder))
        case "signature": self = try (try? SignatureField(from: decoder)).map(Self.signature) ?? .otherField(JSONValue(from: decoder))
        case "number": self = try (try? NumberField(from: decoder)).map(Self.number) ?? .otherField(JSONValue(from: decoder))
        case "cascader": self = try (try? CascaderField(from: decoder)).map(Self.cascader) ?? .otherField(JSONValue(from: decoder))
        default: self = .otherField(try JSONValue(from: decoder))
        }
    }

    public func encode(to encoder: any Encoder) throws {
        switch self {
        case .text(let v): try v.encode(to: encoder); var c = encoder.container(keyedBy: Tag.self); try c.encode("text", forKey: .tag)
        case .toggle(let v): try v.encode(to: encoder); var c = encoder.container(keyedBy: Tag.self); try c.encode("toggle", forKey: .tag)
        case .picker(let v): try v.encode(to: encoder); var c = encoder.container(keyedBy: Tag.self); try c.encode("picker", forKey: .tag)
        case .secret(let v): try v.encode(to: encoder); var c = encoder.container(keyedBy: Tag.self); try c.encode("secret", forKey: .tag)
        case .search(let v): try v.encode(to: encoder); var c = encoder.container(keyedBy: Tag.self); try c.encode("search", forKey: .tag)
        case .upload(let v): try v.encode(to: encoder); var c = encoder.container(keyedBy: Tag.self); try c.encode("upload", forKey: .tag)
        case .scan(let v): try v.encode(to: encoder); var c = encoder.container(keyedBy: Tag.self); try c.encode("scan", forKey: .tag)
        case .slider(let v): try v.encode(to: encoder); var c = encoder.container(keyedBy: Tag.self); try c.encode("slider", forKey: .tag)
        case .tick(let v): try v.encode(to: encoder); var c = encoder.container(keyedBy: Tag.self); try c.encode("tick", forKey: .tag)
        case .date(let v): try v.encode(to: encoder); var c = encoder.container(keyedBy: Tag.self); try c.encode("date", forKey: .tag)
        case .time(let v): try v.encode(to: encoder); var c = encoder.container(keyedBy: Tag.self); try c.encode("time", forKey: .tag)
        case .colour(let v): try v.encode(to: encoder); var c = encoder.container(keyedBy: Tag.self); try c.encode("colour", forKey: .tag)
        case .signature(let v): try v.encode(to: encoder); var c = encoder.container(keyedBy: Tag.self); try c.encode("signature", forKey: .tag)
        case .number(let v): try v.encode(to: encoder); var c = encoder.container(keyedBy: Tag.self); try c.encode("number", forKey: .tag)
        case .cascader(let v): try v.encode(to: encoder); var c = encoder.container(keyedBy: Tag.self); try c.encode("cascader", forKey: .tag)
        case .otherField(let v): try v.encode(to: encoder)
        }
    }
}

public enum FieldDefault: Codable, Equatable, Sendable {
    case fieldValue(FieldValue)
    case namedDefault(NamedDefault)

    public init(from decoder: any Decoder) throws {
        if let v = try? FieldValue(from: decoder) { self = .fieldValue(v) } else if let v = try? NamedDefault(from: decoder) { self = .namedDefault(v) } else { throw DecodingError.dataCorrupted(.init(codingPath: decoder.codingPath, debugDescription: "no FieldDefault")) }
    }

    public func encode(to encoder: any Encoder) throws {
        switch self {
        case .fieldValue(let v): try v.encode(to: encoder)
        case .namedDefault(let v): try v.encode(to: encoder)
        }
    }
}

public struct FieldDrawn: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let native = Self(rawValue: "native")
    public static let plain = Self(rawValue: "plain")
    public static let hidden = Self(rawValue: "hidden")
    public static let all: [Self] = [.native, .plain, .hidden]
}

public struct FieldGroup: Codable, Equatable, Sendable {
    public var fields: [Field]
    public var fold: SectionFold?
    public var id: String?
    public var label: String
    public var meta: String?

    public init(fields: [Field], fold: SectionFold? = nil, id: String? = nil, label: String, meta: String? = nil) {
        self.fields = fields
        self.fold = fold
        self.id = id
        self.label = label
        self.meta = meta
    }
}

public struct FieldNode: Codable, Equatable, Sendable {
    public var drawn: FieldDrawn
    public var label: String
    public var name: String
    public var role: String
    public var type: String

    public init(drawn: FieldDrawn, label: String, name: String, role: String, type: String) {
        self.drawn = drawn
        self.label = label
        self.name = name
        self.role = role
        self.type = type
    }
}

public enum FieldValue: Codable, Equatable, Sendable {
    case string(String)
    case number(Double)
    case bool(Bool)

    public init(from decoder: any Decoder) throws {
        if let v = try? String(from: decoder) { self = .string(v) } else if let v = try? Double(from: decoder) { self = .number(v) } else if let v = try? Bool(from: decoder) { self = .bool(v) } else { throw DecodingError.dataCorrupted(.init(codingPath: decoder.codingPath, debugDescription: "no FieldValue")) }
    }

    public func encode(to encoder: any Encoder) throws {
        switch self {
        case .string(let v): try v.encode(to: encoder)
        case .number(let v): try v.encode(to: encoder)
        case .bool(let v): try v.encode(to: encoder)
        }
    }
}

public struct Figure: Codable, Equatable, Sendable {
    public var act: String?
    public var avatar: String?
    public var avatars: [Person]?
    public var coat: String?
    public var count: UInt32?
    public var grow: String?
    public var icon: String?
    public var issue: UInt64?
    public var limit: UInt8?
    public var load: String?
    public var moment: String?
    public var state: Tone?
    public var swatch: Swatch?
    public var tile: FigureTile?
    public var tool: String?

    public init(act: String? = nil, avatar: String? = nil, avatars: [Person]? = nil, coat: String? = nil, count: UInt32? = nil, grow: String? = nil, icon: String? = nil, issue: UInt64? = nil, limit: UInt8? = nil, load: String? = nil, moment: String? = nil, state: Tone? = nil, swatch: Swatch? = nil, tile: FigureTile? = nil, tool: String? = nil) {
        self.act = act
        self.avatar = avatar
        self.avatars = avatars
        self.coat = coat
        self.count = count
        self.grow = grow
        self.icon = icon
        self.issue = issue
        self.limit = limit
        self.load = load
        self.moment = moment
        self.state = state
        self.swatch = swatch
        self.tile = tile
        self.tool = tool
    }
}

public enum FigureTile: Codable, Equatable, Sendable {
    case bool(Bool)
    case tone(Tone)

    public init(from decoder: any Decoder) throws {
        if let v = try? Bool(from: decoder) { self = .bool(v) } else if let v = try? Tone(from: decoder) { self = .tone(v) } else { throw DecodingError.dataCorrupted(.init(codingPath: decoder.codingPath, debugDescription: "no FigureTile")) }
    }

    public func encode(to encoder: any Encoder) throws {
        switch self {
        case .bool(let v): try v.encode(to: encoder)
        case .tone(let v): try v.encode(to: encoder)
        }
    }
}

public struct FileLink: Codable, Equatable, Sendable {
    public var name: String
    public var src: String

    public init(name: String, src: String) {
        self.name = name
        self.src = src
    }
}

public struct FileRef: Codable, Equatable, Sendable {
    public var id: String
    public var name: String?
    public var src: String?

    public init(id: String, name: String? = nil, src: String? = nil) {
        self.id = id
        self.name = name
        self.src = src
    }
}

public struct FillScope: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let group = Self(rawValue: "group")
    public static let all = Self(rawValue: "all")
    public static let allCases: [Self] = [.group, .all]
}

public struct Filter: Codable, Equatable, Sendable {
    public var action: String?
    public var active: [FilterClause]?
    public var count: String?
    public var fields: [FilterField]
    public var id: String?
    public var name: String?
    public var placeholder: String?
    public var query: String?
    public var search: Bool?
    public var show: Expr?

    public init(action: String? = nil, active: [FilterClause]? = nil, count: String? = nil, fields: [FilterField], id: String? = nil, name: String? = nil, placeholder: String? = nil, query: String? = nil, search: Bool? = nil, show: Expr? = nil) {
        self.action = action
        self.active = active
        self.count = count
        self.fields = fields
        self.id = id
        self.name = name
        self.placeholder = placeholder
        self.query = query
        self.search = search
        self.show = show
    }
}

public struct FilterClause: Codable, Equatable, Sendable {
    public var field: String
    public var op: FilterOp
    public var values: [String]

    public init(field: String, op: FilterOp, values: [String]) {
        self.field = field
        self.op = op
        self.values = values
    }
}

public struct FilterField: Codable, Equatable, Sendable {
    public var currency: String?
    public var era: Era?
    public var id: String
    public var kind: FilterKind
    public var label: String
    public var ops: [FilterOp]?
    public var options: [PickOption]?
    public var placeholder: String?
    public var unit: String?

    public init(currency: String? = nil, era: Era? = nil, id: String, kind: FilterKind, label: String, ops: [FilterOp]? = nil, options: [PickOption]? = nil, placeholder: String? = nil, unit: String? = nil) {
        self.currency = currency
        self.era = era
        self.id = id
        self.kind = kind
        self.label = label
        self.ops = ops
        self.options = options
        self.placeholder = placeholder
        self.unit = unit
    }
}

public struct FilterKind: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let pick = Self(rawValue: "pick")
    public static let text = Self(rawValue: "text")
    public static let number = Self(rawValue: "number")
    public static let date = Self(rawValue: "date")
    public static let bool = Self(rawValue: "bool")
    public static let all: [Self] = [.pick, .text, .number, .date, .bool]
}

public struct FilterOp: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let `is` = Self(rawValue: "is")
    public static let isNot = Self(rawValue: "is_not")
    public static let contains = Self(rawValue: "contains")
    public static let gt = Self(rawValue: "gt")
    public static let lt = Self(rawValue: "lt")
    public static let between = Self(rawValue: "between")
    public static let all: [Self] = [.`is`, .isNot, .contains, .gt, .lt, .between]
}

public struct Finding: Codable, Equatable, Sendable {
    public var at: String
    public var doc: String?
    public var file: String
    public var fix: String
    public var fix_patch: FixPatch?
    public var line: UInt32?
    public var message: String
    public var rule: String
    public var severity: Severity
    public var steps: String?

    public init(at: String, doc: String? = nil, file: String, fix: String, fix_patch: FixPatch? = nil, line: UInt32? = nil, message: String, rule: String, severity: Severity, steps: String? = nil) {
        self.at = at
        self.doc = doc
        self.file = file
        self.fix = fix
        self.fix_patch = fix_patch
        self.line = line
        self.message = message
        self.rule = rule
        self.severity = severity
        self.steps = steps
    }
}

public struct FixPatch: Codable, Equatable, Sendable {
    public var after: String
    public var before: String
    public var diff: String?
    public var file: String
    public var line: UInt32?
    public var pointer: String?
    public var summary: String

    public init(after: String, before: String, diff: String? = nil, file: String, line: UInt32? = nil, pointer: String? = nil, summary: String) {
        self.after = after
        self.before = before
        self.diff = diff
        self.file = file
        self.line = line
        self.pointer = pointer
        self.summary = summary
    }
}

public struct Fold: Codable, Equatable, Sendable {
    public var line: String
    public var main: FoldMain?

    public init(line: String, main: FoldMain? = nil) {
        self.line = line
        self.main = main
    }
}

public struct FoldMain: Codable, Equatable, Sendable {
    public var action: String
    public var block: String?
    public var label: String
    public var value: String?
    public var values: [String: JSONValue]?

    public init(action: String, block: String? = nil, label: String, value: String? = nil, values: [String: JSONValue]? = nil) {
        self.action = action
        self.block = block
        self.label = label
        self.value = value
        self.values = values
    }
}

public struct Form: Codable, Equatable, Sendable {
    public var action: String?
    public var autosave: Autosave?
    public var beside: Act?
    public var columns: UInt8?
    public var fields: [Field]?
    public var groups: [FieldGroup]?
    public var id: String?
    public var inline: Bool?
    public var live: Bool?
    public var more: String?
    public var numpad: Bool?
    public var show: Expr?
    public var submit: Submit?

    public init(action: String? = nil, autosave: Autosave? = nil, beside: Act? = nil, columns: UInt8? = nil, fields: [Field]? = nil, groups: [FieldGroup]? = nil, id: String? = nil, inline: Bool? = nil, live: Bool? = nil, more: String? = nil, numpad: Bool? = nil, show: Expr? = nil, submit: Submit? = nil) {
        self.action = action
        self.autosave = autosave
        self.beside = beside
        self.columns = columns
        self.fields = fields
        self.groups = groups
        self.id = id
        self.inline = inline
        self.live = live
        self.more = more
        self.numpad = numpad
        self.show = show
        self.submit = submit
    }
}

public struct Gauge: Codable, Equatable, Sendable {
    public var empty: String?
    public var id: String?
    public var marks: [GaugeMark]?
    public var show: Expr?
    public var sides: [GaugeSide]?
    public var title: String
    public var value: UInt8?

    public init(empty: String? = nil, id: String? = nil, marks: [GaugeMark]? = nil, show: Expr? = nil, sides: [GaugeSide]? = nil, title: String, value: UInt8? = nil) {
        self.empty = empty
        self.id = id
        self.marks = marks
        self.show = show
        self.sides = sides
        self.title = title
        self.value = value
    }
}

public struct GaugeMark: Codable, Equatable, Sendable {
    public var at: UInt8
    public var label: String

    public init(at: UInt8, label: String) {
        self.at = at
        self.label = label
    }
}

public struct GaugeSide: Codable, Equatable, Sendable {
    public var label: String
    public var sub: String?
    public var text: String?
    public var value: UInt8?

    public init(label: String, sub: String? = nil, text: String? = nil, value: UInt8? = nil) {
        self.label = label
        self.sub = sub
        self.text = text
        self.value = value
    }
}

public struct Gesture: Codable, Equatable, Sendable {
    public var action: String
    public var enabled: Expr?
    public var name: String

    public init(action: String, enabled: Expr? = nil, name: String) {
        self.action = action
        self.enabled = enabled
        self.name = name
    }
}

public struct Ghost: Codable, Equatable, Sendable {
    public var opacity: UInt32?
    public var src: String

    public init(opacity: UInt32? = nil, src: String) {
        self.opacity = opacity
        self.src = src
    }
}

public struct Glance: Codable, Equatable, Sendable {
    public var expanded: GlanceBody?
    public var figure: Figure?
    public var id: String?
    public var leading: GlanceSide?
    public var medium: GlanceBody?
    public var show: Expr?
    public var small: GlanceBody?
    public var subtitle: String?
    public var tap: Tap?
    public var title: String
    public var tone: Tone?
    public var trailing: GlanceSide?
    public var value: Shown?

    public init(expanded: GlanceBody? = nil, figure: Figure? = nil, id: String? = nil, leading: GlanceSide? = nil, medium: GlanceBody? = nil, show: Expr? = nil, small: GlanceBody? = nil, subtitle: String? = nil, tap: Tap? = nil, title: String, tone: Tone? = nil, trailing: GlanceSide? = nil, value: Shown? = nil) {
        self.expanded = expanded
        self.figure = figure
        self.id = id
        self.leading = leading
        self.medium = medium
        self.show = show
        self.small = small
        self.subtitle = subtitle
        self.tap = tap
        self.title = title
        self.tone = tone
        self.trailing = trailing
        self.value = value
    }
}

public struct GlanceBody: Codable, Equatable, Sendable {
    public var acts: [Act]?
    public var foot: String?
    public var line: String?
    public var rows: [GlanceRow]?

    public init(acts: [Act]? = nil, foot: String? = nil, line: String? = nil, rows: [GlanceRow]? = nil) {
        self.acts = acts
        self.foot = foot
        self.line = line
        self.rows = rows
    }
}

public struct GlanceRow: Codable, Equatable, Sendable {
    public var figure: Figure?
    public var subtitle: String?
    public var tap: Tap?
    public var title: String
    public var tone: Tone?
    public var value: Shown?

    public init(figure: Figure? = nil, subtitle: String? = nil, tap: Tap? = nil, title: String, tone: Tone? = nil, value: Shown? = nil) {
        self.figure = figure
        self.subtitle = subtitle
        self.tap = tap
        self.title = title
        self.tone = tone
        self.value = value
    }
}

public struct GlanceSide: Codable, Equatable, Sendable {
    public var figure: Figure?
    public var text: Shown?
    public var tone: Tone?

    public init(figure: Figure? = nil, text: Shown? = nil, tone: Tone? = nil) {
        self.figure = figure
        self.text = text
        self.tone = tone
    }
}

public struct GroupHead: Codable, Equatable, Sendable {
    public var label: String
    public var meta: String?

    public init(label: String, meta: String? = nil) {
        self.label = label
        self.meta = meta
    }
}

public struct Handler: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let answers = Self(rawValue: "answers")
    public static let fails = Self(rawValue: "fails")
    public static let waits = Self(rawValue: "waits")
    public static let all: [Self] = [.answers, .fails, .waits]
}

public struct Haptic: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let light = Self(rawValue: "light")
    public static let success = Self(rawValue: "success")
    public static let warning = Self(rawValue: "warning")
    public static let heavy = Self(rawValue: "heavy")
    public static let all: [Self] = [.light, .success, .warning, .heavy]
}

public struct Have: Codable, Equatable, Sendable {
    public var k: String
    public var rev: UInt64?

    public init(k: String, rev: UInt64? = nil) {
        self.k = k
        self.rev = rev
    }
}

public struct HeaderLook: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let bar = Self(rawValue: "bar")
    public static let floating = Self(rawValue: "floating")
    public static let all: [Self] = [.bar, .floating]
}

public struct Heat: Codable, Equatable, Sendable {
    public var columns: [String]
    public var edges: HeatEdges?
    public var empty: String?
    public var grid: [HeatRow]
    public var id: String?
    public var lang: String?
    public var scale: HeatScale?
    public var selected: HeatPick?
    public var show: Expr?
    public var tap: Tap?
    public var title: String
    public var tone: HeatTone?

    public init(columns: [String], edges: HeatEdges? = nil, empty: String? = nil, grid: [HeatRow], id: String? = nil, lang: String? = nil, scale: HeatScale? = nil, selected: HeatPick? = nil, show: Expr? = nil, tap: Tap? = nil, title: String, tone: HeatTone? = nil) {
        self.columns = columns
        self.edges = edges
        self.empty = empty
        self.grid = grid
        self.id = id
        self.lang = lang
        self.scale = scale
        self.selected = selected
        self.show = show
        self.tap = tap
        self.title = title
        self.tone = tone
    }
}

public struct HeatCell: Codable, Equatable, Sendable {
    public var label: String?
    public var value: Double?

    public init(label: String? = nil, value: Double? = nil) {
        self.label = label
        self.value = value
    }
}

public struct HeatEdges: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let steps = Self(rawValue: "steps")
    public static let ends = Self(rawValue: "ends")
    public static let all: [Self] = [.steps, .ends]
}

public struct HeatPick: Codable, Equatable, Sendable {
    public var column: String
    public var row: String

    public init(column: String, row: String) {
        self.column = column
        self.row = row
    }
}

public struct HeatRow: Codable, Equatable, Sendable {
    public var cells: [HeatCell]
    public var name: String

    public init(cells: [HeatCell], name: String) {
        self.cells = cells
        self.name = name
    }
}

public struct HeatScale: Codable, Equatable, Sendable {
    public var max: Double?
    public var min: Double?
    public var unit: String?

    public init(max: Double? = nil, min: Double? = nil, unit: String? = nil) {
        self.max = max
        self.min = min
        self.unit = unit
    }
}

public struct HeatTone: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let info = Self(rawValue: "info")
    public static let ok = Self(rawValue: "ok")
    public static let warn = Self(rawValue: "warn")
    public static let bad = Self(rawValue: "bad")
    public static let accent = Self(rawValue: "accent")
    public static let mute = Self(rawValue: "mute")
    public static let all: [Self] = [.info, .ok, .warn, .bad, .accent, .mute]
}

public struct Hello: Codable, Equatable, Sendable {
    public var epoch: String
    public var keys: Int
    public var sid: String
    public var v: UInt8

    public init(epoch: String, keys: Int, sid: String, v: UInt8) {
        self.epoch = epoch
        self.keys = keys
        self.sid = sid
        self.v = v
    }
}

public struct Hero: Codable, Equatable, Sendable {
    public var actions: [Act]?
    public var backdrop: BackdropLayer?
    public var id: String?
    public var layout: HeroLayout?
    public var logo: String?
    public var media: Media?
    public var show: Expr?
    public var subtitle: String?
    public var title: String
    public var wordmark: String?

    public init(actions: [Act]? = nil, backdrop: BackdropLayer? = nil, id: String? = nil, layout: HeroLayout? = nil, logo: String? = nil, media: Media? = nil, show: Expr? = nil, subtitle: String? = nil, title: String, wordmark: String? = nil) {
        self.actions = actions
        self.backdrop = backdrop
        self.id = id
        self.layout = layout
        self.logo = logo
        self.media = media
        self.show = show
        self.subtitle = subtitle
        self.title = title
        self.wordmark = wordmark
    }
}

public struct HeroLayout: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let start = Self(rawValue: "start")
    public static let center = Self(rawValue: "center")
    public static let all: [Self] = [.start, .center]
}

public struct HoverCard: Codable, Equatable, Sendable {
    public var actions: [Act]?
    public var badge: Label?
    public var blocks: [Block]
    public var dismiss: HoverDismiss?
    public var figure: Figure?
    public var id: String?
    public var open: HoverOpen?
    public var show: Expr?
    public var side: HoverSide?
    public var subtitle: Toned?
    public var title: String?
    public var trigger: Block

    public init(actions: [Act]? = nil, badge: Label? = nil, blocks: [Block], dismiss: HoverDismiss? = nil, figure: Figure? = nil, id: String? = nil, open: HoverOpen? = nil, show: Expr? = nil, side: HoverSide? = nil, subtitle: Toned? = nil, title: String? = nil, trigger: Block) {
        self.actions = actions
        self.badge = badge
        self.blocks = blocks
        self.dismiss = dismiss
        self.figure = figure
        self.id = id
        self.open = open
        self.show = show
        self.side = side
        self.subtitle = subtitle
        self.title = title
        self.trigger = trigger
    }
}

public struct HoverDismiss: Codable, Equatable, Sendable {
    public var after_ms: UInt64?
    public var tap_outside: Bool?

    public init(after_ms: UInt64? = nil, tap_outside: Bool? = nil) {
        self.after_ms = after_ms
        self.tap_outside = tap_outside
    }
}

public struct HoverOpen: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let hover = Self(rawValue: "hover")
    public static let tap = Self(rawValue: "tap")
    public static let all: [Self] = [.hover, .tap]
}

public struct HoverSide: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let auto = Self(rawValue: "auto")
    public static let top = Self(rawValue: "top")
    public static let bottom = Self(rawValue: "bottom")
    public static let start = Self(rawValue: "start")
    public static let end = Self(rawValue: "end")
    public static let all: [Self] = [.auto, .top, .bottom, .start, .end]
}

public struct Hunk: Codable, Equatable, Sendable {
    public var at: String
    public var lines: [String]
    public var new: UInt32?
    public var old: UInt32?

    public init(at: String, lines: [String], new: UInt32? = nil, old: UInt32? = nil) {
        self.at = at
        self.lines = lines
        self.new = new
        self.old = old
    }
}

public struct Image: Codable, Equatable, Sendable {
    public var alt: String?
    public var badge: Label?
    public var caption: String?
    public var src: String

    public init(alt: String? = nil, badge: Label? = nil, caption: String? = nil, src: String) {
        self.alt = alt
        self.badge = badge
        self.caption = caption
        self.src = src
    }
}

public struct ImageSize: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let small = Self(rawValue: "small")
    public static let large = Self(rawValue: "large")
    public static let all: [Self] = [.small, .large]
}

public struct Images: Codable, Equatable, Sendable {
    public var id: String?
    public var items: [Image]
    public var show: Expr?
    public var size: ImageSize?

    public init(id: String? = nil, items: [Image], show: Expr? = nil, size: ImageSize? = nil) {
        self.id = id
        self.items = items
        self.show = show
        self.size = size
    }
}

public struct Import: Codable, Equatable, Sendable {
    public var accept: [String]?
    public var action: String?
    public var columns: [ImportColumn]
    public var done: ImportDone?
    public var error: String?
    public var id: String?
    public var into: String?
    public var mb: UInt32?
    public var read: String?
    public var refused: [ImportRow]?
    public var sheet: ImportSheet?
    public var show: Expr?
    public var template: FileLink?
    public var title: String

    public init(accept: [String]? = nil, action: String? = nil, columns: [ImportColumn], done: ImportDone? = nil, error: String? = nil, id: String? = nil, into: String? = nil, mb: UInt32? = nil, read: String? = nil, refused: [ImportRow]? = nil, sheet: ImportSheet? = nil, show: Expr? = nil, template: FileLink? = nil, title: String) {
        self.accept = accept
        self.action = action
        self.columns = columns
        self.done = done
        self.error = error
        self.id = id
        self.into = into
        self.mb = mb
        self.read = read
        self.refused = refused
        self.sheet = sheet
        self.show = show
        self.template = template
        self.title = title
    }
}

public struct ImportColumn: Codable, Equatable, Sendable {
    public var key: String
    public var label: String
    public var required: Bool?
    public var type: ImportType?
    public var values: [String]?

    public init(key: String, label: String, required: Bool? = nil, type: ImportType? = nil, values: [String]? = nil) {
        self.key = key
        self.label = label
        self.required = required
        self.type = type
        self.values = values
    }
}

public struct ImportDone: Codable, Equatable, Sendable {
    public var count: UInt32
    public var file: FileLink?
    public var left: UInt32?

    public init(count: UInt32, file: FileLink? = nil, left: UInt32? = nil) {
        self.count = count
        self.file = file
        self.left = left
    }
}

public struct ImportFile: Codable, Equatable, Sendable {
    public var id: String
    public var name: String
    public var rows: UInt32
    public var sheet: String?
    public var sheets: [String]?
    public var size: UInt32?

    public init(id: String, name: String, rows: UInt32, sheet: String? = nil, sheets: [String]? = nil, size: UInt32? = nil) {
        self.id = id
        self.name = name
        self.rows = rows
        self.sheet = sheet
        self.sheets = sheets
        self.size = size
    }
}

public struct ImportRow: Codable, Equatable, Sendable {
    public var bad: [String: String]?
    public var cells: [String: String]
    public var n: UInt32

    public init(bad: [String: String]? = nil, cells: [String: String], n: UInt32) {
        self.bad = bad
        self.cells = cells
        self.n = n
    }
}

public struct ImportSheet: Codable, Equatable, Sendable {
    public var bad: [ImportRow]?
    public var file: ImportFile
    public var headers: [String]
    public var map: [String: String]
    public var rows: [ImportRow]

    public init(bad: [ImportRow]? = nil, file: ImportFile, headers: [String], map: [String: String], rows: [ImportRow]) {
        self.bad = bad
        self.file = file
        self.headers = headers
        self.map = map
        self.rows = rows
    }
}

public struct ImportType: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let text = Self(rawValue: "text")
    public static let number = Self(rawValue: "number")
    public static let money = Self(rawValue: "money")
    public static let date = Self(rawValue: "date")
    public static let choice = Self(rawValue: "choice")
    public static let all: [Self] = [.text, .number, .money, .date, .choice]
}

public struct Island: Codable, Equatable, Sendable {
    public var events: [String]?
    public var fallback: Fallback
    public var id: String?
    public var name: String
    public var props: [String: JSONValue]?
    public var show: Expr?
    public var size: IslandSize?

    public init(events: [String]? = nil, fallback: Fallback, id: String? = nil, name: String, props: [String: JSONValue]? = nil, show: Expr? = nil, size: IslandSize? = nil) {
        self.events = events
        self.fallback = fallback
        self.id = id
        self.name = name
        self.props = props
        self.show = show
        self.size = size
    }
}

public struct IslandSize: Codable, Equatable, Sendable {
    public var aspect: String?
    public var height: UInt32?
    public var width: UInt32?

    public init(aspect: String? = nil, height: UInt32? = nil, width: UInt32? = nil) {
        self.aspect = aspect
        self.height = height
        self.width = width
    }
}

public struct KeyFrom: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let keyboard = Self(rawValue: "keyboard")
    public static let row = Self(rawValue: "row")
    public static let all: [Self] = [.keyboard, .row]
}

public struct KeyState: Codable, Equatable, Sendable {
    public var gone: Int?
    public var k: String
    public var ops: [Op]?
    public var rev: UInt64?
    public var screen: Block?

    public init(gone: Int? = nil, k: String, ops: [Op]? = nil, rev: UInt64? = nil, screen: Block? = nil) {
        self.gone = gone
        self.k = k
        self.ops = ops
        self.rev = rev
        self.screen = screen
    }
}

public struct Keyboard: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let `default` = Self(rawValue: "default")
    public static let url = Self(rawValue: "url")
    public static let number = Self(rawValue: "number")
    public static let all: [Self] = [.`default`, .url, .number]
}

public struct Keyrow: Codable, Equatable, Sendable {
    public var action: String
    public var id: String?
    public var show: Expr?

    public init(action: String, id: String? = nil, show: Expr? = nil) {
        self.action = action
        self.id = id
        self.show = show
    }
}

public struct Label: Codable, Equatable, Sendable {
    public var glyph: String?
    public var hits: [[UInt32]]?
    public var mono: Bool?
    public var popover: Popover?
    public var text: Shown
    public var tone: Tone?

    public init(glyph: String? = nil, hits: [[UInt32]]? = nil, mono: Bool? = nil, popover: Popover? = nil, text: Shown, tone: Tone? = nil) {
        self.glyph = glyph
        self.hits = hits
        self.mono = mono
        self.popover = popover
        self.text = text
        self.tone = tone
    }
}

public struct Lane: Codable, Equatable, Sendable {
    public var id: String
    public var since: String?
    public var stage: String?
    public var state: LaneState
    public var tap: Tap?
    public var title: String
    public var tool: String?

    public init(id: String, since: String? = nil, stage: String? = nil, state: LaneState, tap: Tap? = nil, title: String, tool: String? = nil) {
        self.id = id
        self.since = since
        self.stage = stage
        self.state = state
        self.tap = tap
        self.title = title
        self.tool = tool
    }
}

public struct LaneState: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let working = Self(rawValue: "working")
    public static let needs = Self(rawValue: "needs")
    public static let done = Self(rawValue: "done")
    public static let idle = Self(rawValue: "idle")
    public static let fail = Self(rawValue: "fail")
    public static let merged = Self(rawValue: "merged")
    public static let all: [Self] = [.working, .needs, .done, .idle, .fail, .merged]
}

public struct Lang: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let en = Self(rawValue: "en")
    public static let th = Self(rawValue: "th")
    public static let all: [Self] = [.en, .th]
}

public struct LineError: Codable, Equatable, Sendable {
    public var line: Int64
    public var message: String

    public init(line: Int64, message: String) {
        self.line = line
        self.message = message
    }
}

public struct LineItem: Codable, Equatable, Sendable {
    public var blocks: [Block]?
    public var id: String
    public var kind: LineKind?
    public var menu: [Act]?
    public var open: Bool?
    public var parent: String?
    public var values: [String: JSONValue]

    public init(blocks: [Block]? = nil, id: String, kind: LineKind? = nil, menu: [Act]? = nil, open: Bool? = nil, parent: String? = nil, values: [String: JSONValue]) {
        self.blocks = blocks
        self.id = id
        self.kind = kind
        self.menu = menu
        self.open = open
        self.parent = parent
        self.values = values
    }
}

public struct LineKind: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let item = Self(rawValue: "item")
    public static let note = Self(rawValue: "note")
    public static let all: [Self] = [.item, .note]
}

public struct Lines: Codable, Equatable, Sendable {
    public var action: String?
    public var add: String?
    public var autosave: Autosave?
    public var balance: [String]?
    public var calc: [String: Expr]?
    public var columns: [Field]
    public var detail: [Field]?
    public var empty: String?
    public var errors: [RowError]?
    public var id: String?
    public var items: [LineItem]
    public var label: String?
    public var max: UInt32?
    public var min: UInt32?
    public var name: String
    public var scale: UInt8?
    public var show: Expr?
    public var submit: Submit?
    public var sum: [String]?

    public init(action: String? = nil, add: String? = nil, autosave: Autosave? = nil, balance: [String]? = nil, calc: [String: Expr]? = nil, columns: [Field], detail: [Field]? = nil, empty: String? = nil, errors: [RowError]? = nil, id: String? = nil, items: [LineItem], label: String? = nil, max: UInt32? = nil, min: UInt32? = nil, name: String, scale: UInt8? = nil, show: Expr? = nil, submit: Submit? = nil, sum: [String]? = nil) {
        self.action = action
        self.add = add
        self.autosave = autosave
        self.balance = balance
        self.calc = calc
        self.columns = columns
        self.detail = detail
        self.empty = empty
        self.errors = errors
        self.id = id
        self.items = items
        self.label = label
        self.max = max
        self.min = min
        self.name = name
        self.scale = scale
        self.show = show
        self.submit = submit
        self.sum = sum
    }
}

public struct Link: Codable, Equatable, Sendable {
    public var label: String
    public var tap: Tap

    public init(label: String, tap: Tap) {
        self.label = label
        self.tap = tap
    }
}

public struct List: Codable, Equatable, Sendable {
    public var across: Bool?
    public var columns: UInt8?
    public var density: Density?
    public var empty: EmptyState?
    public var id: String?
    public var more: More?
    public var reorder: Gesture?
    public var rows: [Block]
    public var show: Expr?
    public var style: ListStyle?
    public var virtualize: Bool?

    public init(across: Bool? = nil, columns: UInt8? = nil, density: Density? = nil, empty: EmptyState? = nil, id: String? = nil, more: More? = nil, reorder: Gesture? = nil, rows: [Block], show: Expr? = nil, style: ListStyle? = nil, virtualize: Bool? = nil) {
        self.across = across
        self.columns = columns
        self.density = density
        self.empty = empty
        self.id = id
        self.more = more
        self.reorder = reorder
        self.rows = rows
        self.show = show
        self.style = style
        self.virtualize = virtualize
    }
}

public struct ListStyle: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let feed = Self(rawValue: "feed")
    public static let pairs = Self(rawValue: "pairs")
    public static let sources = Self(rawValue: "sources")
    public static let all: [Self] = [.feed, .pairs, .sources]
}

public enum Lit: Codable, Equatable, Sendable {
    case null
    case bool(Bool)
    case number(Double)
    case string(String)

    public init(from decoder: any Decoder) throws {
        if (try? decoder.singleValueContainer().decodeNil()) == true { self = .null } else if let v = try? Bool(from: decoder) { self = .bool(v) } else if let v = try? Double(from: decoder) { self = .number(v) } else if let v = try? String(from: decoder) { self = .string(v) } else { throw DecodingError.dataCorrupted(.init(codingPath: decoder.codingPath, debugDescription: "no Lit")) }
    }

    public func encode(to encoder: any Encoder) throws {
        switch self {
        case .null: var c = encoder.singleValueContainer(); try c.encodeNil()
        case .bool(let v): try v.encode(to: encoder)
        case .number(let v): try v.encode(to: encoder)
        case .string(let v): try v.encode(to: encoder)
        }
    }
}

public struct Load: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let calm = Self(rawValue: "calm")
    public static let busy = Self(rawValue: "busy")
    public static let held = Self(rawValue: "held")
    public static let all: [Self] = [.calm, .busy, .held]
}

public struct Locale: Codable, Equatable, Sendable {
    public var era: Era?
    public var lang: Lang?
    public var today: String?

    public init(era: Era? = nil, lang: Lang? = nil, today: String? = nil) {
        self.era = era
        self.lang = lang
        self.today = today
    }
}

public struct Mark: Codable, Equatable, Sendable {
    public var at: [Double]
    public var fixed: Bool?
    public var group: String?
    public var id: String
    public var kind: MarkKind
    public var path: [[Double]]?
    public var text: String?
    public var to: [Double]?
    public var tone: Tone?

    public init(at: [Double], fixed: Bool? = nil, group: String? = nil, id: String, kind: MarkKind, path: [[Double]]? = nil, text: String? = nil, to: [Double]? = nil, tone: Tone? = nil) {
        self.at = at
        self.fixed = fixed
        self.group = group
        self.id = id
        self.kind = kind
        self.path = path
        self.text = text
        self.to = to
        self.tone = tone
    }
}

public struct MarkKind: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let arrow = Self(rawValue: "arrow")
    public static let box = Self(rawValue: "box")
    public static let ellipse = Self(rawValue: "ellipse")
    public static let text = Self(rawValue: "text")
    public static let pin = Self(rawValue: "pin")
    public static let highlight = Self(rawValue: "highlight")
    public static let line = Self(rawValue: "line")
    public static let all: [Self] = [.arrow, .box, .ellipse, .text, .pin, .highlight, .line]
}

public enum MarkTool: Codable, Equatable, Sendable {
    case markKind(MarkKind)
    case namedTool(NamedTool)

    public init(from decoder: any Decoder) throws {
        if let v = try? MarkKind(from: decoder) { self = .markKind(v) } else if let v = try? NamedTool(from: decoder) { self = .namedTool(v) } else { throw DecodingError.dataCorrupted(.init(codingPath: decoder.codingPath, debugDescription: "no MarkTool")) }
    }

    public func encode(to encoder: any Encoder) throws {
        switch self {
        case .markKind(let v): try v.encode(to: encoder)
        case .namedTool(let v): try v.encode(to: encoder)
        }
    }
}

public struct Match: Codable, Equatable, Sendable {
    public var pattern: Pattern
    public var value: Expr

    public init(pattern: Pattern, value: Expr) {
        self.pattern = pattern
        self.value = value
    }
}

public struct Media: Codable, Equatable, Sendable {
    public var alt: String
    public var caption: String?
    public var draw: Gesture?
    public var height: UInt32
    public var hint: Bool?
    public var id: String?
    public var marks: [Mark]?
    public var move: Gesture?
    public var poster: String?
    public var remove: Removal?
    public var show: Expr?
    public var src: String
    public var stretch: Gesture?
    public var tools: [MarkTool]?
    public var video: Bool?
    public var width: UInt32

    public init(alt: String, caption: String? = nil, draw: Gesture? = nil, height: UInt32, hint: Bool? = nil, id: String? = nil, marks: [Mark]? = nil, move: Gesture? = nil, poster: String? = nil, remove: Removal? = nil, show: Expr? = nil, src: String, stretch: Gesture? = nil, tools: [MarkTool]? = nil, video: Bool? = nil, width: UInt32) {
        self.alt = alt
        self.caption = caption
        self.draw = draw
        self.height = height
        self.hint = hint
        self.id = id
        self.marks = marks
        self.move = move
        self.poster = poster
        self.remove = remove
        self.show = show
        self.src = src
        self.stretch = stretch
        self.tools = tools
        self.video = video
        self.width = width
    }
}

public struct Message: Codable, Equatable, Sendable {
    public var activity: Activity?
    public var arriving: Bool?
    public var avatar: String?
    public var blocks: [Block]?
    public var color: SeriesColour?
    public var files: [Attachment]?
    public var id: String?
    public var look: MessageLook?
    public var menu: [Act]?
    public var mood: Mood?
    public var name: String
    public var react: String?
    public var reactions: [Reaction]?
    public var role: Role
    public var show: Expr?
    public var tap: Tap?
    public var time: String?

    public init(activity: Activity? = nil, arriving: Bool? = nil, avatar: String? = nil, blocks: [Block]? = nil, color: SeriesColour? = nil, files: [Attachment]? = nil, id: String? = nil, look: MessageLook? = nil, menu: [Act]? = nil, mood: Mood? = nil, name: String, react: String? = nil, reactions: [Reaction]? = nil, role: Role, show: Expr? = nil, tap: Tap? = nil, time: String? = nil) {
        self.activity = activity
        self.arriving = arriving
        self.avatar = avatar
        self.blocks = blocks
        self.color = color
        self.files = files
        self.id = id
        self.look = look
        self.menu = menu
        self.mood = mood
        self.name = name
        self.react = react
        self.reactions = reactions
        self.role = role
        self.show = show
        self.tap = tap
        self.time = time
    }
}

public struct MessageLook: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let `default` = Self(rawValue: "default")
    public static let group = Self(rawValue: "group")
    public static let all: [Self] = [.`default`, .group]
}

public struct Modal: Codable, Equatable, Sendable {
    public var actions: [Act]?
    public var blocks: [Block]
    public var busy: Bool?
    public var cancel: String?
    public var close: String?
    public var destructive: Bool?
    public var done: Submit?
    public var drag: Bool?
    public var id: String?
    public var locale: Locale?
    public var message: String?
    public var meta: String?
    public var ok: String?
    public var phone: ModalPhone?
    public var show: Expr?
    public var size: ModalSize?
    public var status: Label?
    public var tab: ModalTab?
    public var title: String
    public var unsaved: Confirm?
    public var variant: ModalVariant?

    public init(actions: [Act]? = nil, blocks: [Block], busy: Bool? = nil, cancel: String? = nil, close: String? = nil, destructive: Bool? = nil, done: Submit? = nil, drag: Bool? = nil, id: String? = nil, locale: Locale? = nil, message: String? = nil, meta: String? = nil, ok: String? = nil, phone: ModalPhone? = nil, show: Expr? = nil, size: ModalSize? = nil, status: Label? = nil, tab: ModalTab? = nil, title: String, unsaved: Confirm? = nil, variant: ModalVariant? = nil) {
        self.actions = actions
        self.blocks = blocks
        self.busy = busy
        self.cancel = cancel
        self.close = close
        self.destructive = destructive
        self.done = done
        self.drag = drag
        self.id = id
        self.locale = locale
        self.message = message
        self.meta = meta
        self.ok = ok
        self.phone = phone
        self.show = show
        self.size = size
        self.status = status
        self.tab = tab
        self.title = title
        self.unsaved = unsaved
        self.variant = variant
    }
}

public struct ModalBox: Codable, Equatable, Sendable {
    public var at: ModalEdge?
    public var h: UInt32?
    public var tall: Bool?
    public var w: UInt32?

    public init(at: ModalEdge? = nil, h: UInt32? = nil, tall: Bool? = nil, w: UInt32? = nil) {
        self.at = at
        self.h = h
        self.tall = tall
        self.w = w
    }
}

public struct ModalEdge: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let start = Self(rawValue: "start")
    public static let end = Self(rawValue: "end")
    public static let all: [Self] = [.start, .end]
}

public struct ModalPhone: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let full = Self(rawValue: "full")
    public static let sheet = Self(rawValue: "sheet")
    public static let all: [Self] = [.full, .sheet]
}

public struct ModalScale: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let standard = Self(rawValue: "standard")
    public static let wide = Self(rawValue: "wide")
    public static let full = Self(rawValue: "full")
    public static let all: [Self] = [.standard, .wide, .full]
}

public enum ModalSize: Codable, Equatable, Sendable {
    case modalScale(ModalScale)
    case modalBox(ModalBox)

    public init(from decoder: any Decoder) throws {
        if let v = try? ModalScale(from: decoder) { self = .modalScale(v) } else if let v = try? ModalBox(from: decoder) { self = .modalBox(v) } else { throw DecodingError.dataCorrupted(.init(codingPath: decoder.codingPath, debugDescription: "no ModalSize")) }
    }

    public func encode(to encoder: any Encoder) throws {
        switch self {
        case .modalScale(let v): try v.encode(to: encoder)
        case .modalBox(let v): try v.encode(to: encoder)
        }
    }
}

public struct ModalTab: Codable, Equatable, Sendable {
    public var flag: String?
    public var label: String
    public var tone: Tone?

    public init(flag: String? = nil, label: String, tone: Tone? = nil) {
        self.flag = flag
        self.label = label
        self.tone = tone
    }
}

public struct ModalVariant: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let dialog = Self(rawValue: "dialog")
    public static let alert = Self(rawValue: "alert")
    public static let tool = Self(rawValue: "tool")
    public static let side = Self(rawValue: "side")
    public static let full = Self(rawValue: "full")
    public static let all: [Self] = [.dialog, .alert, .tool, .side, .full]
}

public struct Mood: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let idle = Self(rawValue: "idle")
    public static let curious = Self(rawValue: "curious")
    public static let busy = Self(rawValue: "busy")
    public static let happy = Self(rawValue: "happy")
    public static let needsYou = Self(rawValue: "needs-you")
    public static let all: [Self] = [.idle, .curious, .busy, .happy, .needsYou]
}

public enum More: Codable, Equatable, Sendable {
    case string(String)
    case page(Page)

    public init(from decoder: any Decoder) throws {
        if let v = try? String(from: decoder) { self = .string(v) } else if let v = try? Page(from: decoder) { self = .page(v) } else { throw DecodingError.dataCorrupted(.init(codingPath: decoder.codingPath, debugDescription: "no More")) }
    }

    public func encode(to encoder: any Encoder) throws {
        switch self {
        case .string(let v): try v.encode(to: encoder)
        case .page(let v): try v.encode(to: encoder)
        }
    }
}

public struct Muted: Codable, Equatable, Sendable {
    public var tap: Tap?

    public init(tap: Tap? = nil) {
        self.tap = tap
    }
}

public struct Named: Codable, Equatable, Sendable {
    public var chart: ChartKind
    public var currency: String?
    public var empty: String?
    public var era: Era?
    public var format: ChartFormat?
    public var id: String?
    public var lang: String?
    public var move: Gesture?
    public var selected: String?
    public var series: [Series]
    public var show: Expr?
    public var tap: Tap?
    public var title: String
    public var x: [String]

    public init(chart: ChartKind, currency: String? = nil, empty: String? = nil, era: Era? = nil, format: ChartFormat? = nil, id: String? = nil, lang: String? = nil, move: Gesture? = nil, selected: String? = nil, series: [Series], show: Expr? = nil, tap: Tap? = nil, title: String, x: [String]) {
        self.chart = chart
        self.currency = currency
        self.empty = empty
        self.era = era
        self.format = format
        self.id = id
        self.lang = lang
        self.move = move
        self.selected = selected
        self.series = series
        self.show = show
        self.tap = tap
        self.title = title
        self.x = x
    }
}

public struct NamedDefault: Codable, Equatable, Sendable {
    public var label: String?
    public var value: FieldValue

    public init(label: String? = nil, value: FieldValue) {
        self.label = label
        self.value = value
    }
}

public struct NamedTool: Codable, Equatable, Sendable {
    public var icon: String?
    public var kind: MarkKind
    public var label: String?

    public init(icon: String? = nil, kind: MarkKind, label: String? = nil) {
        self.icon = icon
        self.kind = kind
        self.label = label
    }
}

public struct Nav: Codable, Equatable, Sendable {
    public var brand: NavLink?
    public var empty: String?
    public var footer: [NavFooter]?
    public var groups: [NavGroup]
    public var id: String?
    public var items: [NavCrumb]?
    public var label: String
    public var max_visible: UInt8?
    public var phone: NavPhone?
    public var pinned: Bool?
    public var show: Expr?
    public var variant: NavVariant?

    public init(brand: NavLink? = nil, empty: String? = nil, footer: [NavFooter]? = nil, groups: [NavGroup], id: String? = nil, items: [NavCrumb]? = nil, label: String, max_visible: UInt8? = nil, phone: NavPhone? = nil, pinned: Bool? = nil, show: Expr? = nil, variant: NavVariant? = nil) {
        self.brand = brand
        self.empty = empty
        self.footer = footer
        self.groups = groups
        self.id = id
        self.items = items
        self.label = label
        self.max_visible = max_visible
        self.phone = phone
        self.pinned = pinned
        self.show = show
        self.variant = variant
    }
}

public struct NavBadge: Codable, Equatable, Sendable {
    public var count: UInt64
    public var tone: Tone?

    public init(count: UInt64, tone: Tone? = nil) {
        self.count = count
        self.tone = tone
    }
}

public struct NavCrumb: Codable, Equatable, Sendable {
    public var icon: String?
    public var label: String
    public var tap: Tap?

    public init(icon: String? = nil, label: String, tap: Tap? = nil) {
        self.icon = icon
        self.label = label
        self.tap = tap
    }
}

public struct NavFooter: Codable, Equatable, Sendable {
    public var badge: NavBadge?
    public var current: Bool?
    public var href: String?
    public var icon: String?
    public var image: String?
    public var label: String
    public var menu: [Act]?

    public init(badge: NavBadge? = nil, current: Bool? = nil, href: String? = nil, icon: String? = nil, image: String? = nil, label: String, menu: [Act]? = nil) {
        self.badge = badge
        self.current = current
        self.href = href
        self.icon = icon
        self.image = image
        self.label = label
        self.menu = menu
    }
}

public struct NavGroup: Codable, Equatable, Sendable {
    public var links: [NavItem]
    public var title: String?
    public var wide: Bool?

    public init(links: [NavItem], title: String? = nil, wide: Bool? = nil) {
        self.links = links
        self.title = title
        self.wide = wide
    }
}

public struct NavItem: Codable, Equatable, Sendable {
    public var badge: NavBadge?
    public var children: [NavLink]?
    public var current: Bool?
    public var href: String?
    public var icon: String?
    public var image: String?
    public var label: String
    public var muted: Muted?
    public var open: Bool?

    public init(badge: NavBadge? = nil, children: [NavLink]? = nil, current: Bool? = nil, href: String? = nil, icon: String? = nil, image: String? = nil, label: String, muted: Muted? = nil, open: Bool? = nil) {
        self.badge = badge
        self.children = children
        self.current = current
        self.href = href
        self.icon = icon
        self.image = image
        self.label = label
        self.muted = muted
        self.open = open
    }
}

public struct NavLink: Codable, Equatable, Sendable {
    public var badge: NavBadge?
    public var current: Bool?
    public var href: String
    public var icon: String?
    public var image: String?
    public var label: String
    public var muted: Muted?

    public init(badge: NavBadge? = nil, current: Bool? = nil, href: String, icon: String? = nil, image: String? = nil, label: String, muted: Muted? = nil) {
        self.badge = badge
        self.current = current
        self.href = href
        self.icon = icon
        self.image = image
        self.label = label
        self.muted = muted
    }
}

public struct NavPhone: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let tabs = Self(rawValue: "tabs")
    public static let labelled = Self(rawValue: "labelled")
    public static let drawer = Self(rawValue: "drawer")
    public static let all: [Self] = [.tabs, .labelled, .drawer]
}

public struct NavVariant: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let side = Self(rawValue: "side")
    public static let bar = Self(rawValue: "bar")
    public static let trail = Self(rawValue: "trail")
    public static let all: [Self] = [.side, .bar, .trail]
}

public struct Node: Codable, Equatable, Sendable {
    public var chips: [String]?
    public var coat: String?
    public var id: String?
    public var label: String?
    public var limit: String?
    public var look: NodeLook?
    public var state: Tone?
    public var tap: Tap?
    public var value: String?

    public init(chips: [String]? = nil, coat: String? = nil, id: String? = nil, label: String? = nil, limit: String? = nil, look: NodeLook? = nil, state: Tone? = nil, tap: Tap? = nil, value: String? = nil) {
        self.chips = chips
        self.coat = coat
        self.id = id
        self.label = label
        self.limit = limit
        self.look = look
        self.state = state
        self.tap = tap
        self.value = value
    }
}

public struct NodeLook: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let ghost = Self(rawValue: "ghost")
    public static let dim = Self(rawValue: "dim")
    public static let all: [Self] = [.ghost, .dim]
}

public enum Nodes: Codable, Equatable, Sendable {
    case list([Node])
    case map([String: Node])

    public init(from decoder: any Decoder) throws {
        if let v = try? [Node](from: decoder) { self = .list(v) } else if let v = try? [String: Node](from: decoder) { self = .map(v) } else { throw DecodingError.dataCorrupted(.init(codingPath: decoder.codingPath, debugDescription: "no Nodes")) }
    }

    public func encode(to encoder: any Encoder) throws {
        switch self {
        case .list(let v): try v.encode(to: encoder)
        case .map(let v): try v.encode(to: encoder)
        }
    }
}

public struct NumberField: Codable, Equatable, Sendable {
    public var badge: Label?
    public var changed: Bool?
    public var checks: [Check]?
    public var `default`: FieldDefault?
    public var disabled: Bool?
    public var divider: Bool?
    public var doc: String?
    public var enabled: Expr?
    public var error: String?
    public var label: String?
    public var max: Double?
    public var min: Double?
    public var name: String
    public var open: Bool?
    public var placeholder: String?
    public var precision: UInt8?
    public var prefix: String?
    public var read_only: Bool?
    public var required: Bool?
    public var show: Expr?
    public var step: Double?
    public var suffix: String?
    public var value: Double?
    public var was: String?

    public init(badge: Label? = nil, changed: Bool? = nil, checks: [Check]? = nil, `default`: FieldDefault? = nil, disabled: Bool? = nil, divider: Bool? = nil, doc: String? = nil, enabled: Expr? = nil, error: String? = nil, label: String? = nil, max: Double? = nil, min: Double? = nil, name: String, open: Bool? = nil, placeholder: String? = nil, precision: UInt8? = nil, prefix: String? = nil, read_only: Bool? = nil, required: Bool? = nil, show: Expr? = nil, step: Double? = nil, suffix: String? = nil, value: Double? = nil, was: String? = nil) {
        self.badge = badge
        self.changed = changed
        self.checks = checks
        self.`default` = `default`
        self.disabled = disabled
        self.divider = divider
        self.doc = doc
        self.enabled = enabled
        self.error = error
        self.label = label
        self.max = max
        self.min = min
        self.name = name
        self.open = open
        self.placeholder = placeholder
        self.precision = precision
        self.prefix = prefix
        self.read_only = read_only
        self.required = required
        self.show = show
        self.step = step
        self.suffix = suffix
        self.value = value
        self.was = was
    }
}

public struct OldFrame: Codable, Equatable, Sendable {
    public var ops: [Op]
    public var seq: UInt64

    public init(ops: [Op], seq: UInt64) {
        self.ops = ops
        self.seq = seq
    }
}

public struct OpMerge: Codable, Equatable, Sendable {
    public var fields: [String: JSONValue]
    public var id: String

    public init(fields: [String: JSONValue], id: String) {
        self.fields = fields
        self.id = id
    }
}

public struct OpInsert: Codable, Equatable, Sendable {
    public var after: String?
    public var before: String?
    public var block: Child
    public var into: String

    public init(after: String? = nil, before: String? = nil, block: Child, into: String) {
        self.after = after
        self.before = before
        self.block = block
        self.into = into
    }
}

public struct OpMove: Codable, Equatable, Sendable {
    public var before: String?
    public var id: String
    public var into: String

    public init(before: String? = nil, id: String, into: String) {
        self.before = before
        self.id = id
        self.into = into
    }
}

public struct OpRemove: Codable, Equatable, Sendable {
    public var id: String

    public init(id: String) {
        self.id = id
    }
}

public struct OpReplace: Codable, Equatable, Sendable {
    public var block: Child
    public var id: String

    public init(block: Child, id: String) {
        self.block = block
        self.id = id
    }
}

public struct OpAppend: Codable, Equatable, Sendable {
    public var id: String
    public var keep: Int?
    public var parts: [Part]?
    public var text: String?

    public init(id: String, keep: Int? = nil, parts: [Part]? = nil, text: String? = nil) {
        self.id = id
        self.keep = keep
        self.parts = parts
        self.text = text
    }
}

public struct OpPoints: Codable, Equatable, Sendable {
    public var drop: Int?
    public var id: String
    public var series: String
    public var x: [Double]
    public var y: [Double]

    public init(drop: Int? = nil, id: String, series: String, x: [Double], y: [Double]) {
        self.drop = drop
        self.id = id
        self.series = series
        self.x = x
        self.y = y
    }
}

public struct OpBadge: Codable, Equatable, Sendable {
    public var count: UInt64

    public init(count: UInt64) {
        self.count = count
    }
}

public struct OpDot: Codable, Equatable, Sendable {
    public var on: Bool

    public init(on: Bool) {
        self.on = on
    }
}

public struct OpScreen: Codable, Equatable, Sendable {
    public var screen: Block

    public init(screen: Block) {
        self.screen = screen
    }
}

public indirect enum Op: Codable, Equatable, Sendable {
    case merge(OpMerge)
    case insert(OpInsert)
    case move(OpMove)
    case remove(OpRemove)
    case replace(OpReplace)
    case append(OpAppend)
    case points(OpPoints)
    case paint(Paint)
    case badge(OpBadge)
    case dot(OpDot)
    case screen(OpScreen)
    case unknown

    private enum Tag: String, CodingKey { case tag = "op" }

    public init(from decoder: any Decoder) throws {
        switch try decoder.container(keyedBy: Tag.self).decode(String.self, forKey: .tag) {
        case "merge": self = .merge(try OpMerge(from: decoder))
        case "insert": self = .insert(try OpInsert(from: decoder))
        case "move": self = .move(try OpMove(from: decoder))
        case "remove": self = .remove(try OpRemove(from: decoder))
        case "replace": self = .replace(try OpReplace(from: decoder))
        case "append": self = .append(try OpAppend(from: decoder))
        case "points": self = .points(try OpPoints(from: decoder))
        case "paint": self = .paint(try Paint(from: decoder))
        case "badge": self = .badge(try OpBadge(from: decoder))
        case "dot": self = .dot(try OpDot(from: decoder))
        case "screen": self = .screen(try OpScreen(from: decoder))
        default: self = .unknown
        }
    }

    public func encode(to encoder: any Encoder) throws {
        switch self {
        case .merge(let v): try v.encode(to: encoder); var c = encoder.container(keyedBy: Tag.self); try c.encode("merge", forKey: .tag)
        case .insert(let v): try v.encode(to: encoder); var c = encoder.container(keyedBy: Tag.self); try c.encode("insert", forKey: .tag)
        case .move(let v): try v.encode(to: encoder); var c = encoder.container(keyedBy: Tag.self); try c.encode("move", forKey: .tag)
        case .remove(let v): try v.encode(to: encoder); var c = encoder.container(keyedBy: Tag.self); try c.encode("remove", forKey: .tag)
        case .replace(let v): try v.encode(to: encoder); var c = encoder.container(keyedBy: Tag.self); try c.encode("replace", forKey: .tag)
        case .append(let v): try v.encode(to: encoder); var c = encoder.container(keyedBy: Tag.self); try c.encode("append", forKey: .tag)
        case .points(let v): try v.encode(to: encoder); var c = encoder.container(keyedBy: Tag.self); try c.encode("points", forKey: .tag)
        case .paint(let v): try v.encode(to: encoder); var c = encoder.container(keyedBy: Tag.self); try c.encode("paint", forKey: .tag)
        case .badge(let v): try v.encode(to: encoder); var c = encoder.container(keyedBy: Tag.self); try c.encode("badge", forKey: .tag)
        case .dot(let v): try v.encode(to: encoder); var c = encoder.container(keyedBy: Tag.self); try c.encode("dot", forKey: .tag)
        case .screen(let v): try v.encode(to: encoder); var c = encoder.container(keyedBy: Tag.self); try c.encode("screen", forKey: .tag)
        case .unknown: var c = encoder.container(keyedBy: Tag.self); try c.encode("unknown", forKey: .tag)
        }
    }
}

public struct Other: Codable, Equatable, Sendable {
    public var `for`: String?
    public var placeholder: String?

    public init(`for`: String? = nil, placeholder: String? = nil) {
        self.`for` = `for`
        self.placeholder = placeholder
    }
}

public struct OtherField: Codable, Equatable, Sendable {
    public var badge: Label?
    public var changed: Bool?
    public var checks: [Check]?
    public var `default`: FieldDefault?
    public var divider: Bool?
    public var doc: String?
    public var enabled: Expr?
    public var error: String?
    public var label: String?
    public var name: String
    public var open: Bool?
    public var show: Expr?
    public var type: String
    public var was: String?

    public init(badge: Label? = nil, changed: Bool? = nil, checks: [Check]? = nil, `default`: FieldDefault? = nil, divider: Bool? = nil, doc: String? = nil, enabled: Expr? = nil, error: String? = nil, label: String? = nil, name: String, open: Bool? = nil, show: Expr? = nil, type: String, was: String? = nil) {
        self.badge = badge
        self.changed = changed
        self.checks = checks
        self.`default` = `default`
        self.divider = divider
        self.doc = doc
        self.enabled = enabled
        self.error = error
        self.label = label
        self.name = name
        self.open = open
        self.show = show
        self.type = type
        self.was = was
    }
}

public struct Page: Codable, Equatable, Sendable {
    public var action: String
    public var cursor: String

    public init(action: String, cursor: String) {
        self.action = action
        self.cursor = cursor
    }
}

public struct PageImage: Codable, Equatable, Sendable {
    public var alt: String
    public var height: UInt32
    public var src: String
    public var width: UInt32

    public init(alt: String, height: UInt32, src: String, width: UInt32) {
        self.alt = alt
        self.height = height
        self.src = src
        self.width = width
    }
}

public struct Pages: Codable, Equatable, Sendable {
    public var fallback: Fallback?
    public var file: String?
    public var id: String?
    public var note: String?
    public var pages: [PageImage]
    public var show: Expr?
    public var title: String?

    public init(fallback: Fallback? = nil, file: String? = nil, id: String? = nil, note: String? = nil, pages: [PageImage], show: Expr? = nil, title: String? = nil) {
        self.fallback = fallback
        self.file = file
        self.id = id
        self.note = note
        self.pages = pages
        self.show = show
        self.title = title
    }
}

public struct Pagination: Codable, Equatable, Sendable {
    public var action: String?
    public var id: String?
    public var label: String?
    public var name: String?
    public var page: UInt32
    public var pages: UInt32?
    public var per_page: UInt32?
    public var show: Expr?
    public var sizes: [UInt32]?
    public var tap: Tap?
    public var total: UInt64?
    public var values: [String: JSONValue]?

    public init(action: String? = nil, id: String? = nil, label: String? = nil, name: String? = nil, page: UInt32, pages: UInt32? = nil, per_page: UInt32? = nil, show: Expr? = nil, sizes: [UInt32]? = nil, tap: Tap? = nil, total: UInt64? = nil, values: [String: JSONValue]? = nil) {
        self.action = action
        self.id = id
        self.label = label
        self.name = name
        self.page = page
        self.pages = pages
        self.per_page = per_page
        self.show = show
        self.sizes = sizes
        self.tap = tap
        self.total = total
        self.values = values
    }
}

public struct Paint: Codable, Equatable, Sendable {
    public var cursor: TermCursor?
    public var drop: Int?
    public var id: String
    public var rows: [PaintRow]?
    public var scrolled: [TermRow]?
    public var size: TermSize?

    public init(cursor: TermCursor? = nil, drop: Int? = nil, id: String, rows: [PaintRow]? = nil, scrolled: [TermRow]? = nil, size: TermSize? = nil) {
        self.cursor = cursor
        self.drop = drop
        self.id = id
        self.rows = rows
        self.scrolled = scrolled
        self.size = size
    }
}

public struct PaintRow: Codable, Equatable, Sendable {
    public var at: Int
    public var runs: [TermRun]

    public init(at: Int, runs: [TermRun]) {
        self.at = at
        self.runs = runs
    }
}

public struct PartHeading: Codable, Equatable, Sendable {
    public var level: UInt8
    public var spans: [Span]

    public init(level: UInt8, spans: [Span]) {
        self.level = level
        self.spans = spans
    }
}

public struct PartPara: Codable, Equatable, Sendable {
    public var spans: [Span]

    public init(spans: [Span]) {
        self.spans = spans
    }
}

public struct PartList: Codable, Equatable, Sendable {
    public var depth: UInt8?
    public var items: [[Span]]
    public var ordered: Bool
    public var start: UInt32?

    public init(depth: UInt8? = nil, items: [[Span]], ordered: Bool, start: UInt32? = nil) {
        self.depth = depth
        self.items = items
        self.ordered = ordered
        self.start = start
    }
}

public struct PartQuote: Codable, Equatable, Sendable {
    public var spans: [Span]

    public init(spans: [Span]) {
        self.spans = spans
    }
}

public struct PartCode: Codable, Equatable, Sendable {
    public var first: UInt32?
    public var fold: UInt32?
    public var highlight: [UInt32]?
    public var lang: String?
    public var line: String?
    public var mark: UInt32?
    public var text: String

    public init(first: UInt32? = nil, fold: UInt32? = nil, highlight: [UInt32]? = nil, lang: String? = nil, line: String? = nil, mark: UInt32? = nil, text: String) {
        self.first = first
        self.fold = fold
        self.highlight = highlight
        self.lang = lang
        self.line = line
        self.mark = mark
        self.text = text
    }
}

public struct PartRule: Codable, Equatable, Sendable {

    public init() {
    }
}

public struct PartTable: Codable, Equatable, Sendable {
    public var align: [CellAlign]?
    public var head: [[Span]]
    public var rows: [[[Span]]]

    public init(align: [CellAlign]? = nil, head: [[Span]], rows: [[[Span]]]) {
        self.align = align
        self.head = head
        self.rows = rows
    }
}

public indirect enum Part: Codable, Equatable, Sendable {
    case heading(PartHeading)
    case para(PartPara)
    case list(PartList)
    case quote(PartQuote)
    case code(PartCode)
    case rule(PartRule)
    case table(PartTable)
    case unknown

    private enum Tag: String, CodingKey { case tag = "part" }

    public init(from decoder: any Decoder) throws {
        switch try decoder.container(keyedBy: Tag.self).decode(String.self, forKey: .tag) {
        case "heading": self = .heading(try PartHeading(from: decoder))
        case "para": self = .para(try PartPara(from: decoder))
        case "list": self = .list(try PartList(from: decoder))
        case "quote": self = .quote(try PartQuote(from: decoder))
        case "code": self = .code(try PartCode(from: decoder))
        case "rule": self = .rule(try PartRule(from: decoder))
        case "table": self = .table(try PartTable(from: decoder))
        default: self = .unknown
        }
    }

    public func encode(to encoder: any Encoder) throws {
        switch self {
        case .heading(let v): try v.encode(to: encoder); var c = encoder.container(keyedBy: Tag.self); try c.encode("heading", forKey: .tag)
        case .para(let v): try v.encode(to: encoder); var c = encoder.container(keyedBy: Tag.self); try c.encode("para", forKey: .tag)
        case .list(let v): try v.encode(to: encoder); var c = encoder.container(keyedBy: Tag.self); try c.encode("list", forKey: .tag)
        case .quote(let v): try v.encode(to: encoder); var c = encoder.container(keyedBy: Tag.self); try c.encode("quote", forKey: .tag)
        case .code(let v): try v.encode(to: encoder); var c = encoder.container(keyedBy: Tag.self); try c.encode("code", forKey: .tag)
        case .rule(let v): try v.encode(to: encoder); var c = encoder.container(keyedBy: Tag.self); try c.encode("rule", forKey: .tag)
        case .table(let v): try v.encode(to: encoder); var c = encoder.container(keyedBy: Tag.self); try c.encode("table", forKey: .tag)
        case .unknown: var c = encoder.container(keyedBy: Tag.self); try c.encode("unknown", forKey: .tag)
        }
    }
}

public struct Pattern: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let filled = Self(rawValue: "filled")
    public static let email = Self(rawValue: "email")
    public static let url = Self(rawValue: "url")
    public static let number = Self(rawValue: "number")
    public static let all: [Self] = [.filled, .email, .url, .number]
}

public struct Peak: Codable, Equatable, Sendable {
    public var label: String
    public var y: Double

    public init(label: String, y: Double) {
        self.label = label
        self.y = y
    }
}

public struct Pending: Codable, Equatable, Sendable {
    public var count: String
    public var discard: Tap
    public var review: Tap
    public var text: String

    public init(count: String, discard: Tap, review: Tap, text: String) {
        self.count = count
        self.discard = discard
        self.review = review
        self.text = text
    }
}

public struct Person: Codable, Equatable, Sendable {
    public var arriving: Bool?
    public var image: String?
    public var mood: Mood?
    public var name: String

    public init(arriving: Bool? = nil, image: String? = nil, mood: Mood? = nil, name: String) {
        self.arriving = arriving
        self.image = image
        self.mood = mood
        self.name = name
    }
}

public struct PhonePart: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let title = Self(rawValue: "title")
    public static let tag = Self(rawValue: "tag")
    public static let value = Self(rawValue: "value")
    public static let meta = Self(rawValue: "meta")
    public static let hide = Self(rawValue: "hide")
    public static let all: [Self] = [.title, .tag, .value, .meta, .hide]
}

public struct PickOption: Codable, Equatable, Sendable {
    public var label: String
    public var value: String

    public init(label: String, value: String) {
        self.label = label
        self.value = value
    }
}

public enum Picked: Codable, Equatable, Sendable {
    case string(String)
    case list([String])

    public init(from decoder: any Decoder) throws {
        if let v = try? String(from: decoder) { self = .string(v) } else if let v = try? [String](from: decoder) { self = .list(v) } else { throw DecodingError.dataCorrupted(.init(codingPath: decoder.codingPath, debugDescription: "no Picked")) }
    }

    public func encode(to encoder: any Encoder) throws {
        switch self {
        case .string(let v): try v.encode(to: encoder)
        case .list(let v): try v.encode(to: encoder)
        }
    }
}

public struct PickerField: Codable, Equatable, Sendable {
    public var `as`: PickerLook?
    public var badge: Label?
    public var changed: Bool?
    public var checks: [Check]?
    public var clear: Bool?
    public var create: Bool?
    public var `default`: FieldDefault?
    public var divider: Bool?
    public var doc: String?
    public var enabled: Expr?
    public var error: String?
    public var label: String?
    public var multi: Bool?
    public var name: String
    public var open: Bool?
    public var options: [String]?
    public var query: String?
    public var search: Bool?
    public var show: Expr?
    public var value: FieldValue?
    public var values: [String]?
    public var was: String?

    public init(`as`: PickerLook? = nil, badge: Label? = nil, changed: Bool? = nil, checks: [Check]? = nil, clear: Bool? = nil, create: Bool? = nil, `default`: FieldDefault? = nil, divider: Bool? = nil, doc: String? = nil, enabled: Expr? = nil, error: String? = nil, label: String? = nil, multi: Bool? = nil, name: String, open: Bool? = nil, options: [String]? = nil, query: String? = nil, search: Bool? = nil, show: Expr? = nil, value: FieldValue? = nil, values: [String]? = nil, was: String? = nil) {
        self.`as` = `as`
        self.badge = badge
        self.changed = changed
        self.checks = checks
        self.clear = clear
        self.create = create
        self.`default` = `default`
        self.divider = divider
        self.doc = doc
        self.enabled = enabled
        self.error = error
        self.label = label
        self.multi = multi
        self.name = name
        self.open = open
        self.options = options
        self.query = query
        self.search = search
        self.show = show
        self.value = value
        self.values = values
        self.was = was
    }
}

public struct PickerLook: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let dropdown = Self(rawValue: "dropdown")
    public static let segmented = Self(rawValue: "segmented")
    public static let all: [Self] = [.dropdown, .segmented]
}

public struct Plan: Codable, Equatable, Sendable {
    public var banner: String?
    public var out: String
    public var runs: [PlanRun]
    public var theme: PlanTheme?

    public init(banner: String? = nil, out: String, runs: [PlanRun], theme: PlanTheme? = nil) {
        self.banner = banner
        self.out = out
        self.runs = runs
        self.theme = theme
    }
}

public struct PlanClock: Codable, Equatable, Sendable {
    public var elapsed: UInt64?
    public var now: String

    public init(elapsed: UInt64? = nil, now: String) {
        self.elapsed = elapsed
        self.now = now
    }
}

public struct PlanRun: Codable, Equatable, Sendable {
    public var clock: PlanClock?
    public var css: [String]
    public var kinds: [String]
    public var media: [String]?
    public var name: String
    public var probes: Bool
    public var scheme: PlanScheme?
    public var screen: String
    public var scripts: [String]
    public var size: String
    public var steps: [Step]

    public init(clock: PlanClock? = nil, css: [String], kinds: [String], media: [String]? = nil, name: String, probes: Bool, scheme: PlanScheme? = nil, screen: String, scripts: [String], size: String, steps: [Step]) {
        self.clock = clock
        self.css = css
        self.kinds = kinds
        self.media = media
        self.name = name
        self.probes = probes
        self.scheme = scheme
        self.screen = screen
        self.scripts = scripts
        self.size = size
        self.steps = steps
    }
}

public struct PlanScheme: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let light = Self(rawValue: "light")
    public static let dark = Self(rawValue: "dark")
    public static let all: [Self] = [.light, .dark]
}

public struct PlanTheme: Codable, Equatable, Sendable {
    public var css: String
    public var json: String

    public init(css: String, json: String) {
        self.css = css
        self.json = json
    }
}

public struct Plot: Codable, Equatable, Sendable {
    public var empty: String?
    public var id: String?
    public var peak: Peak?
    public var series: [Trace]
    public var show: Expr?
    public var target: Target?
    public var title: String
    public var window: Double?
    public var x: PlotAxis?
    public var y: PlotAxis?

    public init(empty: String? = nil, id: String? = nil, peak: Peak? = nil, series: [Trace], show: Expr? = nil, target: Target? = nil, title: String, window: Double? = nil, x: PlotAxis? = nil, y: PlotAxis? = nil) {
        self.empty = empty
        self.id = id
        self.peak = peak
        self.series = series
        self.show = show
        self.target = target
        self.title = title
        self.window = window
        self.x = x
        self.y = y
    }
}

public struct PlotAxis: Codable, Equatable, Sendable {
    public var label: String?
    public var max: Double?
    public var min: Double?
    public var scale: AxisScale?
    public var unit: String?

    public init(label: String? = nil, max: Double? = nil, min: Double? = nil, scale: AxisScale? = nil, unit: String? = nil) {
        self.label = label
        self.max = max
        self.min = min
        self.scale = scale
        self.unit = unit
    }
}

public struct PlotBox: Codable, Equatable, Sendable {
    public var max: Double
    public var median: Double
    public var min: Double
    public var name: String
    public var outliers: [Double]?
    public var q1: Double
    public var q3: Double
    public var tone: Tone?

    public init(max: Double, median: Double, min: Double, name: String, outliers: [Double]? = nil, q1: Double, q3: Double, tone: Tone? = nil) {
        self.max = max
        self.median = median
        self.min = min
        self.name = name
        self.outliers = outliers
        self.q1 = q1
        self.q3 = q3
        self.tone = tone
    }
}

public struct PointMove: Codable, Equatable, Sendable {
    public var at: String
    public var series: String
    public var y: Double

    public init(at: String, series: String, y: Double) {
        self.at = at
        self.series = series
        self.y = y
    }
}

public struct Popover: Codable, Equatable, Sendable {
    public var items: [Label]
    public var title: String?

    public init(items: [Label], title: String? = nil) {
        self.items = items
        self.title = title
    }
}

public struct ProseKnobs: Codable, Equatable, Sendable {
    public var flow: Double?
    public var leading: Double?
    public var preset: ProsePreset?
    public var size: Double?

    public init(flow: Double? = nil, leading: Double? = nil, preset: ProsePreset? = nil, size: Double? = nil) {
        self.flow = flow
        self.leading = leading
        self.preset = preset
        self.size = size
    }
}

public struct ProsePreset: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let compact = Self(rawValue: "compact")
    public static let body = Self(rawValue: "body")
    public static let doc = Self(rawValue: "doc")
    public static let all: [Self] = [.compact, .body, .doc]
}

public enum ProseRhythm: Codable, Equatable, Sendable {
    case prosePreset(ProsePreset)
    case proseKnobs(ProseKnobs)

    public init(from decoder: any Decoder) throws {
        if let v = try? ProsePreset(from: decoder) { self = .prosePreset(v) } else if let v = try? ProseKnobs(from: decoder) { self = .proseKnobs(v) } else { throw DecodingError.dataCorrupted(.init(codingPath: decoder.codingPath, debugDescription: "no ProseRhythm")) }
    }

    public func encode(to encoder: any Encoder) throws {
        switch self {
        case .prosePreset(let v): try v.encode(to: encoder)
        case .proseKnobs(let v): try v.encode(to: encoder)
        }
    }
}

public struct Queued: Codable, Equatable, Sendable {
    public var q: UInt64
    public var text: String

    public init(q: UInt64, text: String) {
        self.q = q
        self.text = text
    }
}

public struct Reaction: Codable, Equatable, Sendable {
    public var count: UInt64
    public var emoji: String
    public var mine: Bool?

    public init(count: UInt64, emoji: String, mine: Bool? = nil) {
        self.count = count
        self.emoji = emoji
        self.mine = mine
    }
}

public struct Removal: Codable, Equatable, Sendable {
    public var action: String
    public var confirm: Confirm?
    public var enabled: Expr?
    public var kinds: [MarkKind]?
    public var name: String

    public init(action: String, confirm: Confirm? = nil, enabled: Expr? = nil, kinds: [MarkKind]? = nil, name: String) {
        self.action = action
        self.confirm = confirm
        self.enabled = enabled
        self.kinds = kinds
        self.name = name
    }
}

public struct Report: Codable, Equatable, Sendable {
    public var dropped: [String]
    public var sent: [Action]
    public var shots: [String]
    public var timings: Timings
    public var worn: [String: [String]]?

    public init(dropped: [String], sent: [Action], shots: [String], timings: Timings, worn: [String: [String]]? = nil) {
        self.dropped = dropped
        self.sent = sent
        self.shots = shots
        self.timings = timings
        self.worn = worn
    }
}

public struct RichEmpty: Codable, Equatable, Sendable {
    public var action: Act?
    public var detail: String?
    public var icon: String?
    public var title: String
    public var tone: Tone?

    public init(action: Act? = nil, detail: String? = nil, icon: String? = nil, title: String, tone: Tone? = nil) {
        self.action = action
        self.detail = detail
        self.icon = icon
        self.title = title
        self.tone = tone
    }
}

public struct Role: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let agent = Self(rawValue: "agent")
    public static let owner = Self(rawValue: "owner")
    public static let system = Self(rawValue: "system")
    public static let all: [Self] = [.agent, .owner, .system]
}

public struct Round: Codable, Equatable, Sendable {
    public var blocks: [Block]?
    public var id: String
    public var lane: RoundLane?
    public var links: [Link]?
    public var name: String
    public var since: String?
    public var state: LaneState
    public var summary: String?
    public var tap: Tap?

    public init(blocks: [Block]? = nil, id: String, lane: RoundLane? = nil, links: [Link]? = nil, name: String, since: String? = nil, state: LaneState, summary: String? = nil, tap: Tap? = nil) {
        self.blocks = blocks
        self.id = id
        self.lane = lane
        self.links = links
        self.name = name
        self.since = since
        self.state = state
        self.summary = summary
        self.tap = tap
    }
}

public struct RoundLane: Codable, Equatable, Sendable {
    public var harness: String?
    public var host: String?
    public var lines: [String]?
    public var model: String?
    public var name: String?

    public init(harness: String? = nil, host: String? = nil, lines: [String]? = nil, model: String? = nil, name: String? = nil) {
        self.harness = harness
        self.host = host
        self.lines = lines
        self.model = model
        self.name = name
    }
}

public struct Row: Codable, Equatable, Sendable {
    public var accessory: Accessory?
    public var actor: RowActor?
    public var badge: Label?
    public var badges: [Chip]?
    public var bar: Bar?
    public var body: String?
    public var button: Act?
    public var buttons: [Act]?
    public var buttons_joined: Bool?
    public var cells: [Block]?
    public var changed: Bool?
    public var current: Bool?
    public var detail: [Block]?
    public var detail_label: String?
    public var figure: Figure?
    public var handle: Bool?
    public var icon: String?
    public var id: String?
    public var indent: UInt8?
    public var key: String?
    public var lifted: Bool?
    public var menu: [Act]?
    public var meta: [Toned]?
    public var muted: Muted?
    public var open: Bool?
    public var peek: [Block]?
    public var rail: RowRail?
    public var rounds: [Round]?
    public var show: Expr?
    public var sticky: Bool?
    public var style: RowStyle?
    public var subtitle: Toned?
    public var swipe: [Act]?
    public var tap: Tap?
    public var tick: RowTick?
    public var time: Shown?
    public var title: String?
    public var tone: Tone?
    public var unread: Bool?
    public var value: Shown?

    public init(accessory: Accessory? = nil, actor: RowActor? = nil, badge: Label? = nil, badges: [Chip]? = nil, bar: Bar? = nil, body: String? = nil, button: Act? = nil, buttons: [Act]? = nil, buttons_joined: Bool? = nil, cells: [Block]? = nil, changed: Bool? = nil, current: Bool? = nil, detail: [Block]? = nil, detail_label: String? = nil, figure: Figure? = nil, handle: Bool? = nil, icon: String? = nil, id: String? = nil, indent: UInt8? = nil, key: String? = nil, lifted: Bool? = nil, menu: [Act]? = nil, meta: [Toned]? = nil, muted: Muted? = nil, open: Bool? = nil, peek: [Block]? = nil, rail: RowRail? = nil, rounds: [Round]? = nil, show: Expr? = nil, sticky: Bool? = nil, style: RowStyle? = nil, subtitle: Toned? = nil, swipe: [Act]? = nil, tap: Tap? = nil, tick: RowTick? = nil, time: Shown? = nil, title: String? = nil, tone: Tone? = nil, unread: Bool? = nil, value: Shown? = nil) {
        self.accessory = accessory
        self.actor = actor
        self.badge = badge
        self.badges = badges
        self.bar = bar
        self.body = body
        self.button = button
        self.buttons = buttons
        self.buttons_joined = buttons_joined
        self.cells = cells
        self.changed = changed
        self.current = current
        self.detail = detail
        self.detail_label = detail_label
        self.figure = figure
        self.handle = handle
        self.icon = icon
        self.id = id
        self.indent = indent
        self.key = key
        self.lifted = lifted
        self.menu = menu
        self.meta = meta
        self.muted = muted
        self.open = open
        self.peek = peek
        self.rail = rail
        self.rounds = rounds
        self.show = show
        self.sticky = sticky
        self.style = style
        self.subtitle = subtitle
        self.swipe = swipe
        self.tap = tap
        self.tick = tick
        self.time = time
        self.title = title
        self.tone = tone
        self.unread = unread
        self.value = value
    }
}

public struct RowActor: Codable, Equatable, Sendable {
    public var avatar: String?
    public var icon: String?
    public var name: String

    public init(avatar: String? = nil, icon: String? = nil, name: String) {
        self.avatar = avatar
        self.icon = icon
        self.name = name
    }
}

public struct RowDetail: Codable, Equatable, Sendable {
    public var blocks: [Block]
    public var column: String?
    public var open: Bool?

    public init(blocks: [Block], column: String? = nil, open: Bool? = nil) {
        self.blocks = blocks
        self.column = column
        self.open = open
    }
}

public struct RowError: Codable, Equatable, Sendable {
    public var message: String?
    public var name: String?
    public var row: String?
    public var tone: RowTone?

    public init(message: String? = nil, name: String? = nil, row: String? = nil, tone: RowTone? = nil) {
        self.message = message
        self.name = name
        self.row = row
        self.tone = tone
    }
}

public struct RowRail: Codable, Equatable, Sendable {
    public var label: String
    public var sub: String?

    public init(label: String, sub: String? = nil) {
        self.label = label
        self.sub = sub
    }
}

public struct RowStyle: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let link = Self(rawValue: "link")
    public static let destructive = Self(rawValue: "destructive")
    public static let all: [Self] = [.link, .destructive]
}

public struct RowTick: Codable, Equatable, Sendable {
    public var action: String?
    public var checked: Bool?
    public var disabled: Bool?
    public var values: [String: JSONValue]?

    public init(action: String? = nil, checked: Bool? = nil, disabled: Bool? = nil, values: [String: JSONValue]? = nil) {
        self.action = action
        self.checked = checked
        self.disabled = disabled
        self.values = values
    }
}

public struct RowTone: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let bad = Self(rawValue: "bad")
    public static let warn = Self(rawValue: "warn")
    public static let all: [Self] = [.bad, .warn]
}

public struct Run: Codable, Equatable, Sendable {
    public var action: String
    public var command: String
    public var dir: String?
    public var id: String?
    public var settled: Settled?
    public var sha: String
    public var show: Expr?
    public var touches: String?
    public var until: String?

    public init(action: String, command: String, dir: String? = nil, id: String? = nil, settled: Settled? = nil, sha: String, show: Expr? = nil, touches: String? = nil, until: String? = nil) {
        self.action = action
        self.command = command
        self.dir = dir
        self.id = id
        self.settled = settled
        self.sha = sha
        self.show = show
        self.touches = touches
        self.until = until
    }
}

public struct SaveState: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let saved = Self(rawValue: "saved")
    public static let dirty = Self(rawValue: "dirty")
    public static let saving = Self(rawValue: "saving")
    public static let conflict = Self(rawValue: "conflict")
    public static let all: [Self] = [.saved, .dirty, .saving, .conflict]
}

public struct ScanField: Codable, Equatable, Sendable {
    public var badge: Label?
    public var changed: Bool?
    public var checks: [Check]?
    public var `default`: FieldDefault?
    public var divider: Bool?
    public var doc: String?
    public var enabled: Expr?
    public var error: String?
    public var file: FileRef?
    public var label: String?
    public var max: UInt32?
    public var name: String
    public var open: Bool?
    public var show: Expr?
    public var was: String?

    public init(badge: Label? = nil, changed: Bool? = nil, checks: [Check]? = nil, `default`: FieldDefault? = nil, divider: Bool? = nil, doc: String? = nil, enabled: Expr? = nil, error: String? = nil, file: FileRef? = nil, label: String? = nil, max: UInt32? = nil, name: String, open: Bool? = nil, show: Expr? = nil, was: String? = nil) {
        self.badge = badge
        self.changed = changed
        self.checks = checks
        self.`default` = `default`
        self.divider = divider
        self.doc = doc
        self.enabled = enabled
        self.error = error
        self.file = file
        self.label = label
        self.max = max
        self.name = name
        self.open = open
        self.show = show
        self.was = was
    }
}

public struct Scene: Codable, Equatable, Sendable {
    public var id: String?
    public var label: String?
    public var lanes: [Lane]?
    public var load: Load?
    public var repos: [SceneRepo]?
    public var show: Expr?
    public var weather: Weather?

    public init(id: String? = nil, label: String? = nil, lanes: [Lane]? = nil, load: Load? = nil, repos: [SceneRepo]? = nil, show: Expr? = nil, weather: Weather? = nil) {
        self.id = id
        self.label = label
        self.lanes = lanes
        self.load = load
        self.repos = repos
        self.show = show
        self.weather = weather
    }
}

public struct SceneRepo: Codable, Equatable, Sendable {
    public var blocks: [Band]
    public var color: String?
    public var id: String
    public var subtitle: String?
    public var title: String

    public init(blocks: [Band], color: String? = nil, id: String, subtitle: String? = nil, title: String) {
        self.blocks = blocks
        self.color = color
        self.id = id
        self.subtitle = subtitle
        self.title = title
    }
}

public struct SceneRow: Codable, Equatable, Sendable {
    public var blocked_by: UInt64?
    public var figure: Figure?
    public var host: String?
    public var id: String
    public var needs: UInt64?
    public var subtitle: String?
    public var tap: Tap?
    public var title: String
    public var tone: Tone?
    public var value: String?

    public init(blocked_by: UInt64? = nil, figure: Figure? = nil, host: String? = nil, id: String, needs: UInt64? = nil, subtitle: String? = nil, tap: Tap? = nil, title: String, tone: Tone? = nil, value: String? = nil) {
        self.blocked_by = blocked_by
        self.figure = figure
        self.host = host
        self.id = id
        self.needs = needs
        self.subtitle = subtitle
        self.tap = tap
        self.title = title
        self.tone = tone
        self.value = value
    }
}

public struct Screen: Codable, Equatable, Sendable {
    public var actions: [Act]?
    public var aside: String?
    public var at: String?
    public var back: String?
    public var badge: UInt64?
    public var bar: Bool?
    public var blocks: [Block]?
    public var call: ScreenCall?
    public var chrome: ScreenChrome?
    public var done: Submit?
    public var figure: Figure?
    public var focus: Bool?
    public var follow: Bool?
    public var footer: ScreenFooter?
    public var header: ScreenHeader?
    public var id: String?
    public var large: Bool?
    public var locale: Locale?
    public var main_tab: String?
    public var mark: String?
    public var narrow: Bool?
    public var pending: Pending?
    public var personas: [[String: JSONValue]]?
    public var pill: ScreenPill?
    public var refresh: Bool?
    public var search: ScreenSearch?
    public var show: Expr?
    public var side_stack: Bool?
    public var sites: UInt64?
    public var source: String?
    public var state: [String: Lit]?
    public var status: Label?
    public var stream: String?
    public var threads: [[String: JSONValue]]?
    public var title: String?
    public var toggle: ScreenToggle?
    public var trail: [String]?
    public var url: String?
    public var width: ScreenWidth?

    public init(actions: [Act]? = nil, aside: String? = nil, at: String? = nil, back: String? = nil, badge: UInt64? = nil, bar: Bool? = nil, blocks: [Block]? = nil, call: ScreenCall? = nil, chrome: ScreenChrome? = nil, done: Submit? = nil, figure: Figure? = nil, focus: Bool? = nil, follow: Bool? = nil, footer: ScreenFooter? = nil, header: ScreenHeader? = nil, id: String? = nil, large: Bool? = nil, locale: Locale? = nil, main_tab: String? = nil, mark: String? = nil, narrow: Bool? = nil, pending: Pending? = nil, personas: [[String: JSONValue]]? = nil, pill: ScreenPill? = nil, refresh: Bool? = nil, search: ScreenSearch? = nil, show: Expr? = nil, side_stack: Bool? = nil, sites: UInt64? = nil, source: String? = nil, state: [String: Lit]? = nil, status: Label? = nil, stream: String? = nil, threads: [[String: JSONValue]]? = nil, title: String? = nil, toggle: ScreenToggle? = nil, trail: [String]? = nil, url: String? = nil, width: ScreenWidth? = nil) {
        self.actions = actions
        self.aside = aside
        self.at = at
        self.back = back
        self.badge = badge
        self.bar = bar
        self.blocks = blocks
        self.call = call
        self.chrome = chrome
        self.done = done
        self.figure = figure
        self.focus = focus
        self.follow = follow
        self.footer = footer
        self.header = header
        self.id = id
        self.large = large
        self.locale = locale
        self.main_tab = main_tab
        self.mark = mark
        self.narrow = narrow
        self.pending = pending
        self.personas = personas
        self.pill = pill
        self.refresh = refresh
        self.search = search
        self.show = show
        self.side_stack = side_stack
        self.sites = sites
        self.source = source
        self.state = state
        self.status = status
        self.stream = stream
        self.threads = threads
        self.title = title
        self.toggle = toggle
        self.trail = trail
        self.url = url
        self.width = width
    }
}

public struct ScreenCall: Codable, Equatable, Sendable {
    public var avatar: String?
    public var end: Act
    public var since: UInt64
    public var tap: Act
    public var title: String

    public init(avatar: String? = nil, end: Act, since: UInt64, tap: Act, title: String) {
        self.avatar = avatar
        self.end = end
        self.since = since
        self.tap = tap
        self.title = title
    }
}

public struct ScreenChrome: Codable, Equatable, Sendable {
    public var corner: Act?
    public var search: SearchField?

    public init(corner: Act? = nil, search: SearchField? = nil) {
        self.corner = corner
        self.search = search
    }
}

public struct ScreenFooter: Codable, Equatable, Sendable {
    public var actions: [Act]?
    public var primary: Act?
    public var subtitle: String?
    public var title: String?

    public init(actions: [Act]? = nil, primary: Act? = nil, subtitle: String? = nil, title: String? = nil) {
        self.actions = actions
        self.primary = primary
        self.subtitle = subtitle
        self.title = title
    }
}

public struct ScreenHeader: Codable, Equatable, Sendable {
    public var figures: [Figure]?
    public var look: HeaderLook?

    public init(figures: [Figure]? = nil, look: HeaderLook? = nil) {
        self.figures = figures
        self.look = look
    }
}

public struct ScreenPill: Codable, Equatable, Sendable {
    public var avatars: [String]?
    public var open: Bool?
    public var title: String

    public init(avatars: [String]? = nil, open: Bool? = nil, title: String) {
        self.avatars = avatars
        self.open = open
        self.title = title
    }
}

public struct ScreenSearch: Codable, Equatable, Sendable {
    public var action: String
    public var placeholder: String?
    public var results: [Block]?
    public var value: String?

    public init(action: String, placeholder: String? = nil, results: [Block]? = nil, value: String? = nil) {
        self.action = action
        self.placeholder = placeholder
        self.results = results
        self.value = value
    }
}

public struct ScreenToggle: Codable, Equatable, Sendable {
    public var action: String
    public var off: String
    public var on: String
    public var pressed: Bool?
    public var tone: Tone?

    public init(action: String, off: String, on: String, pressed: Bool? = nil, tone: Tone? = nil) {
        self.action = action
        self.off = off
        self.on = on
        self.pressed = pressed
        self.tone = tone
    }
}

public struct ScreenWidth: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let narrow = Self(rawValue: "narrow")
    public static let medium = Self(rawValue: "medium")
    public static let wide = Self(rawValue: "wide")
    public static let all: [Self] = [.narrow, .medium, .wide]
}

public struct SearchField: Codable, Equatable, Sendable {
    public var badge: Label?
    public var changed: Bool?
    public var checks: [Check]?
    public var `default`: FieldDefault?
    public var divider: Bool?
    public var doc: String?
    public var enabled: Expr?
    public var error: String?
    public var filters: String?
    public var label: String?
    public var name: String
    public var open: Bool?
    public var placeholder: String?
    public var prefix: Affix?
    public var show: Expr?
    public var suffix: Affix?
    public var value: String?
    public var was: String?

    public init(badge: Label? = nil, changed: Bool? = nil, checks: [Check]? = nil, `default`: FieldDefault? = nil, divider: Bool? = nil, doc: String? = nil, enabled: Expr? = nil, error: String? = nil, filters: String? = nil, label: String? = nil, name: String, open: Bool? = nil, placeholder: String? = nil, prefix: Affix? = nil, show: Expr? = nil, suffix: Affix? = nil, value: String? = nil, was: String? = nil) {
        self.badge = badge
        self.changed = changed
        self.checks = checks
        self.`default` = `default`
        self.divider = divider
        self.doc = doc
        self.enabled = enabled
        self.error = error
        self.filters = filters
        self.label = label
        self.name = name
        self.open = open
        self.placeholder = placeholder
        self.prefix = prefix
        self.show = show
        self.suffix = suffix
        self.value = value
        self.was = was
    }
}

public struct Secret: Codable, Equatable, Sendable {
    public var action: String
    public var id: String?
    public var label: String?
    public var name: String
    public var placeholder: String?
    public var set: Bool?
    public var settled: Settled?
    public var show: Expr?
    public var values: [String: JSONValue]?

    public init(action: String, id: String? = nil, label: String? = nil, name: String, placeholder: String? = nil, set: Bool? = nil, settled: Settled? = nil, show: Expr? = nil, values: [String: JSONValue]? = nil) {
        self.action = action
        self.id = id
        self.label = label
        self.name = name
        self.placeholder = placeholder
        self.set = set
        self.settled = settled
        self.show = show
        self.values = values
    }
}

public struct SecretField: Codable, Equatable, Sendable {
    public var badge: Label?
    public var changed: Bool?
    public var checks: [Check]?
    public var `default`: FieldDefault?
    public var divider: Bool?
    public var doc: String?
    public var enabled: Expr?
    public var error: String?
    public var label: String?
    public var name: String
    public var open: Bool?
    public var placeholder: String?
    public var prefix: Affix?
    public var reveal: Bool?
    public var set: Bool?
    public var show: Expr?
    public var suffix: Affix?
    public var value: String?
    public var was: String?

    public init(badge: Label? = nil, changed: Bool? = nil, checks: [Check]? = nil, `default`: FieldDefault? = nil, divider: Bool? = nil, doc: String? = nil, enabled: Expr? = nil, error: String? = nil, label: String? = nil, name: String, open: Bool? = nil, placeholder: String? = nil, prefix: Affix? = nil, reveal: Bool? = nil, set: Bool? = nil, show: Expr? = nil, suffix: Affix? = nil, value: String? = nil, was: String? = nil) {
        self.badge = badge
        self.changed = changed
        self.checks = checks
        self.`default` = `default`
        self.divider = divider
        self.doc = doc
        self.enabled = enabled
        self.error = error
        self.label = label
        self.name = name
        self.open = open
        self.placeholder = placeholder
        self.prefix = prefix
        self.reveal = reveal
        self.set = set
        self.show = show
        self.suffix = suffix
        self.value = value
        self.was = was
    }
}

public struct Section: Codable, Equatable, Sendable {
    public var anchor: SectionAnchor?
    public var backdrop: BackdropLayer?
    public var bar: [Act]?
    public var blocks: [Block]
    public var column: SectionColumn?
    public var columns: SectionColumns?
    public var drawer: String?
    public var first: Bool?
    public var fold: SectionFold?
    public var foot: SectionFoot?
    public var footer: String?
    public var frame: SectionFrame?
    public var header: String?
    public var id: String?
    public var look: SectionLook?
    public var move: Gesture?
    public var pane: String?
    public var show: Expr?
    public var side: SectionSide?
    public var stretch: Gesture?
    public var tab: String?

    public init(anchor: SectionAnchor? = nil, backdrop: BackdropLayer? = nil, bar: [Act]? = nil, blocks: [Block], column: SectionColumn? = nil, columns: SectionColumns? = nil, drawer: String? = nil, first: Bool? = nil, fold: SectionFold? = nil, foot: SectionFoot? = nil, footer: String? = nil, frame: SectionFrame? = nil, header: String? = nil, id: String? = nil, look: SectionLook? = nil, move: Gesture? = nil, pane: String? = nil, show: Expr? = nil, side: SectionSide? = nil, stretch: Gesture? = nil, tab: String? = nil) {
        self.anchor = anchor
        self.backdrop = backdrop
        self.bar = bar
        self.blocks = blocks
        self.column = column
        self.columns = columns
        self.drawer = drawer
        self.first = first
        self.fold = fold
        self.foot = foot
        self.footer = footer
        self.frame = frame
        self.header = header
        self.id = id
        self.look = look
        self.move = move
        self.pane = pane
        self.show = show
        self.side = side
        self.stretch = stretch
        self.tab = tab
    }
}

public struct SectionAnchor: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let start = Self(rawValue: "start")
    public static let end = Self(rawValue: "end")
    public static let all: [Self] = [.start, .end]
}

public struct SectionColumn: Codable, Equatable, Sendable {
    public var fill: UInt32?
    public var max: UInt32?
    public var min: UInt32?
    public var width: UInt32?

    public init(fill: UInt32? = nil, max: UInt32? = nil, min: UInt32? = nil, width: UInt32? = nil) {
        self.fill = fill
        self.max = max
        self.min = min
        self.width = width
    }
}

public enum SectionColumns: Codable, Equatable, Sendable {
    case bool(Bool)
    case sectionPhone(SectionPhone)

    public init(from decoder: any Decoder) throws {
        if let v = try? Bool(from: decoder) { self = .bool(v) } else if let v = try? SectionPhone(from: decoder) { self = .sectionPhone(v) } else { throw DecodingError.dataCorrupted(.init(codingPath: decoder.codingPath, debugDescription: "no SectionColumns")) }
    }

    public func encode(to encoder: any Encoder) throws {
        switch self {
        case .bool(let v): try v.encode(to: encoder)
        case .sectionPhone(let v): try v.encode(to: encoder)
        }
    }
}

public struct SectionEdge: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let end = Self(rawValue: "end")
    public static let start = Self(rawValue: "start")
    public static let all: [Self] = [.end, .start]
}

public struct SectionFold: Codable, Equatable, Sendable {
    public var open: Bool

    public init(open: Bool) {
        self.open = open
    }
}

public struct SectionFoot: Codable, Equatable, Sendable {
    public var profile: Act
    public var quick: Act

    public init(profile: Act, quick: Act) {
        self.profile = profile
        self.quick = quick
    }
}

public struct SectionFrame: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let inset = Self(rawValue: "inset")
    public static let window = Self(rawValue: "window")
    public static let phone = Self(rawValue: "phone")
    public static let all: [Self] = [.inset, .window, .phone]
}

public struct SectionLook: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let `default` = Self(rawValue: "default")
    public static let trace = Self(rawValue: "trace")
    public static let all: [Self] = [.`default`, .trace]
}

public struct SectionPhone: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let stack = Self(rawValue: "stack")
    public static let tabs = Self(rawValue: "tabs")
    public static let all: [Self] = [.stack, .tabs]
}

public enum SectionSide: Codable, Equatable, Sendable {
    case bool(Bool)
    case sectionEdge(SectionEdge)

    public init(from decoder: any Decoder) throws {
        if let v = try? Bool(from: decoder) { self = .bool(v) } else if let v = try? SectionEdge(from: decoder) { self = .sectionEdge(v) } else { throw DecodingError.dataCorrupted(.init(codingPath: decoder.codingPath, debugDescription: "no SectionSide")) }
    }

    public func encode(to encoder: any Encoder) throws {
        switch self {
        case .bool(let v): try v.encode(to: encoder)
        case .sectionEdge(let v): try v.encode(to: encoder)
        }
    }
}

public struct Seen: Codable, Equatable, Sendable {
    public var at: String
    public var detail: String
    public var file: String?
    public var line: UInt32?
    public var rule: String
    public var run: String?
    public var shot: String?

    public init(at: String, detail: String, file: String? = nil, line: UInt32? = nil, rule: String, run: String? = nil, shot: String? = nil) {
        self.at = at
        self.detail = detail
        self.file = file
        self.line = line
        self.rule = rule
        self.run = run
        self.shot = shot
    }
}

public struct Series: Codable, Equatable, Sendable {
    public var `as`: SeriesMark?
    public var dash: Bool?
    public var fixed: Bool?
    public var name: String
    public var step: Double?
    public var tone: Tone?
    public var values: [Double]

    public init(`as`: SeriesMark? = nil, dash: Bool? = nil, fixed: Bool? = nil, name: String, step: Double? = nil, tone: Tone? = nil, values: [Double]) {
        self.`as` = `as`
        self.dash = dash
        self.fixed = fixed
        self.name = name
        self.step = step
        self.tone = tone
        self.values = values
    }
}

public enum SeriesColour: Codable, Equatable, Sendable {
    case int(UInt8)
    case seriesHue(SeriesHue)

    public init(from decoder: any Decoder) throws {
        if let v = try? UInt8(from: decoder) { self = .int(v) } else if let v = try? SeriesHue(from: decoder) { self = .seriesHue(v) } else { throw DecodingError.dataCorrupted(.init(codingPath: decoder.codingPath, debugDescription: "no SeriesColour")) }
    }

    public func encode(to encoder: any Encoder) throws {
        switch self {
        case .int(let v): try v.encode(to: encoder)
        case .seriesHue(let v): try v.encode(to: encoder)
        }
    }
}

public struct SeriesHue: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let blue = Self(rawValue: "blue")
    public static let teal = Self(rawValue: "teal")
    public static let green = Self(rawValue: "green")
    public static let olive = Self(rawValue: "olive")
    public static let amber = Self(rawValue: "amber")
    public static let orange = Self(rawValue: "orange")
    public static let red = Self(rawValue: "red")
    public static let rose = Self(rawValue: "rose")
    public static let purple = Self(rawValue: "purple")
    public static let indigo = Self(rawValue: "indigo")
    public static let brown = Self(rawValue: "brown")
    public static let slate = Self(rawValue: "slate")
    public static let all: [Self] = [.blue, .teal, .green, .olive, .amber, .orange, .red, .rose, .purple, .indigo, .brown, .slate]
}

public struct SeriesMark: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let bar = Self(rawValue: "bar")
    public static let line = Self(rawValue: "line")
    public static let all: [Self] = [.bar, .line]
}

public struct SetState: Codable, Equatable, Sendable {
    public var key: String
    public var to: Expr

    public init(key: String, to: Expr) {
        self.key = key
        self.to = to
    }
}

public struct Settled: Codable, Equatable, Sendable {
    public var reopen: String?
    public var text: String
    public var tone: Tone?

    public init(reopen: String? = nil, text: String, tone: Tone? = nil) {
        self.reopen = reopen
        self.text = text
        self.tone = tone
    }
}

public struct Severity: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let error = Self(rawValue: "error")
    public static let warn = Self(rawValue: "warn")
    public static let all: [Self] = [.error, .warn]
}

public enum Shown: Codable, Equatable, Sendable {
    case string(String)
    case number(Double)
    case bound(Bound)
    case time(Time)

    public init(from decoder: any Decoder) throws {
        if let v = try? String(from: decoder) { self = .string(v) } else if let v = try? Double(from: decoder) { self = .number(v) } else if let v = try? Bound(from: decoder) { self = .bound(v) } else if let v = try? Time(from: decoder) { self = .time(v) } else { throw DecodingError.dataCorrupted(.init(codingPath: decoder.codingPath, debugDescription: "no Shown")) }
    }

    public func encode(to encoder: any Encoder) throws {
        switch self {
        case .string(let v): try v.encode(to: encoder)
        case .number(let v): try v.encode(to: encoder)
        case .bound(let v): try v.encode(to: encoder)
        case .time(let v): try v.encode(to: encoder)
        }
    }
}

public struct SignatureField: Codable, Equatable, Sendable {
    public var badge: Label?
    public var changed: Bool?
    public var checks: [Check]?
    public var `default`: FieldDefault?
    public var divider: Bool?
    public var doc: String?
    public var enabled: Expr?
    public var error: String?
    public var file: FileRef?
    public var label: String?
    public var name: String
    public var open: Bool?
    public var show: Expr?
    public var typed: Bool?
    public var was: String?

    public init(badge: Label? = nil, changed: Bool? = nil, checks: [Check]? = nil, `default`: FieldDefault? = nil, divider: Bool? = nil, doc: String? = nil, enabled: Expr? = nil, error: String? = nil, file: FileRef? = nil, label: String? = nil, name: String, open: Bool? = nil, show: Expr? = nil, typed: Bool? = nil, was: String? = nil) {
        self.badge = badge
        self.changed = changed
        self.checks = checks
        self.`default` = `default`
        self.divider = divider
        self.doc = doc
        self.enabled = enabled
        self.error = error
        self.file = file
        self.label = label
        self.name = name
        self.open = open
        self.show = show
        self.typed = typed
        self.was = was
    }
}

public struct Skeleton: Codable, Equatable, Sendable {
    public var columns: UInt8?
    public var height: SkeletonHeight?
    public var id: String?
    public var label: String?
    public var lines: UInt8?
    public var rows: UInt8?
    public var show: Expr?
    public var variant: SkeletonVariant?
    public var width: SkeletonWidth?

    public init(columns: UInt8? = nil, height: SkeletonHeight? = nil, id: String? = nil, label: String? = nil, lines: UInt8? = nil, rows: UInt8? = nil, show: Expr? = nil, variant: SkeletonVariant? = nil, width: SkeletonWidth? = nil) {
        self.columns = columns
        self.height = height
        self.id = id
        self.label = label
        self.lines = lines
        self.rows = rows
        self.show = show
        self.variant = variant
        self.width = width
    }
}

public struct SkeletonHeight: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let xs = Self(rawValue: "xs")
    public static let sm = Self(rawValue: "sm")
    public static let md = Self(rawValue: "md")
    public static let lg = Self(rawValue: "lg")
    public static let xl = Self(rawValue: "xl")
    public static let all: [Self] = [.xs, .sm, .md, .lg, .xl]
}

public struct SkeletonVariant: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let line = Self(rawValue: "line")
    public static let text = Self(rawValue: "text")
    public static let rect = Self(rawValue: "rect")
    public static let circle = Self(rawValue: "circle")
    public static let card = Self(rawValue: "card")
    public static let list = Self(rawValue: "list")
    public static let table = Self(rawValue: "table")
    public static let all: [Self] = [.line, .text, .rect, .circle, .card, .list, .table]
}

public struct SkeletonWidth: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let xs = Self(rawValue: "xs")
    public static let sm = Self(rawValue: "sm")
    public static let md = Self(rawValue: "md")
    public static let lg = Self(rawValue: "lg")
    public static let full = Self(rawValue: "full")
    public static let all: [Self] = [.xs, .sm, .md, .lg, .full]
}

public struct Sky: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let clear = Self(rawValue: "clear")
    public static let windy = Self(rawValue: "windy")
    public static let fog = Self(rawValue: "fog")
    public static let storm = Self(rawValue: "storm")
    public static let all: [Self] = [.clear, .windy, .fog, .storm]
}

public struct SliderField: Codable, Equatable, Sendable {
    public var badge: Label?
    public var changed: Bool?
    public var checks: [Check]?
    public var `default`: FieldDefault?
    public var divider: Bool?
    public var doc: String?
    public var enabled: Expr?
    public var error: String?
    public var label: String?
    public var max: Double
    public var min: Double
    public var name: String
    public var open: Bool?
    public var show: Expr?
    public var step: Double?
    public var unit: String?
    public var value: Double?
    public var was: String?

    public init(badge: Label? = nil, changed: Bool? = nil, checks: [Check]? = nil, `default`: FieldDefault? = nil, divider: Bool? = nil, doc: String? = nil, enabled: Expr? = nil, error: String? = nil, label: String? = nil, max: Double, min: Double, name: String, open: Bool? = nil, show: Expr? = nil, step: Double? = nil, unit: String? = nil, value: Double? = nil, was: String? = nil) {
        self.badge = badge
        self.changed = changed
        self.checks = checks
        self.`default` = `default`
        self.divider = divider
        self.doc = doc
        self.enabled = enabled
        self.error = error
        self.label = label
        self.max = max
        self.min = min
        self.name = name
        self.open = open
        self.show = show
        self.step = step
        self.unit = unit
        self.value = value
        self.was = was
    }
}

public struct SortDir: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let asc = Self(rawValue: "asc")
    public static let desc = Self(rawValue: "desc")
    public static let all: [Self] = [.asc, .desc]
}

public struct Span: Codable, Equatable, Sendable {
    public var bold: Bool?
    public var check: Bool?
    public var cite: UInt32?
    public var code: Bool?
    public var image: String?
    public var italic: Bool?
    public var kbd: [String]?
    public var link: String?
    public var strike: Bool?
    public var text: String

    public init(bold: Bool? = nil, check: Bool? = nil, cite: UInt32? = nil, code: Bool? = nil, image: String? = nil, italic: Bool? = nil, kbd: [String]? = nil, link: String? = nil, strike: Bool? = nil, text: String) {
        self.bold = bold
        self.check = check
        self.cite = cite
        self.code = code
        self.image = image
        self.italic = italic
        self.kbd = kbd
        self.link = link
        self.strike = strike
        self.text = text
    }
}

public struct Stage: Codable, Equatable, Sendable {
    public var id: String
    public var label: String
    public var sub: String?
    public var tap: Tap?

    public init(id: String, label: String, sub: String? = nil, tap: Tap? = nil) {
        self.id = id
        self.label = label
        self.sub = sub
        self.tap = tap
    }
}

public struct Stat: Codable, Equatable, Sendable {
    public var figure: Figure?
    public var id: String?
    public var items: [Tile]?
    public var label: String?
    public var pick: StatPick?
    public var show: Expr?
    public var spark: [Double]?
    public var tone: Tone?
    public var unit: String?
    public var value: Shown?

    public init(figure: Figure? = nil, id: String? = nil, items: [Tile]? = nil, label: String? = nil, pick: StatPick? = nil, show: Expr? = nil, spark: [Double]? = nil, tone: Tone? = nil, unit: String? = nil, value: Shown? = nil) {
        self.figure = figure
        self.id = id
        self.items = items
        self.label = label
        self.pick = pick
        self.show = show
        self.spark = spark
        self.tone = tone
        self.unit = unit
        self.value = value
    }
}

public struct StatPick: Codable, Equatable, Sendable {
    public var `default`: String?
    public var name: String

    public init(`default`: String? = nil, name: String) {
        self.`default` = `default`
        self.name = name
    }
}

public indirect enum Step: Codable, Equatable, Sendable {
    case tap(StepOn)
    case key(StepKey)
    case type(StepType)
    case paste(StepPaste)
    case scroll(StepOn)
    case frame(Frame)
    case answer(Answer)
    case shot(StepShot)
    case gesture(StepGesture)
    case refuse(StepRefuse)
    case file(StepFile)
    case slide(StepSlide)
    case clock(StepClock)
    case unknown(JSONValue)

    private struct Key: CodingKey {
        let stringValue: String
        var intValue: Int? { nil }
        init(_ s: String) { stringValue = s }
        init?(stringValue: String) { self.init(stringValue) }
        init?(intValue: Int) { nil }
    }

    public init(from decoder: any Decoder) throws {
        if let c = try? decoder.container(keyedBy: Key.self), c.allKeys.count == 1, let k = c.allKeys.first {
            switch k.stringValue {
            case "tap": if let v = try? c.decode(StepOn.self, forKey: k) { self = .tap(v); return }
            case "key": if let v = try? c.decode(StepKey.self, forKey: k) { self = .key(v); return }
            case "type": if let v = try? c.decode(StepType.self, forKey: k) { self = .type(v); return }
            case "paste": if let v = try? c.decode(StepPaste.self, forKey: k) { self = .paste(v); return }
            case "scroll": if let v = try? c.decode(StepOn.self, forKey: k) { self = .scroll(v); return }
            case "frame": if let v = try? c.decode(Frame.self, forKey: k) { self = .frame(v); return }
            case "answer": if let v = try? c.decode(Answer.self, forKey: k) { self = .answer(v); return }
            case "shot": if let v = try? c.decode(StepShot.self, forKey: k) { self = .shot(v); return }
            case "gesture": if let v = try? c.decode(StepGesture.self, forKey: k) { self = .gesture(v); return }
            case "refuse": if let v = try? c.decode(StepRefuse.self, forKey: k) { self = .refuse(v); return }
            case "file": if let v = try? c.decode(StepFile.self, forKey: k) { self = .file(v); return }
            case "slide": if let v = try? c.decode(StepSlide.self, forKey: k) { self = .slide(v); return }
            case "clock": if let v = try? c.decode(StepClock.self, forKey: k) { self = .clock(v); return }
            default: break
            }
            self = .unknown(try JSONValue(from: decoder)); return
        }
        self = .unknown(try JSONValue(from: decoder))
    }

    public func encode(to encoder: any Encoder) throws {
        switch self {
        case .tap(let v): var c = encoder.container(keyedBy: Key.self); try c.encode(v, forKey: Key("tap"))
        case .key(let v): var c = encoder.container(keyedBy: Key.self); try c.encode(v, forKey: Key("key"))
        case .type(let v): var c = encoder.container(keyedBy: Key.self); try c.encode(v, forKey: Key("type"))
        case .paste(let v): var c = encoder.container(keyedBy: Key.self); try c.encode(v, forKey: Key("paste"))
        case .scroll(let v): var c = encoder.container(keyedBy: Key.self); try c.encode(v, forKey: Key("scroll"))
        case .frame(let v): var c = encoder.container(keyedBy: Key.self); try c.encode(v, forKey: Key("frame"))
        case .answer(let v): var c = encoder.container(keyedBy: Key.self); try c.encode(v, forKey: Key("answer"))
        case .shot(let v): var c = encoder.container(keyedBy: Key.self); try c.encode(v, forKey: Key("shot"))
        case .gesture(let v): var c = encoder.container(keyedBy: Key.self); try c.encode(v, forKey: Key("gesture"))
        case .refuse(let v): var c = encoder.container(keyedBy: Key.self); try c.encode(v, forKey: Key("refuse"))
        case .file(let v): var c = encoder.container(keyedBy: Key.self); try c.encode(v, forKey: Key("file"))
        case .slide(let v): var c = encoder.container(keyedBy: Key.self); try c.encode(v, forKey: Key("slide"))
        case .clock(let v): var c = encoder.container(keyedBy: Key.self); try c.encode(v, forKey: Key("clock"))
        case .unknown(let v): try v.encode(to: encoder)
        }
    }
}

public struct StepClock: Codable, Equatable, Sendable {
    public var ms: UInt64

    public init(ms: UInt64) {
        self.ms = ms
    }
}

public struct StepFile: Codable, Equatable, Sendable {
    public var field: String
    public var handler: Handler
    public var mime: String
    public var name: String
    public var size: UInt64

    public init(field: String, handler: Handler, mime: String, name: String, size: UInt64) {
        self.field = field
        self.handler = handler
        self.mime = mime
        self.name = name
        self.size = size
    }
}

public struct StepGesture: Codable, Equatable, Sendable {
    public var grab: JSONValue
    public var id: String
    public var reach: [JSONValue]
    public var via: Via

    public init(grab: JSONValue, id: String, reach: [JSONValue], via: Via) {
        self.grab = grab
        self.id = id
        self.reach = reach
        self.via = via
    }
}

public struct StepKey: Codable, Equatable, Sendable {
    public var alt: Bool?
    public var ctrl: Bool?
    public var id: String?
    public var key: String
    public var shift: Bool?
    public var via: KeyFrom?

    public init(alt: Bool? = nil, ctrl: Bool? = nil, id: String? = nil, key: String, shift: Bool? = nil, via: KeyFrom? = nil) {
        self.alt = alt
        self.ctrl = ctrl
        self.id = id
        self.key = key
        self.shift = shift
        self.via = via
    }
}

public struct StepOn: Codable, Equatable, Sendable {
    public var entry: String?
    public var id: String
    public var menu: String?

    public init(entry: String? = nil, id: String, menu: String? = nil) {
        self.entry = entry
        self.id = id
        self.menu = menu
    }
}

public struct StepPaste: Codable, Equatable, Sendable {
    public var id: String
    public var text: String

    public init(id: String, text: String) {
        self.id = id
        self.text = text
    }
}

public struct StepRefuse: Codable, Equatable, Sendable {
    public var toast: String

    public init(toast: String) {
        self.toast = toast
    }
}

public struct StepShot: Codable, Equatable, Sendable {
    public var name: String

    public init(name: String) {
        self.name = name
    }
}

public struct StepSlide: Codable, Equatable, Sendable {
    public var field: String
    public var to: Double

    public init(field: String, to: Double) {
        self.field = field
        self.to = to
    }
}

public struct StepType: Codable, Equatable, Sendable {
    public var id: String
    public var text: String

    public init(id: String, text: String) {
        self.id = id
        self.text = text
    }
}

public struct Steps: Codable, Equatable, Sendable {
    public var bars: [Bar]?
    public var blocks: [Block]?
    public var captions: [StoryCaption]?
    public var compact: Bool?
    public var current: String?
    public var done: Bool?
    public var empty: String?
    public var fallback: Fallback?
    public var from: String?
    public var id: String?
    public var items: [StepsTick]?
    public var `repeat`: Bool?
    public var show: Expr?
    public var steps: [Stage]?
    public var stories: [Storyline]?
    public var style: StepsStyle?
    public var summary: String?
    public var title: String?
    public var to: String?
    public var tone: Tone?

    public init(bars: [Bar]? = nil, blocks: [Block]? = nil, captions: [StoryCaption]? = nil, compact: Bool? = nil, current: String? = nil, done: Bool? = nil, empty: String? = nil, fallback: Fallback? = nil, from: String? = nil, id: String? = nil, items: [StepsTick]? = nil, `repeat`: Bool? = nil, show: Expr? = nil, steps: [Stage]? = nil, stories: [Storyline]? = nil, style: StepsStyle? = nil, summary: String? = nil, title: String? = nil, to: String? = nil, tone: Tone? = nil) {
        self.bars = bars
        self.blocks = blocks
        self.captions = captions
        self.compact = compact
        self.current = current
        self.done = done
        self.empty = empty
        self.fallback = fallback
        self.from = from
        self.id = id
        self.items = items
        self.`repeat` = `repeat`
        self.show = show
        self.steps = steps
        self.stories = stories
        self.style = style
        self.summary = summary
        self.title = title
        self.to = to
        self.tone = tone
    }
}

public struct StepsStyle: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let stepper = Self(rawValue: "stepper")
    public static let dots = Self(rawValue: "dots")
    public static let ticks = Self(rawValue: "ticks")
    public static let play = Self(rawValue: "play")
    public static let all: [Self] = [.stepper, .dots, .ticks, .play]
}

public struct StepsTick: Codable, Equatable, Sendable {
    public var current: Bool?
    public var label: String
    public var meta: String?
    public var tap: Tap?
    public var tone: Tone?

    public init(current: Bool? = nil, label: String, meta: String? = nil, tap: Tap? = nil, tone: Tone? = nil) {
        self.current = current
        self.label = label
        self.meta = meta
        self.tap = tap
        self.tone = tone
    }
}

public struct StoryCaption: Codable, Equatable, Sendable {
    public var step: UInt32
    public var subtitle: String?
    public var title: String

    public init(step: UInt32, subtitle: String? = nil, title: String) {
        self.step = step
        self.subtitle = subtitle
        self.title = title
    }
}

public struct StorySet: Codable, Equatable, Sendable {
    public var mood: Mood
    public var target: String

    public init(mood: Mood, target: String) {
        self.mood = mood
        self.target = target
    }
}

public struct StoryStep: Codable, Equatable, Sendable {
    public var hide: [String]?
    public var hold: UInt32?
    public var label: String
    public var set: [StorySet]?
    public var show: [String]?

    public init(hide: [String]? = nil, hold: UInt32? = nil, label: String, set: [StorySet]? = nil, show: [String]? = nil) {
        self.hide = hide
        self.hold = hold
        self.label = label
        self.set = set
        self.show = show
    }
}

public struct Storyline: Codable, Equatable, Sendable {
    public var id: String
    public var label: String
    public var steps: [StoryStep]

    public init(id: String, label: String, steps: [StoryStep]) {
        self.id = id
        self.label = label
        self.steps = steps
    }
}

public struct Submit: Codable, Equatable, Sendable {
    public var action: String
    public var empty: Bool?
    public var label: String
    public var off: Bool?
    public var values: [String: JSONValue]?

    public init(action: String, empty: Bool? = nil, label: String, off: Bool? = nil, values: [String: JSONValue]? = nil) {
        self.action = action
        self.empty = empty
        self.label = label
        self.off = off
        self.values = values
    }
}

public struct Swatch: Codable, Equatable, Sendable {
    public var colour: String
    public var value: String?

    public init(colour: String, value: String? = nil) {
        self.colour = colour
        self.value = value
    }
}

public struct Sync: Codable, Equatable, Sendable {
    public var close: [String]?
    public var open: [Have]

    public init(close: [String]? = nil, open: [Have]) {
        self.close = close
        self.open = open
    }
}

public struct Synced: Codable, Equatable, Sendable {
    public var keys: [KeyState]

    public init(keys: [KeyState]) {
        self.keys = keys
    }
}

public struct Table: Codable, Equatable, Sendable {
    public var bands: [ColumnBand]?
    public var calc: [String: Expr]?
    public var columns: [Column]
    public var density: TableDensity?
    public var edit: Gesture?
    public var empty: EmptyState?
    public var export: [ExportFormat]?
    public var filter: Bool?
    public var filters: TableFilters?
    public var hide: [TablePart]?
    public var id: String?
    public var more: Page?
    public var phone: TablePhone?
    public var reorder: Gesture?
    public var rows: [TableRow]
    public var select: TableSelect?
    public var show: Expr?
    public var sort: TableSort?
    public var title: String?
    public var virtualize: Bool?

    public init(bands: [ColumnBand]? = nil, calc: [String: Expr]? = nil, columns: [Column], density: TableDensity? = nil, edit: Gesture? = nil, empty: EmptyState? = nil, export: [ExportFormat]? = nil, filter: Bool? = nil, filters: TableFilters? = nil, hide: [TablePart]? = nil, id: String? = nil, more: Page? = nil, phone: TablePhone? = nil, reorder: Gesture? = nil, rows: [TableRow], select: TableSelect? = nil, show: Expr? = nil, sort: TableSort? = nil, title: String? = nil, virtualize: Bool? = nil) {
        self.bands = bands
        self.calc = calc
        self.columns = columns
        self.density = density
        self.edit = edit
        self.empty = empty
        self.export = export
        self.filter = filter
        self.filters = filters
        self.hide = hide
        self.id = id
        self.more = more
        self.phone = phone
        self.reorder = reorder
        self.rows = rows
        self.select = select
        self.show = show
        self.sort = sort
        self.title = title
        self.virtualize = virtualize
    }
}

public struct TableDensity: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let `default` = Self(rawValue: "default")
    public static let compact = Self(rawValue: "compact")
    public static let comfortable = Self(rawValue: "comfortable")
    public static let all: [Self] = [.`default`, .compact, .comfortable]
}

public struct TableFilters: Codable, Equatable, Sendable {
    public var action: String?
    public var active: [FilterClause]?
    public var fields: [FilterField]?
    public var query: String?

    public init(action: String? = nil, active: [FilterClause]? = nil, fields: [FilterField]? = nil, query: String? = nil) {
        self.action = action
        self.active = active
        self.fields = fields
        self.query = query
    }
}

public struct TablePart: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let count = Self(rawValue: "count")
    public static let columns = Self(rawValue: "columns")
    public static let density = Self(rawValue: "density")
    public static let all: [Self] = [.count, .columns, .density]
}

public struct TablePhone: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let cards = Self(rawValue: "cards")
    public static let grid = Self(rawValue: "grid")
    public static let all: [Self] = [.cards, .grid]
}

public struct TableRow: Codable, Equatable, Sendable {
    public var cells: [String: Cell]
    public var detail: [RowDetail]?
    public var estimated: [String]?
    public var fixed: Bool?
    public var fold: SectionFold?
    public var group: Bool?
    public var head: GroupHead?
    public var id: String
    public var tap: Tap?
    public var tone: Tone?

    public init(cells: [String: Cell], detail: [RowDetail]? = nil, estimated: [String]? = nil, fixed: Bool? = nil, fold: SectionFold? = nil, group: Bool? = nil, head: GroupHead? = nil, id: String, tap: Tap? = nil, tone: Tone? = nil) {
        self.cells = cells
        self.detail = detail
        self.estimated = estimated
        self.fixed = fixed
        self.fold = fold
        self.group = group
        self.head = head
        self.id = id
        self.tap = tap
        self.tone = tone
    }
}

public struct TableSelect: Codable, Equatable, Sendable {
    public var actions: [BulkAction]

    public init(actions: [BulkAction]) {
        self.actions = actions
    }
}

public struct TableSort: Codable, Equatable, Sendable {
    public var by: String
    public var dir: SortDir

    public init(by: String, dir: SortDir) {
        self.by = by
        self.dir = dir
    }
}

public struct Tap: Codable, Equatable, Sendable {
    public var action: String?
    public var copy: String?
    public var focus: String?
    public var keep: Bool?
    public var open: String?
    public var set: [SetState]?
    public var sheet: String?
    public var thread: String?
    public var url: String?
    public var values: [String: JSONValue]?

    public init(action: String? = nil, copy: String? = nil, focus: String? = nil, keep: Bool? = nil, open: String? = nil, set: [SetState]? = nil, sheet: String? = nil, thread: String? = nil, url: String? = nil, values: [String: JSONValue]? = nil) {
        self.action = action
        self.copy = copy
        self.focus = focus
        self.keep = keep
        self.open = open
        self.set = set
        self.sheet = sheet
        self.thread = thread
        self.url = url
        self.values = values
    }
}

public struct Target: Codable, Equatable, Sendable {
    public var max: Double
    public var min: Double

    public init(max: Double, min: Double) {
        self.max = max
        self.min = min
    }
}

public enum TermColour: Codable, Equatable, Sendable {
    case int(UInt8)
    case list([UInt8])

    public init(from decoder: any Decoder) throws {
        if let v = try? UInt8(from: decoder) { self = .int(v) } else if let v = try? [UInt8](from: decoder) { self = .list(v) } else { throw DecodingError.dataCorrupted(.init(codingPath: decoder.codingPath, debugDescription: "no TermColour")) }
    }

    public func encode(to encoder: any Encoder) throws {
        switch self {
        case .int(let v): try v.encode(to: encoder)
        case .list(let v): try v.encode(to: encoder)
        }
    }
}

public struct TermCursor: Codable, Equatable, Sendable {
    public var col: Int
    public var hidden: Bool?
    public var row: Int
    public var shape: CursorShape?

    public init(col: Int, hidden: Bool? = nil, row: Int, shape: CursorShape? = nil) {
        self.col = col
        self.hidden = hidden
        self.row = row
        self.shape = shape
    }
}

public struct TermEventText: Codable, Equatable, Sendable {
    public var text: String

    public init(text: String) {
        self.text = text
    }
}

public struct TermEventPaste: Codable, Equatable, Sendable {
    public var text: String

    public init(text: String) {
        self.text = text
    }
}

public struct TermEventResize: Codable, Equatable, Sendable {
    public var cols: Int
    public var rows: Int

    public init(cols: Int, rows: Int) {
        self.cols = cols
        self.rows = rows
    }
}

public struct TermEventFocus: Codable, Equatable, Sendable {

    public init() {
    }
}

public struct TermEventBlur: Codable, Equatable, Sendable {

    public init() {
    }
}

public indirect enum TermEvent: Codable, Equatable, Sendable {
    case text(TermEventText)
    case key(TermKey)
    case paste(TermEventPaste)
    case resize(TermEventResize)
    case focus(TermEventFocus)
    case blur(TermEventBlur)
    case unknown

    private enum Tag: String, CodingKey { case tag = "on" }

    public init(from decoder: any Decoder) throws {
        switch try decoder.container(keyedBy: Tag.self).decode(String.self, forKey: .tag) {
        case "text": self = .text(try TermEventText(from: decoder))
        case "key": self = .key(try TermKey(from: decoder))
        case "paste": self = .paste(try TermEventPaste(from: decoder))
        case "resize": self = .resize(try TermEventResize(from: decoder))
        case "focus": self = .focus(try TermEventFocus(from: decoder))
        case "blur": self = .blur(try TermEventBlur(from: decoder))
        default: self = .unknown
        }
    }

    public func encode(to encoder: any Encoder) throws {
        switch self {
        case .text(let v): try v.encode(to: encoder); var c = encoder.container(keyedBy: Tag.self); try c.encode("text", forKey: .tag)
        case .key(let v): try v.encode(to: encoder); var c = encoder.container(keyedBy: Tag.self); try c.encode("key", forKey: .tag)
        case .paste(let v): try v.encode(to: encoder); var c = encoder.container(keyedBy: Tag.self); try c.encode("paste", forKey: .tag)
        case .resize(let v): try v.encode(to: encoder); var c = encoder.container(keyedBy: Tag.self); try c.encode("resize", forKey: .tag)
        case .focus(let v): try v.encode(to: encoder); var c = encoder.container(keyedBy: Tag.self); try c.encode("focus", forKey: .tag)
        case .blur(let v): try v.encode(to: encoder); var c = encoder.container(keyedBy: Tag.self); try c.encode("blur", forKey: .tag)
        case .unknown: var c = encoder.container(keyedBy: Tag.self); try c.encode("unknown", forKey: .tag)
        }
    }
}

public struct TermKey: Codable, Equatable, Sendable {
    public var alt: Bool?
    public var ctrl: Bool?
    public var key: String
    public var shift: Bool?

    public init(alt: Bool? = nil, ctrl: Bool? = nil, key: String, shift: Bool? = nil) {
        self.alt = alt
        self.ctrl = ctrl
        self.key = key
        self.shift = shift
    }
}

public struct TermRow: Codable, Equatable, Sendable {
    public var runs: [TermRun]

    public init(runs: [TermRun]) {
        self.runs = runs
    }
}

public struct TermRun: Codable, Equatable, Sendable {
    public var bg: TermColour?
    public var bold: Bool?
    public var cells: Int?
    public var fg: TermColour?
    public var inverse: Bool?
    public var italic: Bool?
    public var link: String?
    public var text: String
    public var underline: Bool?

    public init(bg: TermColour? = nil, bold: Bool? = nil, cells: Int? = nil, fg: TermColour? = nil, inverse: Bool? = nil, italic: Bool? = nil, link: String? = nil, text: String, underline: Bool? = nil) {
        self.bg = bg
        self.bold = bold
        self.cells = cells
        self.fg = fg
        self.inverse = inverse
        self.italic = italic
        self.link = link
        self.text = text
        self.underline = underline
    }
}

public struct TermSize: Codable, Equatable, Sendable {
    public var cols: Int
    public var rows: Int

    public init(cols: Int, rows: Int) {
        self.cols = cols
        self.rows = rows
    }
}

public struct Terminal: Codable, Equatable, Sendable {
    public var cols: Int
    public var cursor: TermCursor
    public var earlier: Page?
    public var history: [TermRow]?
    public var id: String?
    public var input: String?
    public var rows: [TermRow]
    public var show: Expr?
    public var title: String

    public init(cols: Int, cursor: TermCursor, earlier: Page? = nil, history: [TermRow]? = nil, id: String? = nil, input: String? = nil, rows: [TermRow], show: Expr? = nil, title: String) {
        self.cols = cols
        self.cursor = cursor
        self.earlier = earlier
        self.history = history
        self.id = id
        self.input = input
        self.rows = rows
        self.show = show
        self.title = title
    }
}

public struct Text: Codable, Equatable, Sendable {
    public var center: Bool?
    public var font: String?
    public var id: String?
    public var markdown: String?
    public var parts: [Part]?
    public var rhythm: ProseRhythm?
    public var show: Expr?
    public var size: Double?
    public var sources: String?
    public var streaming: Bool?
    public var style: TextStyle?
    public var text: String?
    public var tone: Tone?
    public var top: Double?
    public var until: String?
    public var weight: String?

    public init(center: Bool? = nil, font: String? = nil, id: String? = nil, markdown: String? = nil, parts: [Part]? = nil, rhythm: ProseRhythm? = nil, show: Expr? = nil, size: Double? = nil, sources: String? = nil, streaming: Bool? = nil, style: TextStyle? = nil, text: String? = nil, tone: Tone? = nil, top: Double? = nil, until: String? = nil, weight: String? = nil) {
        self.center = center
        self.font = font
        self.id = id
        self.markdown = markdown
        self.parts = parts
        self.rhythm = rhythm
        self.show = show
        self.size = size
        self.sources = sources
        self.streaming = streaming
        self.style = style
        self.text = text
        self.tone = tone
        self.top = top
        self.until = until
        self.weight = weight
    }
}

public struct TextField: Codable, Equatable, Sendable {
    public var badge: Label?
    public var changed: Bool?
    public var checks: [Check]?
    public var code: UInt8?
    public var currency: String?
    public var `default`: FieldDefault?
    public var divider: Bool?
    public var doc: String?
    public var enabled: Expr?
    public var error: String?
    public var keyboard: Keyboard?
    public var label: String?
    public var lines: UInt8?
    public var max: UInt32?
    public var name: String
    public var open: Bool?
    public var placeholder: String?
    public var prefix: Affix?
    public var preview: TextPreview?
    public var rich: Bool?
    public var show: Expr?
    public var suffix: Affix?
    public var under: String?
    public var value: FieldValue?
    public var was: String?

    public init(badge: Label? = nil, changed: Bool? = nil, checks: [Check]? = nil, code: UInt8? = nil, currency: String? = nil, `default`: FieldDefault? = nil, divider: Bool? = nil, doc: String? = nil, enabled: Expr? = nil, error: String? = nil, keyboard: Keyboard? = nil, label: String? = nil, lines: UInt8? = nil, max: UInt32? = nil, name: String, open: Bool? = nil, placeholder: String? = nil, prefix: Affix? = nil, preview: TextPreview? = nil, rich: Bool? = nil, show: Expr? = nil, suffix: Affix? = nil, under: String? = nil, value: FieldValue? = nil, was: String? = nil) {
        self.badge = badge
        self.changed = changed
        self.checks = checks
        self.code = code
        self.currency = currency
        self.`default` = `default`
        self.divider = divider
        self.doc = doc
        self.enabled = enabled
        self.error = error
        self.keyboard = keyboard
        self.label = label
        self.lines = lines
        self.max = max
        self.name = name
        self.open = open
        self.placeholder = placeholder
        self.prefix = prefix
        self.preview = preview
        self.rich = rich
        self.show = show
        self.suffix = suffix
        self.under = under
        self.value = value
        self.was = was
    }
}

public struct TextPreview: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let markdown = Self(rawValue: "markdown")
    public static let all: [Self] = [.markdown]
}

public struct TextStyle: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let body = Self(rawValue: "body")
    public static let footnote = Self(rawValue: "footnote")
    public static let all: [Self] = [.body, .footnote]
}

public struct TickField: Codable, Equatable, Sendable {
    public var badge: Label?
    public var changed: Bool?
    public var checks: [Check]?
    public var `default`: FieldDefault?
    public var divider: Bool?
    public var doc: String?
    public var enabled: Expr?
    public var error: String?
    public var keyboard: Keyboard?
    public var label: String?
    public var name: String
    public var on: Bool?
    public var open: Bool?
    public var placeholder: String?
    public var show: Expr?
    public var sub: String?
    public var value: FieldValue?
    public var was: String?

    public init(badge: Label? = nil, changed: Bool? = nil, checks: [Check]? = nil, `default`: FieldDefault? = nil, divider: Bool? = nil, doc: String? = nil, enabled: Expr? = nil, error: String? = nil, keyboard: Keyboard? = nil, label: String? = nil, name: String, on: Bool? = nil, open: Bool? = nil, placeholder: String? = nil, show: Expr? = nil, sub: String? = nil, value: FieldValue? = nil, was: String? = nil) {
        self.badge = badge
        self.changed = changed
        self.checks = checks
        self.`default` = `default`
        self.divider = divider
        self.doc = doc
        self.enabled = enabled
        self.error = error
        self.keyboard = keyboard
        self.label = label
        self.name = name
        self.on = on
        self.open = open
        self.placeholder = placeholder
        self.show = show
        self.sub = sub
        self.value = value
        self.was = was
    }
}

public struct Tile: Codable, Equatable, Sendable {
    public var figure: Figure?
    public var id: String?
    public var label: String
    public var spark: [Double]?
    public var tone: Tone?
    public var unit: String?
    public var value: Shown

    public init(figure: Figure? = nil, id: String? = nil, label: String, spark: [Double]? = nil, tone: Tone? = nil, unit: String? = nil, value: Shown) {
        self.figure = figure
        self.id = id
        self.label = label
        self.spark = spark
        self.tone = tone
        self.unit = unit
        self.value = value
    }
}

public struct Time: Codable, Equatable, Sendable {
    public var label: String?
    public var since: String?
    public var until: String?

    public init(label: String? = nil, since: String? = nil, until: String? = nil) {
        self.label = label
        self.since = since
        self.until = until
    }
}

public struct TimeAside: Codable, Equatable, Sendable {
    public var label: String

    public init(label: String) {
        self.label = label
    }
}

public struct TimeBar: Codable, Equatable, Sendable {
    public var end: String
    public var fixed: Bool?
    public var id: String
    public var label: String?
    public var progress: UInt8?
    public var series: BarSeries?
    public var start: String
    public var tap: Tap?
    public var tone: Tone?

    public init(end: String, fixed: Bool? = nil, id: String, label: String? = nil, progress: UInt8? = nil, series: BarSeries? = nil, start: String, tap: Tap? = nil, tone: Tone? = nil) {
        self.end = end
        self.fixed = fixed
        self.id = id
        self.label = label
        self.progress = progress
        self.series = series
        self.start = start
        self.tap = tap
        self.tone = tone
    }
}

public struct TimeField: Codable, Equatable, Sendable {
    public var badge: Label?
    public var changed: Bool?
    public var checks: [Check]?
    public var `default`: FieldDefault?
    public var divider: Bool?
    public var doc: String?
    public var enabled: Expr?
    public var error: String?
    public var label: String?
    public var max: String?
    public var min: String?
    public var name: String
    public var open: Bool?
    public var show: Expr?
    public var step: UInt32?
    public var value: String?
    public var was: String?

    public init(badge: Label? = nil, changed: Bool? = nil, checks: [Check]? = nil, `default`: FieldDefault? = nil, divider: Bool? = nil, doc: String? = nil, enabled: Expr? = nil, error: String? = nil, label: String? = nil, max: String? = nil, min: String? = nil, name: String, open: Bool? = nil, show: Expr? = nil, step: UInt32? = nil, value: String? = nil, was: String? = nil) {
        self.badge = badge
        self.changed = changed
        self.checks = checks
        self.`default` = `default`
        self.divider = divider
        self.doc = doc
        self.enabled = enabled
        self.error = error
        self.label = label
        self.max = max
        self.min = min
        self.name = name
        self.open = open
        self.show = show
        self.step = step
        self.value = value
        self.was = was
    }
}

public struct TimeRow: Codable, Equatable, Sendable {
    public var actions: [Act]?
    public var aside: Label?
    public var bars: [TimeBar]
    public var children: [TimeRow]?
    public var detail: [Block]?
    public var draw: Gesture?
    public var flags: [Label]?
    public var fold: SectionFold?
    public var id: String
    public var move: Gesture?
    public var stretch: Gesture?
    public var subtitle: String?
    public var tap: Tap?
    public var title: String

    public init(actions: [Act]? = nil, aside: Label? = nil, bars: [TimeBar], children: [TimeRow]? = nil, detail: [Block]? = nil, draw: Gesture? = nil, flags: [Label]? = nil, fold: SectionFold? = nil, id: String, move: Gesture? = nil, stretch: Gesture? = nil, subtitle: String? = nil, tap: Tap? = nil, title: String) {
        self.actions = actions
        self.aside = aside
        self.bars = bars
        self.children = children
        self.detail = detail
        self.draw = draw
        self.flags = flags
        self.fold = fold
        self.id = id
        self.move = move
        self.stretch = stretch
        self.subtitle = subtitle
        self.tap = tap
        self.title = title
    }
}

public struct Timeline: Codable, Equatable, Sendable {
    public var aside: TimeAside?
    public var draw: Gesture?
    public var empty: String?
    public var fold: TimelineFold?
    public var from: String
    public var id: String?
    public var move: Gesture?
    public var off: [String]?
    public var show: Expr?
    public var stretch: Gesture?
    public var title: String?
    public var to: String
    public var today: String?
    public var tracks: [TimeRow]

    public init(aside: TimeAside? = nil, draw: Gesture? = nil, empty: String? = nil, fold: TimelineFold? = nil, from: String, id: String? = nil, move: Gesture? = nil, off: [String]? = nil, show: Expr? = nil, stretch: Gesture? = nil, title: String? = nil, to: String, today: String? = nil, tracks: [TimeRow]) {
        self.aside = aside
        self.draw = draw
        self.empty = empty
        self.fold = fold
        self.from = from
        self.id = id
        self.move = move
        self.off = off
        self.show = show
        self.stretch = stretch
        self.title = title
        self.to = to
        self.today = today
        self.tracks = tracks
    }
}

public struct TimelineFold: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let one = Self(rawValue: "one")
    public static let many = Self(rawValue: "many")
    public static let all: [Self] = [.one, .many]
}

public struct Timings: Codable, Equatable, Sendable {
    public var first_paint_ms: Double
    public var frames_over_budget: UInt32?
    public var longest_frame_ms: Double?
    public var longest_patch_ms: Double?
    public var p99_patch_ms: Double?
    public var steps_ms: [Double]

    public init(first_paint_ms: Double, frames_over_budget: UInt32? = nil, longest_frame_ms: Double? = nil, longest_patch_ms: Double? = nil, p99_patch_ms: Double? = nil, steps_ms: [Double]) {
        self.first_paint_ms = first_paint_ms
        self.frames_over_budget = frames_over_budget
        self.longest_frame_ms = longest_frame_ms
        self.longest_patch_ms = longest_patch_ms
        self.p99_patch_ms = p99_patch_ms
        self.steps_ms = steps_ms
    }
}

public struct Toast: Codable, Equatable, Sendable {
    public var fallback: Fallback?
    public var haptic: Haptic?
    public var id: String?
    public var show: Expr?
    public var title: String
    public var tone: Tone?
    public var undo: Undo?

    public init(fallback: Fallback? = nil, haptic: Haptic? = nil, id: String? = nil, show: Expr? = nil, title: String, tone: Tone? = nil, undo: Undo? = nil) {
        self.fallback = fallback
        self.haptic = haptic
        self.id = id
        self.show = show
        self.title = title
        self.tone = tone
        self.undo = undo
    }
}

public struct ToggleField: Codable, Equatable, Sendable {
    public var `as`: ToggleLook?
    public var badge: Label?
    public var changed: Bool?
    public var checks: [Check]?
    public var `default`: FieldDefault?
    public var divider: Bool?
    public var doc: String?
    public var enabled: Expr?
    public var error: String?
    public var label: String?
    public var name: String
    public var open: Bool?
    public var show: Expr?
    public var value: FieldValue?
    public var was: String?

    public init(`as`: ToggleLook? = nil, badge: Label? = nil, changed: Bool? = nil, checks: [Check]? = nil, `default`: FieldDefault? = nil, divider: Bool? = nil, doc: String? = nil, enabled: Expr? = nil, error: String? = nil, label: String? = nil, name: String, open: Bool? = nil, show: Expr? = nil, value: FieldValue? = nil, was: String? = nil) {
        self.`as` = `as`
        self.badge = badge
        self.changed = changed
        self.checks = checks
        self.`default` = `default`
        self.divider = divider
        self.doc = doc
        self.enabled = enabled
        self.error = error
        self.label = label
        self.name = name
        self.open = open
        self.show = show
        self.value = value
        self.was = was
    }
}

public struct ToggleLook: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let `switch` = Self(rawValue: "switch")
    public static let check = Self(rawValue: "check")
    public static let all: [Self] = [.`switch`, .check]
}

public struct Tokens: Codable, Equatable, Sendable {
    public var action: String
    public var empty: String?
    public var filter: String?
    public var id: String?
    public var label: String
    public var placeholder: String?
    public var query: String?
    public var rows: [Block]
    public var show: Expr?
    public var tokens: [BarToken]

    public init(action: String, empty: String? = nil, filter: String? = nil, id: String? = nil, label: String, placeholder: String? = nil, query: String? = nil, rows: [Block], show: Expr? = nil, tokens: [BarToken]) {
        self.action = action
        self.empty = empty
        self.filter = filter
        self.id = id
        self.label = label
        self.placeholder = placeholder
        self.query = query
        self.rows = rows
        self.show = show
        self.tokens = tokens
    }
}

public struct Tone: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let ok = Self(rawValue: "ok")
    public static let warn = Self(rawValue: "warn")
    public static let bad = Self(rawValue: "bad")
    public static let info = Self(rawValue: "info")
    public static let mute = Self(rawValue: "mute")
    public static let accent = Self(rawValue: "accent")
    public static let working = Self(rawValue: "working")
    public static let needs = Self(rawValue: "needs")
    public static let done = Self(rawValue: "done")
    public static let fail = Self(rawValue: "fail")
    public static let idle = Self(rawValue: "idle")
    public static let all: [Self] = [.ok, .warn, .bad, .info, .mute, .accent, .working, .needs, .done, .fail, .idle]
}

public enum Toned: Codable, Equatable, Sendable {
    case string(String)
    case label(Label)

    public init(from decoder: any Decoder) throws {
        if let v = try? String(from: decoder) { self = .string(v) } else if let v = try? Label(from: decoder) { self = .label(v) } else { throw DecodingError.dataCorrupted(.init(codingPath: decoder.codingPath, debugDescription: "no Toned")) }
    }

    public func encode(to encoder: any Encoder) throws {
        switch self {
        case .string(let v): try v.encode(to: encoder)
        case .label(let v): try v.encode(to: encoder)
        }
    }
}

public struct Tool: Codable, Equatable, Sendable {
    public var blocks: [Block]?
    public var body: String?
    public var duration_ms: UInt64?
    public var highlight: [UInt32]?
    public var id: String?
    public var items: [TraceItem]?
    public var kind: ToolKind?
    public var name: String
    public var settled: Settled?
    public var show: Expr?
    public var since: String?
    public var state: ToolState
    public var summary: String?
    public var tap: Tap?

    public init(blocks: [Block]? = nil, body: String? = nil, duration_ms: UInt64? = nil, highlight: [UInt32]? = nil, id: String? = nil, items: [TraceItem]? = nil, kind: ToolKind? = nil, name: String, settled: Settled? = nil, show: Expr? = nil, since: String? = nil, state: ToolState, summary: String? = nil, tap: Tap? = nil) {
        self.blocks = blocks
        self.body = body
        self.duration_ms = duration_ms
        self.highlight = highlight
        self.id = id
        self.items = items
        self.kind = kind
        self.name = name
        self.settled = settled
        self.show = show
        self.since = since
        self.state = state
        self.summary = summary
        self.tap = tap
    }
}

public struct ToolKind: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let tool = Self(rawValue: "tool")
    public static let thought = Self(rawValue: "thought")
    public static let source = Self(rawValue: "source")
    public static let plan = Self(rawValue: "plan")
    public static let all: [Self] = [.tool, .thought, .source, .plan]
}

public struct ToolState: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let running = Self(rawValue: "running")
    public static let done = Self(rawValue: "done")
    public static let failed = Self(rawValue: "failed")
    public static let all: [Self] = [.running, .done, .failed]
}

public struct Toolbar: Codable, Equatable, Sendable {
    public var center: [ToolbarItem]?
    public var end: [ToolbarItem]?
    public var id: String?
    public var label: String
    public var overflow: [Act]?
    public var show: Expr?
    public var start: [ToolbarItem]?
    public var style: ToolbarStyle?

    public init(center: [ToolbarItem]? = nil, end: [ToolbarItem]? = nil, id: String? = nil, label: String, overflow: [Act]? = nil, show: Expr? = nil, start: [ToolbarItem]? = nil, style: ToolbarStyle? = nil) {
        self.center = center
        self.end = end
        self.id = id
        self.label = label
        self.overflow = overflow
        self.show = show
        self.start = start
        self.style = style
    }
}

public struct ToolbarItem: Codable, Equatable, Sendable {
    public var confirm: Confirm?
    public var group: [ToolbarItem]?
    public var icon: String?
    public var id: String?
    public var label: String
    public var menu: [Act]?
    public var pressed: Bool?
    public var priority: ToolbarPriority?
    public var style: ButtonStyle?
    public var tap: Tap?
    public var tone: Tone?
    public var value: Shown?

    public init(confirm: Confirm? = nil, group: [ToolbarItem]? = nil, icon: String? = nil, id: String? = nil, label: String, menu: [Act]? = nil, pressed: Bool? = nil, priority: ToolbarPriority? = nil, style: ButtonStyle? = nil, tap: Tap? = nil, tone: Tone? = nil, value: Shown? = nil) {
        self.confirm = confirm
        self.group = group
        self.icon = icon
        self.id = id
        self.label = label
        self.menu = menu
        self.pressed = pressed
        self.priority = priority
        self.style = style
        self.tap = tap
        self.tone = tone
        self.value = value
    }
}

public struct ToolbarPriority: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let normal = Self(rawValue: "normal")
    public static let low = Self(rawValue: "low")
    public static let all: [Self] = [.normal, .low]
}

public struct ToolbarStyle: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let actions = Self(rawValue: "actions")
    public static let status = Self(rawValue: "status")
    public static let all: [Self] = [.actions, .status]
}

public struct Total: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let sum = Self(rawValue: "sum")
    public static let avg = Self(rawValue: "avg")
    public static let count = Self(rawValue: "count")
    public static let all: [Self] = [.sum, .avg, .count]
}

public struct Toward: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let front = Self(rawValue: "front")
    public static let left = Self(rawValue: "left")
    public static let right = Self(rawValue: "right")
    public static let up = Self(rawValue: "up")
    public static let down = Self(rawValue: "down")
    public static let upLeft = Self(rawValue: "up-left")
    public static let upRight = Self(rawValue: "up-right")
    public static let downLeft = Self(rawValue: "down-left")
    public static let downRight = Self(rawValue: "down-right")
    public static let all: [Self] = [.front, .left, .right, .up, .down, .upLeft, .upRight, .downLeft, .downRight]
}

public struct Trace: Codable, Equatable, Sendable {
    public var name: String
    public var tone: Tone?
    public var x: [Double]
    public var y: [Double]

    public init(name: String, tone: Tone? = nil, x: [Double], y: [Double]) {
        self.name = name
        self.tone = tone
        self.x = x
        self.y = y
    }
}

public struct TraceItem: Codable, Equatable, Sendable {
    public var label: String
    public var state: TraceItemState

    public init(label: String, state: TraceItemState) {
        self.label = label
        self.state = state
    }
}

public struct TraceItemState: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let todo = Self(rawValue: "todo")
    public static let running = Self(rawValue: "running")
    public static let done = Self(rawValue: "done")
    public static let failed = Self(rawValue: "failed")
    public static let all: [Self] = [.todo, .running, .done, .failed]
}

public struct Tree: Codable, Equatable, Sendable {
    public var density: Density?
    public var empty: String?
    public var id: String?
    public var nodes: [TreeItem]
    public var search: TreeSearch?
    public var show: Expr?
    public var title: String?
    public var toggle: String?

    public init(density: Density? = nil, empty: String? = nil, id: String? = nil, nodes: [TreeItem], search: TreeSearch? = nil, show: Expr? = nil, title: String? = nil, toggle: String? = nil) {
        self.density = density
        self.empty = empty
        self.id = id
        self.nodes = nodes
        self.search = search
        self.show = show
        self.title = title
        self.toggle = toggle
    }
}

public struct TreeDrawn: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let native = Self(rawValue: "native")
    public static let fallback = Self(rawValue: "fallback")
    public static let hidden = Self(rawValue: "hidden")
    public static let all: [Self] = [.native, .fallback, .hidden]
}

public struct TreeItem: Codable, Equatable, Sendable {
    public var actions: [Act]?
    public var badge: Label?
    public var children: [TreeItem]?
    public var expanded: Bool?
    public var icon: String?
    public var id: String
    public var label: String
    public var more: More?
    public var selected: Bool?
    public var subtitle: Toned?
    public var tap: Tap?
    public var tone: Tone?

    public init(actions: [Act]? = nil, badge: Label? = nil, children: [TreeItem]? = nil, expanded: Bool? = nil, icon: String? = nil, id: String, label: String, more: More? = nil, selected: Bool? = nil, subtitle: Toned? = nil, tap: Tap? = nil, tone: Tone? = nil) {
        self.actions = actions
        self.badge = badge
        self.children = children
        self.expanded = expanded
        self.icon = icon
        self.id = id
        self.label = label
        self.more = more
        self.selected = selected
        self.subtitle = subtitle
        self.tap = tap
        self.tone = tone
    }
}

public struct TreeNode: Codable, Equatable, Sendable {
    public var children: [TreeNode]
    public var drawn: TreeDrawn
    public var fields: [FieldNode]?
    public var id: String?
    public var kind: String
    public var name: String
    public var rect: [Double]?
    public var role: String
    public var text: String?
    public var variant: String?

    public init(children: [TreeNode], drawn: TreeDrawn, fields: [FieldNode]? = nil, id: String? = nil, kind: String, name: String, rect: [Double]? = nil, role: String, text: String? = nil, variant: String? = nil) {
        self.children = children
        self.drawn = drawn
        self.fields = fields
        self.id = id
        self.kind = kind
        self.name = name
        self.rect = rect
        self.role = role
        self.text = text
        self.variant = variant
    }
}

public struct TreeSearch: Codable, Equatable, Sendable {
    public var action: String?
    public var placeholder: String?
    public var value: String?

    public init(action: String? = nil, placeholder: String? = nil, value: String? = nil) {
        self.action = action
        self.placeholder = placeholder
        self.value = value
    }
}

public struct Undo: Codable, Equatable, Sendable {
    public var action: String
    public var confirm: Confirm?
    public var label: String?
    public var values: [String: JSONValue]?

    public init(action: String, confirm: Confirm? = nil, label: String? = nil, values: [String: JSONValue]? = nil) {
        self.action = action
        self.confirm = confirm
        self.label = label
        self.values = values
    }
}

public struct UploadField: Codable, Equatable, Sendable {
    public var accept: [Accept]?
    public var badge: Label?
    public var capture: Bool?
    public var changed: Bool?
    public var checks: [Check]?
    public var `default`: FieldDefault?
    public var divider: Bool?
    public var doc: String?
    public var enabled: Expr?
    public var error: String?
    public var files: [FileRef]?
    public var ghost: Ghost?
    public var label: String?
    public var many: Bool?
    public var mb: UInt32?
    public var name: String
    public var open: Bool?
    public var show: Expr?
    public var style: UploadStyle?
    public var was: String?

    public init(accept: [Accept]? = nil, badge: Label? = nil, capture: Bool? = nil, changed: Bool? = nil, checks: [Check]? = nil, `default`: FieldDefault? = nil, divider: Bool? = nil, doc: String? = nil, enabled: Expr? = nil, error: String? = nil, files: [FileRef]? = nil, ghost: Ghost? = nil, label: String? = nil, many: Bool? = nil, mb: UInt32? = nil, name: String, open: Bool? = nil, show: Expr? = nil, style: UploadStyle? = nil, was: String? = nil) {
        self.accept = accept
        self.badge = badge
        self.capture = capture
        self.changed = changed
        self.checks = checks
        self.`default` = `default`
        self.divider = divider
        self.doc = doc
        self.enabled = enabled
        self.error = error
        self.files = files
        self.ghost = ghost
        self.label = label
        self.many = many
        self.mb = mb
        self.name = name
        self.open = open
        self.show = show
        self.style = style
        self.was = was
    }
}

public struct UploadStyle: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let files = Self(rawValue: "files")
    public static let photo = Self(rawValue: "photo")
    public static let all: [Self] = [.files, .photo]
}

public struct Via: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let pointer = Self(rawValue: "pointer")
    public static let keys = Self(rawValue: "keys")
    public static let action = Self(rawValue: "action")
    public static let all: [Self] = [.pointer, .keys, .action]
}

public struct Weather: Codable, Equatable, Sendable {
    public var fog: UInt8?
    public var line: String?
    public var sky: Sky
    public var storm: Bool?
    public var wind: Double?

    public init(fog: UInt8? = nil, line: String? = nil, sky: Sky, storm: Bool? = nil, wind: Double? = nil) {
        self.fog = fog
        self.line = line
        self.sky = sky
        self.storm = storm
        self.wind = wind
    }
}

public struct Web: Codable, Equatable, Sendable {
    public var height: UInt32
    public var id: String?
    public var show: Expr?
    public var src: String

    public init(height: UInt32, id: String? = nil, show: Expr? = nil, src: String) {
        self.height = height
        self.id = id
        self.show = show
        self.src = src
    }
}

public struct Why: RawRepresentable, Hashable, Codable, Equatable, Sendable {
    public let rawValue: String
    public init(rawValue: String) { self.rawValue = rawValue }
    public static let evicted = Self(rawValue: "evicted")
    public static let unpaired = Self(rawValue: "unpaired")
    public static let handover = Self(rawValue: "handover")
    public static let all: [Self] = [.evicted, .unpaired, .handover]
}

public struct Working: Codable, Equatable, Sendable {
    public var since: String

    public init(since: String) {
        self.since = since
    }
}
