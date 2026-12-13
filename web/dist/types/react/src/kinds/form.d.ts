import { type ReactNode } from "react";
import { type Field, type Form } from "../../../src/core/index.ts";
import { type Ctx } from "../act.ts";
import { type V } from "../draw.ts";
type Wait = {
    up: number;
    failed: number;
};
export type Held = {
    sent: Record<string, unknown>;
    wait(name: string, w: Wait): void;
    form: string;
    block?: string | undefined;
    send?: ((name: string, v: unknown) => unknown) | undefined;
    submit?: ((name: string, v: unknown) => void) | undefined;
    solo?: boolean;
};
export declare function field(x: Field, key: string, cx: Ctx, held: Held, shown?: [string, string]): import("react").ReactElement<{
    className: string | undefined;
}, string | import("react").JSXElementConstructor<any>>;
export declare const holding: (fields: Field[], cx: Ctx, form: string) => boolean;
export declare function values(fields: Field[], sent: Record<string, unknown>, cx: Ctx, form: string): Record<string, unknown>;
export declare function useFormRef(id: string | null | undefined, read: () => Record<string, unknown> | null, clear: () => void): void;
export declare function form({ b, hooks }: V<Form>): import("react").ReactElement<{
    className: string | undefined;
}, string | import("react").JSXElementConstructor<any>>;
export declare const cols: (b: Form) => [string, {
    "--cols": number;
} | undefined];
export declare function footer(b: Form, cx: Ctx, go: ReactNode, cls?: string): ReactNode;
export {};
