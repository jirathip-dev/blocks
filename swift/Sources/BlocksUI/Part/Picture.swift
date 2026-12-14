import Blocks
import ImageIO
import SwiftUI

#if os(macOS)
import AppKit
#else
import UIKit
#endif

extension EnvironmentValues {
    /// The bundle a `src` with no scheme names a picture in: an asset catalog name or a file name.
    @Entry public var pictureBundle: Bundle = .main
}

internal struct Picture: View {
    @Environment(\.look) private var look
    @Environment(\.pictureBundle) private var bundle
    internal let src: String
    internal let alt: String?
    internal var fit = false

    internal var body: some View {
        if let image = Self.decoded(src) {
            Image(decorative: image, scale: 1).resizable().aspectRatio(contentMode: fit ? .fit : .fill)
        } else if let url = URL(string: src), let scheme = url.scheme?.lowercased(), scheme == "https" || scheme == "http" {
            AsyncImage(url: url) {
                $0.resizable().aspectRatio(contentMode: fit ? .fit : .fill)
            } placeholder: {
                missing
            }
        } else if let image = Self.bundledImage(src, in: bundle) {
            image.resizable().aspectRatio(contentMode: fit ? .fit : .fill)
        } else {
            missing
        }
    }

    internal static func bundledImage(_ src: String, in bundle: Bundle) -> SwiftUI.Image? {
        guard !src.isEmpty, URL(string: src)?.scheme == nil else { return nil }
        #if os(macOS)
        return bundle.image(forResource: src).map { SwiftUI.Image(nsImage: $0) }
        #else
        return UIImage(named: src, in: bundle, with: nil).map { SwiftUI.Image(uiImage: $0) }
        #endif
    }

    internal static func isImage(_ src: String, in bundle: Bundle) -> Bool {
        if isDataImage(src) { return true }
        if let scheme = URL(string: src)?.scheme?.lowercased() {
            return scheme == "http" || scheme == "https"
        }
        return src.contains("/") || src.contains(".") || bundledImage(src, in: bundle) != nil
    }

    private var missing: some View {
        Text(alt ?? "").ui(12, .regular, look).foregroundStyle(look.palette.mute)
            .frame(maxWidth: .infinity, maxHeight: .infinity).background(look.palette.card)
    }

    private static func isDataImage(_ src: String) -> Bool {
        src.range(of: "data:image/", options: [.anchored, .caseInsensitive]) != nil
    }

    internal static func decoded(_ src: String) -> CGImage? {
        guard isDataImage(src), let comma = src.firstIndex(of: ","),
            let data = Data(base64Encoded: String(src[src.index(after: comma)...])),
            let source = CGImageSourceCreateWithData(data as CFData, nil)
        else { return nil }
        return CGImageSourceCreateImageAtIndex(source, 0, nil)
    }
}
