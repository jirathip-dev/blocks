import Blocks
import SwiftUI

extension Block {
    internal var variant: String? {
        switch self {
        case .modal(let b): b.variant?.rawValue
        case .sheet(let b): b.variant?.rawValue
        case .row(let b): b.style?.rawValue
        case .card(let b): b.kind?.rawValue
        case .button(let b): b.style?.rawValue
        case .text(let b): b.style?.rawValue
        case .images(let b): b.size?.rawValue
        case .composer(let b): b.look?.rawValue
        case .hero(let b): b.layout?.rawValue
        case .message(let b): b.role.rawValue
        case .tool(let b): b.state.rawValue
        default: nil
        }
    }

    internal var source: Source {
        switch self {
        case .row(let b): Source(tap: b.tap)
        case .card(let b): Source(tap: b.tap)
        case .choice(let b): Source(action: b.action, values: b.values)
        case .form(let b): Source(action: b.action)
        case .config(let b): Source(action: b.action)
        case .secret(let b): Source(action: b.action, values: b.values)
        case .run(let b): Source(action: b.action)
        case .button(let b): Source(action: b.action, tap: b.tap, values: b.values)
        case .chips(let b): Source(action: b.action, values: b.values)
        case .editor(let b): Source(action: b.action)
        case .composer(let b): Source(action: b.action, values: b.values)
        case .lines(let b): Source(action: b.action)
        case .chart(let b): Source(tap: b.tap)
        case .import(let b): Source(action: b.action)
        case .message(let b): Source(tap: b.tap)
        case .tool(let b): Source(tap: b.tap)
        case .boxplot(let b): Source(tap: b.tap)
        case .heat(let b): Source(tap: b.tap)
        case .glance(let b): Source(tap: b.tap)
        case .keyrow(let b): Source(action: b.action)
        case .tokens(let b): Source(action: b.action)
        case .filter(let b): Source(action: b.action)
        case .pagination(let b): Source(action: b.action, tap: b.tap, values: b.values)
        default: Source()
        }
    }

    internal var named: [String?] {
        switch self {
        case .screen(let b): [b.title]
        case .modal(let b): [b.title]
        case .sheet(let b): [b.title]
        case .section(let b): [b.header]
        case .row(let b): [b.title]
        case .card(let b): [b.title]
        case .choice(let b): [b.question, b.name]
        case .secret(let b): [b.label, b.placeholder, b.name]
        case .run(let b): [b.command]
        case .button(let b): [b.label]
        case .chips(let b): [b.question, b.name]
        case .stat(let b): [b.label]
        case .diff(let b): [b.file]
        case .editor(let b): [b.name]
        case .scene(let b): [b.label]
        case .diagram(let b): [b.title]
        case .composer(let b): [b.label, b.placeholder]
        case .lines(let b): [b.label, b.name]
        case .hero(let b): [b.title]
        case .media(let b): [b.alt]
        case .nav(let b): [b.label]
        case .sidebar(let b): [b.label]
        case .island(let b): [b.name]
        case .table(let b): [b.title]
        case .steps(let b): [b.title]
        case .chart(let b): [b.title]
        case .toast(let b): [b.title]
        case .pages(let b): [b.title, b.file]
        case .timeline(let b): [b.title]
        case .import(let b): [b.title]
        case .message(let b): [b.name]
        case .tool(let b): [b.name]
        case .boxplot(let b): [b.title]
        case .heat(let b): [b.title]
        case .plot(let b): [b.title]
        case .glance(let b): [b.title]
        case .gauge(let b): [b.title]
        case .terminal(let b): [b.title]
        case .face(let b): [b.name]
        case .tokens(let b): [b.label, b.placeholder]
        case .alert(let b): [b.title]
        case .filter(let b): [b.placeholder, b.name]
        case .skeleton(let b): [b.label]
        case .pagination(let b): [b.label, b.name]
        case .tree(let b): [b.title]
        case .command(let b): [b.placeholder]
        case .carousel(let b): [b.label]
        case .toolbar(let b): [b.label]
        case .hoverCard(let b): [b.title]
        default: []
        }
    }

