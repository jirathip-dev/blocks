import Foundation

extension FieldDefault {
    /// The underlying default value the field is compared against.
    public var value: FieldValue {
        switch self {
        case .fieldValue(let v): v
        case .namedDefault(let n): n.value
        }
    }

    /// The custom short note naming the default, when supplied.
    public var label: String? {
        switch self {
        case .fieldValue: nil
        case .namedDefault(let n): n.label.flatMap { $0.isEmpty ? nil : $0 }
        }
    }

    /// The underlying default value formatted as plain text.
    public var shown: String {
        switch value {
        case .bool(let b): b ? "on" : "off"
        case .string, .number: value.option
        }
    }
}

/// Shared changed-value and default-note rules matching the Rust crate and web core.
public enum FieldChanged {
    /// Whether a field's current value differs from its default or is explicitly marked `changed`.
    public static func isChanged(
        changed: Bool?,
        default def: FieldDefault?,
        current: JSONValue?,
        initial: JSONValue?,
        currency: Bool = false
    ) -> Bool {
        if let flag = changed { return flag }
        guard let def else { return false }
        let now: JSONValue? =
            switch current {
            case .some(.null), nil: initial
            case .some(let v): v
            }
        return !matchesDefault(now, want: def.value, currency: currency)
    }

    /// The short note naming the default when a field is changed and carries `default`.
    public static func defaultNote(
        changed: Bool?,
        default def: FieldDefault?,
        current: JSONValue?,
        initial: JSONValue?,
        currency: String? = nil,
        isSlider: Bool = false,
        sliderUnit: String? = nil,
        lang: String? = nil
    ) -> String? {
        guard isChanged(changed: changed, default: def, current: current, initial: initial, currency: currency != nil), let def else {
            return nil
        }
        if let label = def.label { return label }
        let shown: String =
            switch def.value {
            case .number(let n) where isSlider:
                sliderText(n, unit: sliderUnit)
            case .number(let n) where currency != nil:
                "\(currency ?? "") \(TextField.grouped(FieldValue.number(n).option))"
            default:
                def.shown
            }
        let word = lang == "th" ? (fieldWords["default"]?.th ?? "default") : fieldWord("default")
        return "\(word) \(shown)"
    }

    private static func sliderText(_ n: Double, unit: String?) -> String {
        let r = (n * 1e6).rounded() / 1e6
        let t = r == r.rounded() && abs(r) < 1e15 ? String(Int(r)) : String(r)
        return unit.flatMap { $0.isEmpty ? nil : "\(t)\u{a0}\($0)" } ?? t
    }

    private static func matchesDefault(_ now: JSONValue?, want: FieldValue, currency: Bool) -> Bool {
        switch want {
        case .bool(let b):
            return (now?.bool ?? false) == b
        case .number(let d):
            let got: Double? =
                switch now {
                case .number(let n): n
                case .string(let s) where currency: TextField.ungrouped(s)
                case .string(let s):
                    Double(s.trimmingCharacters(in: .whitespacesAndNewlines)).flatMap { $0.isFinite ? $0 : nil }
                default: nil
                }
            return got.map { $0.isFinite && $0 == d } ?? false
        case .string(let s):
            let got: String =
                switch now {
                case .string(let t): t
                case .number(let n): FieldValue.number(n).option
                case .bool(let b): String(b)
                default: ""
                }
            return got == s
        }
    }
}

extension Field {
    /// Whether this field's current value differs from its default or is explicitly marked `changed`.
    public func isChanged(_ current: JSONValue? = nil) -> Bool {
        let s = changeSpec
        return FieldChanged.isChanged(changed: s.changed, default: s.def, current: current, initial: s.initial, currency: s.currency != nil)
    }

    /// The short note naming the default when this field is changed and carries `default`.
    public func defaultNote(_ current: JSONValue? = nil, lang: String? = nil) -> String? {
        let s = changeSpec
        return FieldChanged.defaultNote(
            changed: s.changed,
            default: s.def,
            current: current,
            initial: s.initial,
            currency: s.currency,
            isSlider: s.isSlider,
            sliderUnit: s.sliderUnit,
            lang: lang
        )
    }

    private static func jsonOf(_ v: FieldValue?) -> JSONValue? {
        switch v {
        case .string(let s): .string(s)
        case .number(let n): .number(n)
        case .bool(let b): .bool(b)
        case nil: nil
        }
    }

    private var changeSpec: (changed: Bool?, def: FieldDefault?, initial: JSONValue?, currency: String?, isSlider: Bool, sliderUnit: String?) {
        switch self {
        case .text(let f): (f.changed, f.default, Self.jsonOf(f.value), f.currency, false, nil)
        case .toggle(let f): (f.changed, f.default, .bool(f.value == .bool(true)), nil, false, nil)
        case .picker(let f): (f.changed, f.default, Self.jsonOf(f.value), nil, false, nil)
        case .secret(let f): (f.changed, f.default, f.value.map(JSONValue.string), nil, false, nil)
        case .search(let f): (f.changed, f.default, f.value.map(JSONValue.string), nil, false, nil)
        case .upload(let f): (f.changed, f.default, nil, nil, false, nil)
        case .scan(let f): (f.changed, f.default, nil, nil, false, nil)
        case .slider(let f): (f.changed, f.default, .number(f.value ?? f.min), nil, true, f.unit)
        case .tick(let f): (f.changed, f.default, f.on == true ? (Self.jsonOf(f.value) ?? .string("")) : .bool(false), nil, false, nil)
        case .date(let f): (f.changed, f.default, f.value.map(JSONValue.string), nil, false, nil)
        case .time(let f): (f.changed, f.default, f.value.map(JSONValue.string), nil, false, nil)
        case .colour(let f): (f.changed, f.default, f.value.map { .string($0.rawValue) }, nil, false, nil)
        case .signature(let f): (f.changed, f.default, nil, nil, false, nil)
        case .number(let f): (f.changed, f.default, f.value.map(JSONValue.number), nil, false, nil)
        case .cascader(let f): (f.changed, f.default, f.value.map { .array($0.map(JSONValue.string)) }, nil, false, nil)
        case .otherField(let v):
            (v["changed"]?.bool, try? v["default"]?.decode(FieldDefault.self), v["value"], nil, false, nil)
        }
    }
}
