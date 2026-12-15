import Blocks
import SwiftUI

internal struct HeroBlock: View {
    @Environment(\.look) private var look
    internal let block: Hero

    internal var body: some View {
        drawn.background {
            if let backdrop = block.backdrop { BackdropStill(backdrop: backdrop) }
        }
    }

    @ViewBuilder private var drawn: some View {
        if block.layout == .center {
            centred
        } else {
            VStack(alignment: .leading, spacing: 12) {
                if let logo = block.logo {
                    HeroArt(src: logo, height: Token.s4 * 3)
                }
                title(Text(block.title).ui(34, .bold, look), mark: Token.s4 * 2.5)
                if let subtitle = block.subtitle {
                    Text(subtitle).ui(17, .regular, look).foregroundStyle(look.palette.mute)
                }
                #if !os(watchOS)
                    if let media = block.media { MediaBlock(block: media, centered: false) }
                #endif
                HStack(spacing: 8) { actions }
            }
            .frame(maxWidth: 720, alignment: .leading)
        }
    }

    private var centred: some View {
        VStack(alignment: .center, spacing: Token.s3) {
            if let logo = block.logo {
                HeroArt(src: logo, height: Token.s4 * 4).padding(.bottom, Token.s4 - Token.s3)
            }
            title(Text(block.title).ui(Token.s4 * 2.5, .bold, look), mark: Token.s4 * 2.5)
            if let subtitle = block.subtitle {
                Text(subtitle).ui(Token.s4 * 1.125, .regular, look).foregroundStyle(look.palette.mute)
                    .multilineTextAlignment(.center)
            }
            #if !os(watchOS)
                if let media = block.media { MediaBlock(block: media, centered: true) }
            #endif
            HStack(spacing: Token.s2) { actions }.padding(.top, Token.s3)
        }
        .multilineTextAlignment(.center)
        .padding(.vertical, Token.s4 * 3)
        .padding(.horizontal, Token.s4)
        .frame(maxWidth: .infinity)
        .containerRelativeFrame(.vertical) { length, _ in length }
    }

    private func title(_ plain: some View, mark: CGFloat) -> some View {
        Group {
            if let wordmark = block.wordmark {
                HeroWordmark(src: wordmark, height: mark, plain: plain)
            } else {
                plain
            }
        }
        .accessibilityElement(children: .ignore).accessibilityLabel(block.title).accessibilityAddTraits(.isHeader)
    }

    private var actions: some View {
        ForEach(Array((block.actions ?? []).enumerated()), id: \.offset) { index, item in
            ActButton(source: Source(item)) { CardButton(title: item.label, primary: index == 0) }
                .fixedSize(horizontal: false, vertical: true)
        }
    }
}

private struct HeroArt: View {
    internal let src: String
    internal let height: CGFloat

    internal var body: some View {
        Picture(src: src, alt: nil, fit: true).frame(height: height).accessibilityHidden(true)
    }
}

private struct HeroWordmark<Plain: View>: View {
    @Environment(\.look) private var look
    @Environment(\.pictureBundle) private var bundle
    internal let src: String
    internal let height: CGFloat
    internal let plain: Plain

    internal var body: some View {
        if let image = Picture.decoded(src) {
            tinted(SwiftUI.Image(decorative: image, scale: 1))
        } else if let url = URL(string: src), let scheme = url.scheme?.lowercased(), scheme == "https" || scheme == "http" {
            AsyncImage(url: url) { phase in
                if let image = phase.image { tinted(image) } else { plain }
            }
        } else if let image = Picture.bundledImage(src, in: bundle) {
            tinted(image)
        } else {
            plain
        }
    }

    private func tinted(_ image: SwiftUI.Image) -> some View {
        image.renderingMode(.template).resizable().scaledToFit().frame(height: height).foregroundStyle(look.palette.foreground)
    }
}
