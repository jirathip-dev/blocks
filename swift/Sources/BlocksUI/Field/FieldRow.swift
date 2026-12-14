import Blocks

/// How a row edits its field: a tap flips it, an alert types it, a box of several lines types it in place, an amount is typed grouped in place, a dialog picks one of its options, a search box picks one or several, a thumb slides it, it searches, it is ticked and typed in place, it picks a day, it is stepped, it picks a path, it lists files, it scans pages, or it is signed on a pad.
internal enum FieldEdit {
    case flip
    case type(secure: Bool, hint: String?, number: Bool)
    case affixedText(TextField), affixedSecret(SecretField)
    case lines(TextField), money(TextField), code(TextField)
    case pick([String]), choose(PickerField)
    case slide(SliderField), search(SearchField), tick(TickField), date(DateField), time(TimeField)
    case number(NumberField), cascade(CascaderField)
    #if !os(watchOS)
        case files(UploadField), scan(ScanField), sign(SignatureField)
    #endif
}

/// What one field type gives the row every type shares: its own parts, its start value, its edit and its shown text.
internal protocol FieldKind {
    var name: String { get }
    var label: String? { get }
    var badge: Blocks.Label? { get }
    var doc: String? { get }
    var was: String? { get }
    var error: String? { get }
    var changed: Bool? { get }
    var `default`: FieldDefault? { get }
    var enabled: Expr? { get }
    var start: JSONValue? { get }
    var edit: FieldEdit { get }
    func shown(_ value: JSONValue?, edited: Bool) -> String
}

extension FieldKind {
    internal func shown(_ value: JSONValue?, edited: Bool) -> String {
        value?.string ?? value?.number?.formatted() ?? ""
    }
}

extension Field {
    internal var kind: any FieldKind {
        switch self {
        case .text(let f): f
        case .toggle(let f): f
        case .picker(let f): f
        case .secret(let f): f
        case .slider(let f): f
        case .search(let f): f
        case .tick(let f): f
        case .date(let f): f
        case .time(let f): f
        case .colour(let f): f
        case .number(let f): f
        case .cascader(let f): f
        #if os(watchOS)
            case .upload(let f): PlainField(json: (try? JSONValue(f)) ?? .null)
            case .scan(let f): PlainField(json: (try? JSONValue(f)) ?? .null)
            case .signature(let f): PlainField(json: (try? JSONValue(f)) ?? .null)
        #else
            case .upload(let f): f
            case .scan(let f): f
            case .signature(let f): f
        #endif
        case .otherField(let v): PlainField(json: v)
        }
    }
}
