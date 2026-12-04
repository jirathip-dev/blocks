import Blocks

extension Run {
    mutating func key(_ pressing: StepKey) {
        out.dropped.append("key \(pressing.key)")
    }
}
