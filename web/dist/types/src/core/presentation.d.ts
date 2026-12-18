export declare const variants: {
    readonly rows: readonly ["standard", "compact", "byline"];
    readonly selection: readonly ["neutral", "tinted", "edge"];
    readonly inputs: readonly ["outlined", "filled", "minimal"];
    readonly dialogs: readonly ["bordered", "flat", "raised"];
};
export type Presentation = {
    [K in keyof typeof variants]?: (typeof variants)[K][number];
};
export declare function presentationAttributes(options: Presentation): Record<string, string>;
