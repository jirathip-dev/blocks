#if !os(watchOS)
    import Blocks
    import SwiftUI
    import WebKit

    internal struct MediaBlock: View {
        @Environment(\.look) private var look
        @Environment(\.pictures) private var pictures
        @State private var zoomed = false
        @State private var playing = false
        internal let block: Media
        internal var centered = true

        private var takes: Bool { Pictures.takes(block) }

        private var set: (all: [Media], at: Int) {
            pictures.firstIndex(of: block).map { (pictures, $0) } ?? ([block], 0)
        }

        private var named: String {
            let marks = block.marks ?? []
            guard !marks.isEmpty, block.video != true else { return block.alt }
            return "\(block.alt). \(marks.count) marks: \(marks.compactMap { block.named($0.id) }.joined(separator: "; "))"
        }

        internal var body: some View {
            let ratio = Double(block.width) / max(Double(block.height), 1)
            let own: CGFloat = block.width > 0 ? CGFloat(block.width) : .infinity
            VStack(alignment: centered ? .center : .leading, spacing: 6) {
                if takes {
                    Marked(block: block)
                } else {
                    Button {
                        if block.video == true { playing = true } else { zoomed = true }
                    } label: {
                        Color.clear.aspectRatio(ratio, contentMode: .fit)
                            .overlay { picture }.overlay { MarkLayer(marks: block.video == true ? [] : block.marks ?? []) }.clipped()
                    }
                    .frame(maxWidth: own)
                    .buttonStyle(.plain).accessibilityLabel(named)
                }
                if let caption = block.caption {
                    Text(caption).ui(13, .regular, look).foregroundStyle(look.palette.mute)
                        .multilineTextAlignment(centered ? .center : .leading)
                }
            }
            .frame(maxWidth: .infinity, alignment: centered ? .center : .leading)
            .fullPicture($zoomed, set: set.all, at: set.at)
        }

        @ViewBuilder private var picture: some View {
            if block.video == true, playing, let url = URL(string: block.src) {
                WebView(url: url)
            } else if block.video == true {
                Picture(src: block.poster ?? "", alt: block.alt).overlay {
                    RoundButton(symbol: "play.fill", ascii: "play", size: 44)
                }
            } else {
                Picture(src: block.src, alt: block.alt)
            }
        }
    }
#endif
