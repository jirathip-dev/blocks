extension Part {
    /// Line count above which a settled code part auto-folds when `fold` is omitted.
    public static let autoFoldOver = 30
    /// Lines shown when a settled code part auto-folds.
    public static let autoFoldShow = 20

    /// Effective fold line count for a `Part.code` part: `nil` when unfolded, matching Rust `Part::code_fold`.
    public static func codeFold(_ fold: UInt32?, lines: Int, streaming: Bool) -> Int? {
        if let fold {
            let n = Int(fold)
            return n > 0 && lines > n ? n : nil
        }
        return !streaming && lines > autoFoldOver ? autoFoldShow : nil
    }
}
