import type { Act, Modal, Nav, NavBadge, NavFooter, NavItem } from "../../gen/types.ts";
export declare const sideTabs: (b: Nav, extra?: boolean) => {
    tabs: (NavItem | NavFooter)[];
    more: boolean;
    here: boolean;
};
export declare const sideIcon: (l: {
    label: string;
    icon?: string | null | undefined;
}) => [string, boolean];
export declare const sideCount: (b: NavBadge) => [string, string];
export type SideGo = string | number | Act;
export declare function sideSheet(b: Nav, only: NavItem | NavFooter | null, extra?: string[], word?: string, off?: Set<string>): {
    sheet: Modal;
    to: SideGo[];
    here: string | null;
};
