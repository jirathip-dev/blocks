public enum SchemeMode: String, Codable, Equatable, Sendable {
    case dark, light
}

public struct Scheme: Equatable, Sendable {
    public let label: String
    public let mode: SchemeMode
    public let tokens: [String: String]

    public init(label: String, mode: SchemeMode, tokens: [String: String]) {
        self.label = label
        self.mode = mode
        self.tokens = tokens
    }
}

public let blocksDefaultLight = Scheme(label: "Default light", mode: .light, tokens: ["--bg": "#f6f6f6", "--card": "#ffffff", "--edge": "#d0d0d0", "--line": "#e4e4e4", "--scrim": "#0000004d", "--fg": "#1c1c1c", "--mute": "#5e5e5e", "--l": "#3d3d3d", "--link": "#3d3d3d", "--g": "#547850", "--a": "#927236", "--r": "#a75953", "--p": "#74678e", "--c": "#3c797d", "--fk-l": "#3d3d3d", "--fk-p": "#64597c", "--fk-c": "#31666a", "--fk-g": "#456642", "--fk-a": "#775d2c"])

public let blocksDefaultDark = Scheme(label: "Default dark", mode: .dark, tokens: ["--bg": "#161616", "--card": "#1f1f1f", "--edge": "#3a3a3a", "--line": "#2a2a2a", "--scrim": "#00000099", "--fg": "#ececec", "--mute": "#a3a3a3", "--l": "#d6d6d6", "--link": "#d6d6d6", "--g": "#769672", "--a": "#c5a370", "--r": "#bb776e", "--p": "#a295bb", "--c": "#6da1a5", "--fk-l": "#d6d6d6", "--fk-p": "#b8abce", "--fk-c": "#8ab9bc", "--fk-g": "#9bb996", "--fk-a": "#d1b184"])

public let blocksDefaultStyle: [String: String] = ["--radius": "12px", "--seam": "2px", "--dot-size": "2px", "--dot-gap": "16px", "--dot": "transparent", "--settle": "160ms", "--rise": "8px", "--stagger": "40ms", "--build": "200ms", "--enter": "160ms", "--ease": "cubic-bezier(0.2, 0, 0, 1)"]

public let blocksCurves: [String: String] = ["standard": "cubic-bezier(0.2, 0, 0, 1)", "calm": "cubic-bezier(0.4, 0, 0.2, 1)", "bouncy": "cubic-bezier(0.34, 1.3, 0.64, 1)", "spring": "linear(0, 0.042, 0.141, 0.267, 0.399, 0.526, 0.639, 0.735, 0.813, 0.875, 0.922, 0.957, 0.981, 0.997, 1.007, 1.012, 1.015, 1.015, 1.014, 1.012, 1)"]

public let blocksTermColours: [String] = ["--bg","--r","--g","--a","--link","--p","--c","--fg","--mute","--r","--g","--a","--link","--p","--c","--fg","#000000","#00005f","#000087","#0000af","#0000d7","#0000ff","#005f00","#005f5f","#005f87","#005faf","#005fd7","#005fff","#008700","#00875f","#008787","#0087af","#0087d7","#0087ff","#00af00","#00af5f","#00af87","#00afaf","#00afd7","#00afff","#00d700","#00d75f","#00d787","#00d7af","#00d7d7","#00d7ff","#00ff00","#00ff5f","#00ff87","#00ffaf","#00ffd7","#00ffff","#5f0000","#5f005f","#5f0087","#5f00af","#5f00d7","#5f00ff","#5f5f00","#5f5f5f","#5f5f87","#5f5faf","#5f5fd7","#5f5fff","#5f8700","#5f875f","#5f8787","#5f87af","#5f87d7","#5f87ff","#5faf00","#5faf5f","#5faf87","#5fafaf","#5fafd7","#5fafff","#5fd700","#5fd75f","#5fd787","#5fd7af","#5fd7d7","#5fd7ff","#5fff00","#5fff5f","#5fff87","#5fffaf","#5fffd7","#5fffff","#870000","#87005f","#870087","#8700af","#8700d7","#8700ff","#875f00","#875f5f","#875f87","#875faf","#875fd7","#875fff","#878700","#87875f","#878787","#8787af","#8787d7","#8787ff","#87af00","#87af5f","#87af87","#87afaf","#87afd7","#87afff","#87d700","#87d75f","#87d787","#87d7af","#87d7d7","#87d7ff","#87ff00","#87ff5f","#87ff87","#87ffaf","#87ffd7","#87ffff","#af0000","#af005f","#af0087","#af00af","#af00d7","#af00ff","#af5f00","#af5f5f","#af5f87","#af5faf","#af5fd7","#af5fff","#af8700","#af875f","#af8787","#af87af","#af87d7","#af87ff","#afaf00","#afaf5f","#afaf87","#afafaf","#afafd7","#afafff","#afd700","#afd75f","#afd787","#afd7af","#afd7d7","#afd7ff","#afff00","#afff5f","#afff87","#afffaf","#afffd7","#afffff","#d70000","#d7005f","#d70087","#d700af","#d700d7","#d700ff","#d75f00","#d75f5f","#d75f87","#d75faf","#d75fd7","#d75fff","#d78700","#d7875f","#d78787","#d787af","#d787d7","#d787ff","#d7af00","#d7af5f","#d7af87","#d7afaf","#d7afd7","#d7afff","#d7d700","#d7d75f","#d7d787","#d7d7af","#d7d7d7","#d7d7ff","#d7ff00","#d7ff5f","#d7ff87","#d7ffaf","#d7ffd7","#d7ffff","#ff0000","#ff005f","#ff0087","#ff00af","#ff00d7","#ff00ff","#ff5f00","#ff5f5f","#ff5f87","#ff5faf","#ff5fd7","#ff5fff","#ff8700","#ff875f","#ff8787","#ff87af","#ff87d7","#ff87ff","#ffaf00","#ffaf5f","#ffaf87","#ffafaf","#ffafd7","#ffafff","#ffd700","#ffd75f","#ffd787","#ffd7af","#ffd7d7","#ffd7ff","#ffff00","#ffff5f","#ffff87","#ffffaf","#ffffd7","#ffffff","#080808","#121212","#1c1c1c","#262626","#303030","#3a3a3a","#444444","#4e4e4e","#585858","#626262","#6c6c6c","#767676","#808080","#8a8a8a","#949494","#9e9e9e","#a8a8a8","#b2b2b2","#bcbcbc","#c6c6c6","#d0d0d0","#dadada","#e4e4e4","#eeeeee"]

public let blocksSeriesLight: [String] = ["#1d64bd","#0f7c78","#2a7f3e","#6b7514","#966706","#be4e10","#b82830","#b3327c","#843aa8","#3b40ba","#7b4d32","#5a636a"]

public let blocksSeriesDark: [String] = ["#5ca4f8","#36c2be","#52c870","#a8bd38","#e6b632","#f57e36","#f05b62","#ee6cb8","#be7ee8","#787ef2","#a87c64","#98a2ab"]

public let blocksIconSymbols: [String: String] = ["arrow-down": "arrow.down", "chat": "bubble.left", "chevron-down": "chevron.down", "chevron-left": "chevron.left", "folder": "folder", "gate": "checkmark.shield", "gauge": "gauge.with.dots.needle.33percent", "gear": "gearshape", "globe": "globe", "grid": "square.grid.2x2", "home": "house", "inbox": "tray", "list": "list.bullet", "mail": "envelope", "mic": "mic", "phone": "phone", "plus": "plus.square", "pulse": "waveform.path.ecg", "search": "magnifyingglass", "send": "arrow.up", "user": "person"]
