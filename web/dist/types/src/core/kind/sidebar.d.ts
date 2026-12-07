import type { Nav, NavBadge } from "../../gen/types.ts";
export declare const sideTitle: (b: Nav) => string;
export declare const sideIcon: (l: {
    label: string;
    icon?: string | null | undefined;
}) => [string, boolean];
export declare const sideCount: (b: NavBadge) => [string, string];
