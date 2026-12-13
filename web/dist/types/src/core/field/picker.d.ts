import type { PickerField } from "../../gen/types.ts";
export declare const choices: (x: PickerField) => string[];
export declare const segments: (x: PickerField) => string[] | null;
export declare const searched: (x: PickerField) => boolean;
export declare function shortlist(x: PickerField, q: string, picked: string[]): {
    hits: string[];
    add: string | null;
};
