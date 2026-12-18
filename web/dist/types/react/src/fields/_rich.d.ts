import type { Locale } from "../../../src/core/index.ts";
export declare function formatted(value: string, locale: Locale): import("react").ReactElement<{
    className: string | undefined;
}, string | import("react").JSXElementConstructor<any>>;
type Props = {
    locale: Locale;
    attrs: Record<string, unknown>;
    value: string;
    put: (s: string) => void;
    rich: boolean;
    hidden?: boolean;
};
export declare function Editor({ locale, attrs, value, put, rich, hidden }: Props): import("react").ReactElement<{
    className: string | undefined;
}, string | import("react").JSXElementConstructor<any>>;
export {};
