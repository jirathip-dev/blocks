import type { Field, FieldGroup, Form, SaveState } from "../../gen/types.ts";
export declare const formColumns: (b: Form) => number;
export declare const formFields: (b: Form) => Field[];
export declare const groupKey: (g: FieldGroup) => string;
export type GroupState = "all" | "some" | "none";
export declare function groupCheck(g: FieldGroup, read: (f: Field) => boolean, hidden?: ReadonlySet<string>): GroupState | null;
export declare function groupPatch(g: FieldGroup, next: boolean, hidden?: ReadonlySet<string>, disabled?: ReadonlySet<string>): Record<string, boolean>;
export declare const said: (s: SaveState | null | undefined) => string;
