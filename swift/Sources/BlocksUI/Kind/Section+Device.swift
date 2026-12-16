import Blocks
import SwiftUI

internal struct DeviceBlock: View {
    @Environment(\.look) private var look
    @State private var content: CGFloat = 0
    internal let block: Blocks.Section

    internal static let phoneWidth = Token.s4 * 21.25
    private static let tall = Token.s4 * 42.5
    private static let bar = Token.s4 * 2.5
    private static let dot = Token.s4 * 0.75
    private static let rim = Token.s4 * 0.625
    private static let curve = Token.s4 * 3
    private static let notch = CGSize(width: Token.s4 * 6, height: Token.s4 * 1.625)

    internal static func leads(_ b: Block) -> Bool {
        if case .section(let s) = b { s.first == true } else { false }
    }

    internal var body: some View {
        if block.frame == .phone { phone } else { window }
    }

    private var screen: some View {
        ScrollView {
            BlockStack(blocks: block.blocks).padding(Token.s3)
                .onGeometryChange(for: CGFloat.self) { $0.size.height } action: { content = $0 }
        }
        .defaultScrollAnchor(block.anchor == .end ? .bottom : .top)
        .background(look.palette.background)
    }

    private var title: some View {
        Text(block.header ?? "").lineLimit(1).truncationMode(.tail)
    }

    private var window: some View {
        let shape = RoundedRectangle(cornerRadius: look.radius(Token.s3) * 1.5)
        return VStack(spacing: 0) {
            ZStack {
                HStack(spacing: Token.s2) {
                    ForEach([look.palette.red, look.palette.amber, look.palette.green], id: \.self) {
                        Circle().fill($0).frame(width: Self.dot, height: Self.dot)
                    }
                    Spacer(minLength: 0)
                }
                .padding(.horizontal, Token.s4)
                .accessibilityHidden(true)
                title.ui(Token.meta, .regular, look).foregroundStyle(look.palette.mute)
                    .padding(.horizontal, Token.s4 * 2 + Self.dot * 3 + Token.s2 * 2)
            }
            .frame(maxWidth: .infinity, minHeight: Self.bar)
            .background(look.palette.card)
            .overlay(alignment: .bottom) { Rectangle().fill(look.palette.line).frame(height: 1) }
            screen.frame(height: min(content, Self.tall))
        }
        .clipShape(shape)
        .overlay(shape.strokeBorder(look.palette.edge, lineWidth: 1))
        .shadow(color: look.palette.scrim, radius: Token.s2, y: Token.s2)
    }

    private var phone: some View {
        let inner = RoundedRectangle(cornerRadius: Self.curve - Self.rim)
        return VStack(spacing: 0) {
            title.ui(Token.fs, .semibold, look).foregroundStyle(look.palette.foreground)
                .padding(.top, Self.notch.height + Token.s2).padding(.bottom, Token.s2).padding(.horizontal, Token.s4)
                .frame(maxWidth: .infinity)
            screen
        }
        .background(look.palette.background)
        .clipShape(inner)
        .overlay(alignment: .top) {
            Capsule().fill(look.palette.foreground).frame(width: Self.notch.width, height: Self.notch.height)
                .accessibilityHidden(true)
        }
        .padding(Self.rim)
        .background(look.palette.foreground, in: RoundedRectangle(cornerRadius: Self.curve))
        .frame(maxWidth: Self.phoneWidth)
        .frame(height: Self.tall)
        .frame(maxWidth: .infinity)
    }
}
