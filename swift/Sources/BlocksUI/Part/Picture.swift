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
        } else if let url = URL(string: src), url.scheme == "https" || url.scheme == "http" {
            AsyncImage(url: url) {
                $0.resizable().aspectRatio(contentMode: fit ? .fit : .fill)
            } placeholder: {
                missing
            }
        } else if let image = bundled {
            image.resizable().aspectRatio(contentMode: fit ? .fit : .fill)
        } else {
            missing
        }
    }

    private var bundled: SwiftUI.Image? {
        guard !src.isEmpty, URL(string: src)?.scheme == nil else { return nil }
        #if os(macOS)
        return bundle.image(forResource: src).map { SwiftUI.Image(nsImage: $0) }
        #else
        return UIImage(named: src, in: bundle, with: nil).map { SwiftUI.Image(uiImage: $0) }
        #endif
    }

    private var missing: some View {
        Text(alt ?? "").ui(12, .regular, look).foregroundStyle(look.palette.mute)
            .frame(maxWidth: .infinity, maxHeight: .infinity).background(look.palette.card)
    }

    private static func decoded(_ src: String) -> CGImage? {
        guard src.hasPrefix("data:image/"), let comma = src.firstIndex(of: ","),
            let data = Data(base64Encoded: String(src[src.index(after: comma)...])),
            let source = CGImageSourceCreateWithData(data as CFData, nil)
        else { return nil }
        return CGImageSourceCreateImageAtIndex(source, 0, nil)
    }
}