    internal static let roles = ["modal": "dialog", "sheet": "dialog", "section": "region", "form": "form", "config": "form", "nav": "navigation", "chart": "figure", "plot": "figure", "toast": "status", "message": "article", "sidebar": "navigation", "heat": "figure", "boxplot": "figure", "glance": "status", "terminal": "log", "face": "img", "keyrow": "toolbar", "filter": "region", "alert": "status", "skeleton": "status", "pagination": "navigation", "carousel": "region", "toolbar": "toolbar"]
    internal static let names = ["label", "title", "header", "question", "alt", "file", "command", "placeholder", "name"]
}

internal struct KindView: View {
    internal let block: Block

    internal var body: some View {
        switch block {
        case .alert(let block): AlertBlock(block: block)
        case .boxplot(let block): BoxplotBlock(block: block)
        case .button(let block): ButtonBlock(block: block)
        case .card(let block): CardBlock(block: block)
        case .carousel(let block): CarouselBlock(block: block)
        case .chart(let block): ChartBlock(block: block)
        case .chips(let block): ChipsBlock(block: block)
        case .choice(let block): ChoiceBlock(block: block)
        case .command(let block): CommandBlock(block: block)
        case .composer(let block): ComposerBlock(block: block)
        case .config(let block): ConfigBlock(block: block)
        case .diagram(let block): DiagramBlock(block: block)
        case .diff(let block): DiffBlock(block: block)
        case .face(let block): FaceBlock(block: block)
        case .filter(let block): FilterBlock(block: block)
        case .form(let block): FormBlock(block: block)
        case .gauge(let block): GaugeBlock(block: block)
        case .glance(let block): GlanceBlock(block: block)
        case .heat(let block): HeatBlock(block: block)
        case .hero(let block): HeroBlock(block: block)
        case .hoverCard(let block): HoverCardBlock(block: block)
        case .images(let block): ImagesBlock(block: block)
        case .island(let block): IslandBlock(block: block)
        case .keyrow(let block): KeyrowBlock(block: block)
        case .lines(let block): LinesBlock(block: block)
        case .list(let block): ListBlock(block: block)
        case .message(let block): MessageBlock(block: block)
        case .modal(let block): ModalBlock(block: block)
        case .nav(let block): NavBlock(block: block)
        case .pages(let block): PagesBlock(block: block)
        case .pagination(let block): PaginationBlock(block: block)
        case .plot(let block): PlotBlock(block: block)
        case .prose(let block): ProseBlock(block: block)
        case .row(let block): RowBlock(block: block)
        case .run(let block): RunBlock(block: block)
        case .scene(let block): SceneBlock(block: block)
        case .screen(let block): ScreenBlock(block: block)
        case .secret(let block): SecretBlock(block: block)
        case .section(let block): SectionBlock(block: block)
        case .sheet(let block): SheetBlock(block: block)
        case .sidebar(let block): SidebarBlock(block: block)
        case .skeleton(let block): SkeletonBlock(block: block)
        case .stat(let block): StatBlock(block: block)
        case .steps(let block): StepsBlock(block: block)
        case .table(let block): TableBlock(block: block)
        case .terminal(let block): TerminalBlock(block: block)
        case .text(let block): TextBlock(block: block)
        case .timeline(let block): TimelineBlock(block: block)
        case .toast(let block): ToastBlock(block: block)
        case .tokens(let block): TokensBlock(block: block)
        case .tool(let block): ToolBlock(block: block)
        case .toolbar(let block): ToolbarBlock(block: block)
        case .tree(let block): TreeBlock(block: block)
        case .appBlock(let block): AppBlockView(block: block)
        #if !os(watchOS)
            case .editor(let block): EditorBlock(block: block)
            case .import(let block): ImportBlock(block: block)
            case .media(let block): MediaBlock(block: block)
            case .web(let block): WebBlock(block: block)
        #else
            default: EmptyView()
        #endif
        }
    }
}
