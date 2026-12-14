import Blocks
import SwiftUI

internal struct SkeletonBlock: View {
    nonisolated internal static let loading = "Loading…"
    private static let ragged: [CGFloat] = [1, 0.92, 0.86]
    private static let primary: [CGFloat] = [0.68, 0.82, 0.54, 0.74]
    private static let secondary: [CGFloat] = [0.42, 0.46, 0.36, 0.40]
    private static let widths: [String: CGFloat] = ["xs": 0.25, "sm": 0.4, "md": 0.65, "lg": 0.85, "full": 1]
    private static let circles: [String: CGFloat] = ["xs": 24, "sm": 32, "md": 40, "lg": 56, "full": 72]
    private static let heights: [String: CGFloat] = ["xs": 12, "sm": 16, "md": 44, "lg": 120, "xl": 200]

    @Environment(\.look) private var look
    internal let block: Blocks.Skeleton

    internal var body: some View {
        shape
            .frame(maxWidth: .infinity, alignment: .leading)
            .modifier(Sweep())
            .accessibilityElement(children: .ignore)
            .accessibilityLabel(block.label.flatMap { $0.isEmpty ? nil : $0 } ?? Self.loading)
    }

    @ViewBuilder private var shape: some View {
        switch block.variant?.rawValue ?? "line" {
        case "text": text(lines)
        case "rect": bone(height: height ?? Self.heights["lg"] ?? 0, fraction: fraction ?? 1, corner: Token.s3)
        case "circle":
            let side = Self.circles[block.width?.rawValue ?? "md"] ?? Scale.figure
            Circle().fill(look.palette.line).frame(width: side, height: side)
        case "card": card
        case "list": list
        case "table": table
        default: bone(height: height ?? Token.s4, fraction: fraction ?? 1)
        }
    }

    private var lines: Int { Int(block.lines ?? (block.variant?.rawValue == "card" ? 2 : 3)) }
    private var rows: Int { Int(block.rows ?? (block.variant?.rawValue == "table" ? 5 : 4)) }
    private var columns: Int { Int(block.columns ?? 4) }
    private var fraction: CGFloat? { block.width.flatMap { Self.widths[$0.rawValue] } }
    private var height: CGFloat? { block.height.flatMap { Self.heights[$0.rawValue] } }

    private func bone(height: CGFloat, fraction: CGFloat, corner: CGFloat = Scale.pad, fill: Color? = nil) -> some View {
        GeometryReader { g in
            RoundedRectangle(cornerRadius: look.radius(corner)).fill(fill ?? look.palette.line)
                .frame(width: g.size.width * fraction)
        }
        .frame(height: height)
    }

    private func text(_ n: Int, fill: Color? = nil) -> some View {
        VStack(alignment: .leading, spacing: Token.s2) {
            ForEach(0..<n, id: \.self) { i in
                let last = n > 1 && i == n - 1
                bone(height: Scale.meta, fraction: last ? Scale.wash : Self.ragged[i % Self.ragged.count], fill: fill)
            }
        }
    }

    private var inner: Color { look.palette.edge.opacity(Scale.held) }

    private var card: some View {
        VStack(alignment: .leading, spacing: Token.s3) {
            HStack(spacing: Token.s2) {
                Circle().fill(inner).frame(width: Scale.avatar, height: Scale.avatar)
                bone(height: Scale.meta, fraction: Scale.half, fill: inner)
                bone(height: Scale.meta, fraction: Scale.metaWidth, fill: inner).frame(width: Scale.figure * 2)
            }
            text(lines, fill: inner)
        }
        .padding(Token.s3)
        .background(look.palette.card, in: .rect(cornerRadius: look.radius(Token.s3)))
        .overlay(RoundedRectangle(cornerRadius: look.radius(Token.s3)).strokeBorder(look.palette.edge, lineWidth: 1))
    }

    private var list: some View {
        VStack(spacing: 0) {
            ForEach(0..<rows, id: \.self) { i in
                HStack(spacing: Token.s3) {
                    Circle().fill(look.palette.line).frame(width: Scale.icon, height: Scale.icon)
                    VStack(alignment: .leading, spacing: Scale.pad) {
                        bone(height: Scale.meta, fraction: Self.primary[i % Self.primary.count])
                        bone(height: Scale.pad * 2, fraction: Self.secondary[i % Self.secondary.count])
                    }
                    bone(height: Scale.meta, fraction: 1).frame(width: Scale.figure)
                }
                .frame(minHeight: 44)
                if i < rows - 1 { Rectangle().fill(look.palette.line).frame(height: 1) }
            }
        }
    }

    private var table: some View {
        VStack(spacing: 0) {
            ForEach(0...rows, id: \.self) { r in
                HStack(spacing: Token.s3) {
                    ForEach(0..<columns, id: \.self) { _ in
                        bone(height: Scale.meta, fraction: r == 0 ? Scale.half : 1, fill: r == 0 ? look.palette.edge : nil)
                    }
                }
                .frame(minHeight: 44)
                if r < rows { Rectangle().fill(r == 0 ? look.palette.edge : look.palette.line).frame(height: 1) }
            }
        }
    }
}

private struct Sweep: ViewModifier {
    @Environment(\.look) private var look
    @Environment(\.accessibilityReduceMotion) private var reduce
    @State private var swept = false

    func body(content: Content) -> some View {
        if !look.shimmers(reduceMotion: reduce) {
            content
        } else {
            content.overlay {
                GeometryReader { g in
                    LinearGradient(
                        colors: [.clear, look.palette.foreground.opacity(Scale.tick * 1.4), .clear],
                        startPoint: .leading, endPoint: .trailing
                    )
                    .frame(width: g.size.width)
                    .offset(x: swept ? g.size.width : -g.size.width)
                }
                .mask(content)
                .allowsHitTesting(false)
            }
            .onAppear {
                withAnimation(.linear(duration: Scale.sweep * look.motion).repeatForever(autoreverses: false)) { swept = true }
            }
        }
    }
}

extension Look {
    internal func shimmers(reduceMotion: Bool) -> Bool { !still && !reduceMotion && motion > 0 }
}

extension Scale {
    fileprivate static let wash: CGFloat = 0.68
    fileprivate static let half: CGFloat = 0.48
    fileprivate static let metaWidth: CGFloat = 0.18
    fileprivate static let sweep = 1.6
}
