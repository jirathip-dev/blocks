import Blocks
import SwiftUI

extension EnvironmentValues {
    @Entry internal var partPressed = false
    @Entry fileprivate var heldActs: Set<String> = []
}

extension View {
    internal func pressable(_ act: String?) -> some View { modifier(Pressable(act: act)) }

    package func held(_ acts: Set<String>) -> some View { environment(\.heldActs, acts) }
}

private struct Pressable: ViewModifier {
    @Environment(\.paintsGround) private var paintsGround
    let act: String?

    @ViewBuilder func body(content: Content) -> some View {
        if paintsGround { content.buttonStyle(Pressed(act: act)).pointer() } else { content.buttonStyle(.plain).pointer() }
    }
}

internal struct Pressed: SwiftUI.ButtonStyle {
    internal let act: String?

    internal func makeBody(configuration: Configuration) -> some View {
        PressedLabel(label: configuration.label, isPressed: configuration.isPressed, act: act)
    }
}

private struct PressedLabel: View {
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.heldActs) private var heldActs
    @State private var styled = false
    let label: ButtonStyleConfiguration.Label
    let isPressed: Bool
    let act: String?

    var body: some View {
        let down = isPressed || act.map(heldActs.contains) == true
        label.environment(\.partPressed, down)
            .onPreferenceChange(StyledGround.self) { [$styled] in $styled.wrappedValue = $0 }
            .opacity(!styled && (down || !isEnabled) ? Scale.held : 1)
    }
}
