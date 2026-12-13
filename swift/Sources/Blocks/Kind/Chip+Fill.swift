import Foundation

extension Chip {
    /// The chip's `color` as `0xrrggbb` when it is `#rrggbb`, and whether that fill reads better under light text than dark.
    public var fill: (rgb: UInt32, dark: Bool)? {
        guard let color, color.count == 7, color.hasPrefix("#"), let n = UInt32(color.dropFirst(), radix: 16) else { return nil }
        let linear = [n >> 16, n >> 8, n].map { c in
            let v = Double(c & 0xff) / 255
            return v <= 0.04045 ? v / 12.92 : pow((v + 0.055) / 1.055, 2.4)
        }
        let lum = zip(linear, [0.2126, 0.7152, 0.0722]).map(*).reduce(0, +)
        return (n, lum < 0.19)
    }
}
