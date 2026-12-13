import type { Row } from "../../src/core/index.ts";
export declare function Peek({ b, from, done }: {
    b: Row;
    from: () => HTMLElement | null;
    done: () => void;
}): import("react").ReactElement<{
    className: string | undefined;
}, string | import("react").JSXElementConstructor<any>>;
