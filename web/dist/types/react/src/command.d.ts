import { type ReactNode } from "react";
import { type Built } from "../../src/core/index.ts";
import { type Props } from "./act.ts";
export type Command = {
    screen: Built;
    key?: string;
    label?: string;
};
export declare function Palette({ p, c }: {
    p: Props;
    c: Command;
}): ReactNode;
