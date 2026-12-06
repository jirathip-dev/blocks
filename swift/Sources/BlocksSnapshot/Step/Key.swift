import Blocks

extension Run {
    mutating func press(_ step: Step) {
        switch step {
        case .key(let pressing): out.dropped.append("key \(pressing.key)")
        case .paste(let pasting): out.dropped.append("paste \(pasting.id)")
        default: break
        }
    }
}
