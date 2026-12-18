declare const options: {
    readonly paneSpacing: readonly ["compact", "comfortable"];
    readonly desktopRail: readonly ["flush", "inset", "floating"];
    readonly phoneBar: readonly ["floating", "docked"];
    readonly navSelection: readonly ["fill", "marker"];
};
export type NavigationStyle = {
    [K in keyof typeof options]?: (typeof options)[K][number];
};
export declare function navigationProps(style: NavigationStyle): Record<string, string>;
export declare function checkedNavigation(config: Record<string, unknown>): Record<string, string>;
export {};
