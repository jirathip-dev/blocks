import Blocks
import SwiftUI

extension EnvironmentValues {
    @Entry internal var pictures: [Media] = []
}

internal enum Pictures {
    internal static func opens(_ m: Media) -> Bool {
        m.video != true && !takes(m)
    }

    internal static func takes(_ m: Media) -> Bool {
        m.id != nil && m.video != true && ((m.draw ?? m.move ?? m.stretch) != nil || m.remove != nil)
    }

    /// The pictures a screen opens full screen, in reading order: its `media` blocks that are neither a video nor drawn on.
    internal static func of(_ json: JSONValue) -> [Media] {
        switch json {
        case .array(let items):
            return items.flatMap(of)
        case .object(let fields):
            let own = fields["type"]?.string == "media" ? (try? json.decode(Media.self)).map { [$0] } ?? [] : []
            return own.filter(opens) + fields.keys.sorted().flatMap { of(fields[$0] ?? .null) }
        default:
            return []
        }
    }
}

#if !os(watchOS)
    internal struct FullPicture: View {
        @Environment(\.look) private var look
        @Environment(\.dismiss) private var dismiss
        @State internal var at: Int
        internal let set: [Media]

        internal var body: some View {
            let palette = look.palette
            let shown = set.indices.contains(at) ? set[at] : set.first
            ZStack(alignment: .topTrailing) {
                palette.background.ignoresSafeArea()
                VStack(spacing: Scale.gap) {
                    if let shown {
                        ZoomedPicture(src: shown.src, alt: shown.alt).id(at).frame(maxWidth: .infinity, maxHeight: .infinity)
                        if let caption = shown.caption {
                            Text(caption).ui(Scale.cell, .regular, look).foregroundStyle(palette.mute)
                        }
                    }
                    if set.count > 1 {
                        HStack {
                            step(-1, symbol: "chevron.left", name: "Previous", key: .leftArrow)
                            Spacer()
                            Text("\(at + 1) of \(set.count)").ui(Scale.meta, .regular, look).foregroundStyle(palette.mute)
                            Spacer()
                            step(1, symbol: "chevron.right", name: "Next", key: .rightArrow)
                        }
                    }
                }
                .padding(Scale.pad * 4)
                Button {
                    dismiss()
                } label: {
                    Image(systemName: "xmark").foregroundStyle(palette.foreground)
                }
                .modifier(Hit()).padding(Scale.pad * 2).accessibilityLabel("Close").keyboardShortcut(.cancelAction)
            }
            .accessibilityElement(children: .contain).accessibilityLabel(shown?.alt ?? "")
        }

        private func step(_ by: Int, symbol: String, name: String, key: KeyEquivalent) -> some View {
            let next = at + by
            return Button {
                at = next
            } label: {
                Image(systemName: symbol).foregroundStyle(look.palette.foreground)
            }
            .modifier(Hit()).accessibilityLabel(name).keyboardShortcut(key, modifiers: [])
            .disabled(!set.indices.contains(next))
        }
    }

    extension View {
        @ViewBuilder internal func fullPicture(_ shown: Binding<Bool>, set: [Media], at: Int) -> some View {
            #if os(iOS)
                sheet(isPresented: shown) { FullPicture(at: at, set: set).presentationDetents([.large]).presentationDragIndicator(.visible) }
            #else
                sheet(isPresented: shown) { FullPicture(at: at, set: set).frame(minWidth: Scale.wide, minHeight: Scale.wide) }
            #endif
        }
    }
#endif
