import Blocks
import ImageIO
import SwiftUI
import UniformTypeIdentifiers
#if !os(watchOS)
    import PhotosUI
#endif

/// A composer's attachments: uploading through `.onFile`, cancelling on removal, and shaping `values.files`.
@MainActor @Observable
internal final class ComposerFiles {
    internal static let limit = 10
    internal private(set) var rows: [FileRow] = []
    internal private(set) var thumbs: [String: CGImage] = [:]
    private var tasks: [String: Task<Void, Never>] = [:]
    private var urls: [String: URL] = [:]
    private var staged: Set<String> = []

    internal var uploading: Bool {
        rows.contains {
            if case .uploading = $0.state { true } else { false }
        }
    }

    internal var done: [JSONValue] {
        rows.compactMap { row in
            guard case .done(let ref) = row.state else { return nil }
            return .object([
                "id": .string(ref.id),
                "name": .string(ref.name ?? row.name),
                "src": ref.src.map(JSONValue.string) ?? .null,
            ])
        }
    }

    internal func add(_ picked: [URL], screen: String?, block: String?, onFile: OnFile?, staged: Bool = false) {
        guard let onFile else {
            if staged { for url in picked { Self.discard(url) } }
            return
        }
        let room = max(0, Self.limit - rows.count)
        let taken = Array(picked.prefix(room))
        if staged { for url in picked.dropFirst(room) { Self.discard(url) } }
        for url in taken {
            let open = url.startAccessingSecurityScopedResource()
            let size = (try? url.resourceValues(forKeys: [.fileSizeKey]).fileSize).flatMap { $0.map(UInt64.init) } ?? 0
            let mime = UTType(filenameExtension: url.pathExtension)?.preferredMIMEType ?? ""
            let thumb = mime.hasPrefix("image/") ? Self.thumbnail(url) : nil
            if open { url.stopAccessingSecurityScopedResource() }
            let row = FileRow(key: UUID().uuidString, name: url.lastPathComponent, size: size, mime: mime)
            rows.append(row)
            urls[row.key] = url
            if let thumb { thumbs[row.key] = thumb }
            if staged { self.staged.insert(row.key) }
            upload(row, url: url, screen: screen, block: block, onFile: onFile)
        }
    }

    internal func retry(_ row: FileRow, screen: String?, block: String?, onFile: OnFile?) {
        guard let onFile, let url = urls[row.key] else { return }
        upload(row, url: url, screen: screen, block: block, onFile: onFile)
    }

    internal func remove(_ row: FileRow) {
        tasks.removeValue(forKey: row.key)?.cancel()
        cleanup(row.key)
        urls.removeValue(forKey: row.key)
        thumbs.removeValue(forKey: row.key)
        rows.removeAll { $0.key == row.key }
    }

    internal func clear() {
        for task in tasks.values { task.cancel() }
        for key in staged { cleanup(key) }
        tasks.removeAll()
        urls.removeAll()
        thumbs.removeAll()
        staged.removeAll()
        rows.removeAll()
    }

    private func upload(_ row: FileRow, url: URL, screen: String?, block: String?, onFile: @escaping OnFile) {
        let key = row.key
        let about = Picked(
            screen: screen, block: block, field: "files", name: row.name, mime: row.mime, size: row.size,
            progress: { [weak self] part in self?.moved(key, .uploading(min(1, max(0, part)))) })
        moved(key, .uploading(0))
        tasks[key]?.cancel()
        tasks[key] = Task { [weak self] in
            let open = url.startAccessingSecurityScopedResource()
            defer { if open { url.stopAccessingSecurityScopedResource() } }
            let ref = try? await onFile(url, about)
            guard !Task.isCancelled else { return }
            self?.moved(key, ref.map(FileRow.State.done) ?? .failed)
        }
    }

    private func moved(_ key: String, _ state: FileRow.State) {
        let named = if case .done(let ref) = state { ref.name } else { String?.none }
        rows = rows.map {
            $0.key == key ? FileRow(key: key, name: named ?? $0.name, size: $0.size, mime: $0.mime, state: state) : $0
        }
    }

    private func cleanup(_ key: String) {
        guard staged.remove(key) != nil, let url = urls[key] else { return }
        Self.discard(url)
    }

    private static func discard(_ url: URL) {
        try? FileManager.default.removeItem(at: url.deletingLastPathComponent())
    }

    private static func thumbnail(_ url: URL) -> CGImage? {
        guard let source = CGImageSourceCreateWithURL(url as CFURL, nil) else { return nil }
        let options: [CFString: Any] = [
            kCGImageSourceCreateThumbnailFromImageAlways: true,
            kCGImageSourceCreateThumbnailWithTransform: true,
            kCGImageSourceThumbnailMaxPixelSize: Int(Scale.face),
        ]
        return CGImageSourceCreateThumbnailAtIndex(source, 0, options as CFDictionary)
    }

    #if !os(watchOS)
        internal static func stage(_ item: PhotosPickerItem) async -> URL? {
            if let file = try? await item.loadTransferable(type: StagedFile.self) { return file.url }
            guard let data = try? await item.loadTransferable(type: Data.self) else { return nil }
            let ext = item.supportedContentTypes.first?.preferredFilenameExtension ?? "jpg"
            let dir = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString, isDirectory: true)
            let dest = dir.appendingPathComponent("photo.\(ext)")
            guard (try? FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)) != nil,
                (try? data.write(to: dest)) != nil
            else { return nil }
            return dest
        }
    #endif
}

#if !os(watchOS)
    private struct StagedFile: Transferable, Sendable {
        let url: URL

        static var transferRepresentation: some TransferRepresentation {
            FileRepresentation(importedContentType: .data) { received in
                let dir = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString, isDirectory: true)
                try FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
                let dest = dir.appendingPathComponent(received.file.lastPathComponent)
                try FileManager.default.copyItem(at: received.file, to: dest)
                return Self(url: dest)
            }
        }
    }
#endif
