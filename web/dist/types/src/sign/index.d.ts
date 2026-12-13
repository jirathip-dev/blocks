import { type OnFile, type Picked } from "../core/field/files.ts";
import type { SignatureField } from "../gen/types.ts";
type Word = (key: string) => string;
type Opts = {
    w: Word;
    file?: OnFile | undefined;
    about: Omit<Picked, "name" | "mime" | "size" | "progress" | "signal">;
    changed(ids: string[], busy: {
        up: number;
        failed: number;
    }, commit: boolean): void;
};
export declare function signing(box: HTMLElement, x: SignatureField, o: Opts): {
    sent(): string[];
    busy(): {
        up: number;
        failed: number;
    };
};
export {};
