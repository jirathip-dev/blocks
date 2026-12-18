const options = {
  paneSpacing: ["compact", "comfortable"],
  desktopRail: ["flush", "inset", "floating"],
  phoneBar: ["floating", "docked"],
  navSelection: ["fill", "marker"],
} as const;

export type NavigationStyle = { [K in keyof typeof options]?: (typeof options)[K][number] };

/// Attributes for a split host. The checked layout and a React host use the same keys.
export function navigationProps(style: NavigationStyle): Record<string, string> {
  return checkedNavigation(style);
}

export function checkedNavigation(config: Record<string, unknown>): Record<string, string> {
  const attrs: Record<string, string> = {};
  for (const [key, values] of Object.entries(options)) {
    const value = config[key];
    if (typeof value === "string" && values.some(v => v === value)) {
      attrs["data-" + key.replace(/[A-Z]/g, c => "-" + c.toLowerCase())] = value;
    }
  }
  return attrs;
}
