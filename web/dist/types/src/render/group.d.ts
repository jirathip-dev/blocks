import type { Field, Form } from "../gen/types.ts";
import type { Ctx } from "./ctx.ts";
import type { Drawn } from "./kind/form.ts";
export declare function groups(b: Form, c: Ctx, drawField: (x: Field) => Drawn, all: Drawn[], live?: string): HTMLElement[];
