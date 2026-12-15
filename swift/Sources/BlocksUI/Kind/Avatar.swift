import Blocks
import SwiftUI

/// What an app's arrival hook draws in an avatar's slot: who arrives, the slot's size, the settled face, whether it has arrived yet and whether motion is reduced.
public struct AvatarArrival {
    public let name: String
    public let size: CGFloat
    public let face: AnyView
    public let arrived: Bool
    public let reduceMotion: Bool
}

extension View {
    /// Draws every arriving avatar below with `draw` (an egg that cracks, say) in place of Blocks' plain fade.
    public func avatarArriving(_ draw: @escaping @MainActor @Sendable (AvatarArrival) -> AnyView) -> some View {
        environment(\.avatarArriving, ArrivalHook(draw: draw))
    }
}

extension EnvironmentValues {
    @Entry internal var avatarArriving: ArrivalHook?
    @Entry internal var screenID: String?
    @Entry internal var thai = false
    @Entry internal var figureColumn: CGFloat?
}

internal struct ArrivalHook {
    internal let draw: @MainActor @Sendable (AvatarArrival) -> AnyView
}

/// Which avatars already played their arrival: a key plays once while `arriving` stays set, and again only after it is cleared.
@MainActor internal final class Arrivings {
    internal static let shared = Arrivings()
    private var done: Set<String> = []

    internal func waiting(_ key: String, arriving: Bool) -> Bool { arriving && !done.contains(key) }

    internal func plays(_ key: String, arriving: Bool) -> Bool {
        guard arriving else {
            done.remove(key)
            return false
        }
        return done.insert(key).inserted
    }
}

internal struct ArrivingSlot<Face: View>: View {
    @Environment(\.look) private var look
    @Environment(\.accessibilityReduceMotion) private var reduce
    @Environment(\.avatarArriving) private var hook
    @State private var arrived: Bool
    private let key: String
    private let name: String
    private let arriving: Bool
    private let size: CGFloat
    private let face: Face

    internal init(key: String, name: String, arriving: Bool, size: CGFloat, @ViewBuilder face: () -> Face) {
        (self.key, self.name, self.arriving, self.size, self.face) = (key, name, arriving, size, face())
        _arrived = State(initialValue: !Arrivings.shared.waiting(key, arriving: arriving))
    }

    internal var body: some View {
        let still = reduce || look.still || look.motion == 0
        Group {
            if let hook {
                hook.draw(AvatarArrival(name: name, size: size, face: AnyView(face), arrived: arrived, reduceMotion: still))
            } else {
                face.opacity(arrived ? 1 : 0).scaleEffect(arrived || still ? 1 : 0.92)
                    .background { if !arrived { Circle().fill(look.palette.background).overlay(Circle().strokeBorder(look.palette.edge, lineWidth: 1)) } }
            }
        }
        .frame(width: size, height: size)
        .onAppear(perform: play)
        .onChange(of: arriving) { play() }
    }

    private func play() {
        let tiles = look.tiles ?? .default
        guard Arrivings.shared.plays(key, arriving: arriving) else {
            arrived = true
            return
        }
        arrived = false
        withAnimation(eased(look.easing, tiles.enter * max(look.motion, 0.01))) { arrived = true }
    }
}

internal struct FaceCircle: View {
    @Environment(\.look) private var look
    internal let name: String
    internal var image: String?
    internal let size: CGFloat

    internal var body: some View {
        Group {
            if let image, linkable(image) {
                Picture(src: image, alt: nil)
            } else {
                Text(name.first.map { String($0).uppercased() } ?? "").ui(size * 3 / 8, .bold, look)
                    .foregroundStyle(look.palette.background)
                    .frame(maxWidth: .infinity, maxHeight: .infinity).background(Hue.of(name, nil, look.palette))
            }
        }
        .frame(width: size, height: size).clipShape(.circle)
    }
}

/// An avatar stack: up to `limit` faces overlapped by a quarter, the last a `+N` circle past it, read as one name.
internal struct Faces: View {
    @Environment(\.look) private var look
    @Environment(\.thai) private var thai
    @Environment(\.screenID) private var screen
    internal let figure: Blocks.Figure
    internal let size: CGFloat
    internal var key = ""

    internal static func width(_ figure: Blocks.Figure, _ size: CGFloat) -> CGFloat {
        let (faces, more) = figure.stack
        let drawn = CGFloat(faces.count + (more == nil ? 0 : 1))
        return drawn == 0 ? 0 : size + (drawn - 1) * size * 3 / 4
    }

    internal var body: some View {
        let (faces, more) = figure.stack
        let ring = look.palette.background
        HStack(spacing: -size / 4) {
            ForEach(Array(faces.enumerated()), id: \.offset) { index, person in
                let at = "\(screen ?? ""):\(key):\(person.name)"
                ArrivingSlot(key: at, name: person.name, arriving: person.arriving == true, size: size) {
                    FaceCircle(name: person.name, image: person.image, size: size)
                }
                .moved(at, person.mood, rise: (look.tiles ?? .default).rise / 2, round: true)
                .background(Circle().fill(ring).padding(-Token.ring)).zIndex(Double(index))
            }
            if let more {
                Text("+\(more)").ui(Scale.count, .semibold, look).monospacedDigit().foregroundStyle(look.palette.foreground)
                    .frame(width: size, height: size).background(look.palette.line, in: .circle)
                    .background(Circle().fill(ring).padding(-Token.ring)).zIndex(Double(faces.count))
            }
        }
        .accessibilityElement(children: .ignore).accessibilityLabel(figure.said(thai: thai)).accessibilityAddTraits(.isImage)
    }
}

/// A list drawn `across`: a scrolling top row of tiles, each a face over its title, tapped as the row's tap.
internal struct AcrossRow: View {
    internal let rows: [(key: String, row: Block)]

    internal var body: some View {
        ScrollView(.horizontal, showsIndicators: false) {
            HStack(alignment: .top, spacing: Token.s2) {
                ForEach(rows, id: \.key) { item in
                    if case .row(let line) = item.row {
                        AcrossTile(row: line).modifier(Reported(block: item.row)).modifier(Identified(id: item.row.id))
                    } else {
                        BlockNode(block: item.row)
                    }
                }
            }
            .scrollTargetLayout()
        }
        .scrollTargetBehavior(.viewAligned)
        .modifier(ScrollEdgeFade(axis: .horizontal))
    }
}

internal struct AcrossTile: View {
    @Environment(\.look) private var look
    internal let row: Row

    internal var body: some View {
        let figure = row.figure ?? Blocks.Figure()
        let single = figure.stack.faces.count == 1 && figure.stack.more == nil
        ActButton(source: Source(tap: row.tap)) {
            VStack(spacing: Scale.pad) {
                Faces(figure: figure, size: single ? Scale.faces.top : Scale.faces.head, key: row.id ?? row.title ?? "")
                    .frame(width: Scale.faces.top, height: Scale.faces.top)
                    .overlay(alignment: .topTrailing) {
                        if row.badge != nil {
                            Circle().fill(look.palette.lead).frame(width: Scale.tile.dot, height: Scale.tile.dot)
                                .background(Circle().fill(look.palette.background).padding(-Token.ring))
                        }
                    }
                Text(row.title ?? "").ui(Scale.meta, .regular, look).foregroundStyle(look.palette.foreground)
                    .lineLimit(1).truncationMode(.tail)
            }
            .frame(width: Scale.tile.width, height: Scale.tile.height).contentShape(.rect)
        }
        .buttonStyle(.plain)
        .modifier(BlockActs(menu: row.menu ?? [], peek: row))
    }
}
