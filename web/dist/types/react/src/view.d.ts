import { type ReactNode } from "react";
import { type Built, type Kind, type Look } from "../../src/core/index.ts";
import { type KindProps, type Props } from "./act.ts";
import { type Command } from "./command.ts";
export type AppKinds = Record<string, (p: KindProps) => ReactNode> & {
    [K in Kind]?: never;
};
export type BlocksViewProps = Props & {
    screen: Built;
    kinds?: AppKinds;
    look?: Look;
    mode?: "auto" | "light" | "dark";
    command?: Command;
};
export declare const native: readonly Kind[];
export declare function BlocksView(p: BlocksViewProps): ReactNode;
