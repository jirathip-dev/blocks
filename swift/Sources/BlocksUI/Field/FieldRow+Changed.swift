import Blocks

extension FieldKind {
    internal func isChanged(_ value: JSONValue?) -> Bool {
        FieldChanged.isChanged(
            changed: changed,
            default: `default`,
            current: value,
            initial: start,
            currency: (self as? Blocks.TextField)?.currency != nil
        )
    }

    internal func defaultNote(_ value: JSONValue?) -> String? {
        FieldChanged.defaultNote(
            changed: changed,
            default: `default`,
            current: value,
            initial: start,
            currency: (self as? Blocks.TextField)?.currency,
            isSlider: self is SliderField,
            sliderUnit: (self as? SliderField)?.unit
        )
    }
}

/// A field of a type this renderer has no view for: drawn as a one-line text input.
internal struct PlainField: FieldKind {
    internal let json: JSONValue
    internal var name: String { json.string("name") ?? "" }
    internal var label: String? { json.string("label") }
    internal var badge: Blocks.Label? { try? json["badge"]?.decode(Blocks.Label.self) }
    internal var doc: String? { json.string("doc") }
    internal var was: String? { json.string("was") }
    internal var error: String? { json.string("error") }
    internal var changed: Bool? { json["changed"]?.bool }
    internal var `default`: FieldDefault? { try? json["default"]?.decode(FieldDefault.self) }
    internal var enabled: Expr? { try? json["enabled"]?.decode(Expr.self) }
    internal var start: JSONValue? { json["value"] }
    internal var edit: FieldEdit { .type(secure: false, hint: json.string("placeholder"), number: false) }

    internal func shown(_ value: JSONValue?, edited: Bool) -> String {
        value?.string ?? value?.number?.formatted() ?? json.string("placeholder") ?? ""
    }
}
