import type { Section, SectionColumn } from "./gen/types.ts";
import { type Driven } from "./gesture.ts";
export declare function colStyle(c: SectionColumn): Record<string, string>;
export declare function grip(col: HTMLElement, b: Section, c: Driven): void;
