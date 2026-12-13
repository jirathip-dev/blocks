export type Mode = "dark" | "light";
export type Token = "--bg" | "--card" | "--edge" | "--line" | "--scrim" | "--fg" | "--mute" | "--l" | "--link" | "--g" | "--a" | "--r" | "--p" | "--c" | "--fk-l" | "--fk-p" | "--fk-c" | "--fk-g" | "--fk-a";
export type Scheme = {
    label: string;
    "color-scheme": Mode;
    tokens: Record<Token, string>;
    tones?: Record<string, string>;
};
export declare const defaultPair: Record<Mode, Scheme>;
export declare const defaultStyle: Record<string, string>;
export declare const rules: {
    type: {
        default: string;
        mono: string;
        serif: string;
        inter: string;
    };
    figures: {
        tabular: string;
        default: string;
    };
    page: {
        plain: string;
        dots: string;
    };
    current: {
        bar: string;
        fill: string;
    };
    frames: {
        line: string;
        fill: string;
    };
    corners: {
        nested: string;
        one: string;
    };
    sizes: {
        readable: string;
        fit: string;
    };
    surface: {
        glass: string;
        dashed: string;
        solid: string;
    };
    fills: {
        tint: string;
        outline: string;
        solid: string;
    };
    buttons: {
        filled: string;
        plain: string;
        pill: string;
    };
    marks: {
        symbols: string;
        text: string;
    };
    sections: {
        title: string;
        quiet: string;
    };
};
export declare const curves: {
    standard: string;
    calm: string;
    bouncy: string;
    spring: string;
};
export declare const cases: {
    "as-is": string;
    lower: string;
    upper: string;
};
export declare const drawn: {
    header: string;
    section: string;
    title: string;
    button: string;
    chip: string;
    picked: string;
    screen: string;
};
type Label = {
    prefix?: string;
    suffix?: string;
    case?: keyof typeof cases;
};
export type ProseTriple = {
    size: number;
    leading: number;
    flow: number;
};
export type ProseTheme = {
    compact?: ProseTriple;
    body?: ProseTriple;
    doc?: ProseTriple;
};
export declare const proseBounds: {
    readonly size: readonly [0.75, 2];
    readonly leading: readonly [1.15, 2.2];
    readonly flow: readonly [0.25, 2];
};
export declare const proseDefaults: Record<"compact" | "body" | "doc", ProseTriple>;
export type Axes = {
    [K in keyof typeof rules]?: keyof (typeof rules)[K];
};
export type Scale = Axes & {
    space?: number;
    motion?: number;
    radius?: number;
    easing?: keyof typeof curves;
    labels?: Record<string, Label>;
    prose?: ProseTheme;
};
export declare const termColours: readonly string[];
export declare const seriesNames: readonly string[];
export declare const seriesLight: readonly string[];
export declare const seriesDark: readonly string[];
export type IconMark = {
    line: [number, number][];
} | {
    shape: [number, number][];
} | {
    rect: {
        x: number;
        y: number;
        w: number;
        h: number;
        r: number;
    };
} | {
    circle: {
        x: number;
        y: number;
        r: number;
    };
};
export declare const icons: Record<string, readonly IconMark[]>;
export {};
