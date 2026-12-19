import Blocks
import SwiftUI

/// A drawn block as the harness collects it: its tree node's fields, its bounds and the action a tap sends.
package struct DrawnBlock {
    package let kind: String
    package let id: String?
    package let variant: String?
    package let native: Bool
    package let hidden: Bool
    package let fixed: Bool
    package let role: String
    package let name: String
    package let bounds: Anchor<CGRect>
    package let tap: BlockAction?
    package let texts: [DrawnText]
    package let children: [DrawnBlock]
}

extension View {
    /// Reports every block drawn under it as `DrawnBlocks`, for the harness.
    package func reportsBlocks() -> some View { environment(\.reportsBlocks, true) }
}

extension EnvironmentValues {
    @Entry internal var reportsBlocks = false
    @Entry internal var veiled = false
}

internal struct Reported: ViewModifier {
    private static let gaps: Set = ["composer", "prose", "hero", "media"]
    @Environment(\.reportsBlocks) private var reports
    @Environment(\.appBlocks) private var appBlocks
    @Environment(\.islands) private var islands
    @Environment(\.veiled) private var veiled
    internal let block: Block
    internal var hidden = false
    internal var role: String?

    @ViewBuilder
    internal func body(content: Content) -> some View {
        let (own, name) = block.a11y
        let role = self.role ?? own
        let shown = Group {
            if role == "button" || role == "link" {
                content.accessibilityElement(children: .combine).accessibilityAddTraits(role == "link" ? .isLink : .isButton)
            } else {
                content.accessibilityElement(children: .contain)
            }
        }
        .accessibilityLabel(Text(name)).accessibilityHidden(hidden || veiled)
        if reports {
            let head = block.head
            let core = AppBlocks.isCore(head.type)
            let native =
                if case .island(let island) = block { islands[island.name] != nil } else {
                    core ? !Self.gaps.contains(head.type) : appBlocks?.views[head.type] != nil
                }
            let variant = head.variant.flatMap { $0.isEmpty ? nil : $0 }
            let id = head.id.flatMap { $0.isEmpty ? nil : $0 }
            let tap = head.source.sent(block.submit, values: block.fieldValues)
            let fixed =
                switch block {
                case .modal, .sheet, .sidebar: true
                case .nav(let n): n.variant != .bar && n.variant != .trail
                default: false
                }
            shown.transformAnchorPreference(key: DrawnBlocks.self, value: .bounds) { drawn, bounds in
                drawn = DrawnLayer(blocks: [
                    DrawnBlock(
                        kind: head.type, id: id, variant: variant, native: native, hidden: hidden || veiled, fixed: fixed, role: role, name: name,
                        bounds: bounds, tap: tap, texts: drawn.texts, children: drawn.blocks)
                ])
            }
            .transformPreference(WornFinishes.self) { worn in
                if let own = worn.removeValue(forKey: "") { worn[head.type, default: []].formUnion(own) }
            }
        } else {
            shown
        }
    }
}

extension Block {
    internal var type: String { head.type }
    internal var id: String? { head.id }

    fileprivate var head: (type: String, id: String?, variant: String?, source: Source) {
        guard case .appBlock(let b) = self else { return (typeAndID.type, typeAndID.id, variant, source) }
        return (
            b.type, b.id, nil, Source(action: b.string("action"), tap: try? b["tap"]?.decode(Tap.self), values: b["values"]?.fields)
        )
    }

    /// The accessible role and name every renderer gives this block's root, as `tree::a11y` in Rust.
    internal var a11y: (role: String, name: String) {
        let head = head
        let role =
            switch self {
            case .button(let b):
                !(b.menu ?? []).isEmpty && (b.action != nil || b.tap != nil)
                    ? "group" : b.tap?.url == nil ? "button" : "link"
            case .row(let b) where b.own != nil && (b.rounds ?? []).isEmpty && (b.swipe ?? []).isEmpty && (b.cells ?? []).isEmpty:
                b.own?.url == nil ? "button" : "link"
            case .editor: "button"
            case .modal(let b) where b.variant == .alert, .sheet(let b) where b.variant == .alert: "alertdialog"
            case .alert(let b) where b.tone == .bad: "alert"
            case .toolbar(let b) where b.style == .status: "status"
            case .steps(let b) where b.plays: "region"
            default: Self.roles[head.type] ?? "group"
            }
        let id = head.id.flatMap { $0.isEmpty ? nil : $0 }
        let labels = if case .appBlock(let b) = self { Self.names.map { b.string($0) } } else { named }
        let loading: String? = if case .skeleton = self { SkeletonBlock.loading } else { nil }
        let name = labels.compactMap { $0 }.first { !$0.isEmpty } ?? loading ?? id ?? head.type
        if case .row(let b) = self, b.muted != nil { return (role, fieldWord("unavailable", ["label": name])) }
        return (role, name)
    }

    fileprivate var submit: String? {
        switch self {
        case .form(let form), .config(let form): form.submit?.action
        default: nil
        }
    }

    internal var fieldValues: [String: JSONValue] {
        switch self {
        case .form(let form), .config(let form): form.fieldValues
        case .screen(let b): (b.blocks ?? []).fieldValues
        case .modal(let b), .sheet(let b): b.blocks.fieldValues
        case .section(let b): b.blocks.fieldValues
        case .card(let b): (b.blocks ?? []).fieldValues
        default: [:]
        }
    }
}

extension [Block] {
    internal var fieldValues: [String: JSONValue] {
        reduce(into: [:]) { values, block in values.merge(block.fieldValues) { old, _ in old } }
    }
}

extension Blocks.Form {
    internal var allFields: [Field] { (fields ?? []) + (groups ?? []).flatMap(\.fields) }

    internal var fieldValues: [String: JSONValue] {
        allFields.reduce(into: [:]) { values, field in
            if let value = field.kind.start { values[field.kind.name] = value }
        }
    }
}

extension FieldValue {
    internal var json: JSONValue {
        switch self {
        case .string(let string): .string(string)
        case .number(let number): .number(number)
        case .bool(let bool): .bool(bool)
        }
    }
}

/// Every `block:<id>` and `action:<id>` drawn under a view, in drawn order, for the harness.
package struct DrawnIds: PreferenceKey {
    package static var defaultValue: [String] { [] }

    package static func reduce(value: inout [String], nextValue: () -> [String]) {
        value.append(contentsOf: nextValue())
    }
}

internal struct Identified: ViewModifier {
    @Environment(\.reportsBlocks) private var reports
    internal let id: String?
    internal var action = false

    internal func body(content: Content) -> some View {
        if action { marked(content) } else { marked(content).environment(\.actionBlock, id) }
    }

    @ViewBuilder
    private func marked(_ content: Content) -> some View {
        if let id, !id.isEmpty {
            let name = "\(action ? "action" : "block"):\(id)"
            let marked = Group {
                if action {
                    content.accessibilityIdentifier(name)
                } else {
                    content.accessibilityElement(children: .contain).accessibilityIdentifier(name)
                }
            }
            if reports { marked.transformPreference(DrawnIds.self) { $0.insert(name, at: 0) } } else { marked }
        } else {
            content
        }
    }
}
