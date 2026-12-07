import type { Modal, NavBadge, Nav, NavItem, NavLink } from "../../gen/types.ts";
export declare const sideTabs: (b: Nav, extra?: boolean) => {
    tabs: (NavItem | NavLink)[];
    more: boolean;
    here: boolean;
};
export declare const sideIcon: (l: {
    label: string;
    icon?: string | null | undefined;
}) => [string, boolean];
export declare const sideCount: (b: NavBadge) => [string, string];
export type SideGo = string | number;
export declare function sideSheet(b: Nav, only: NavItem | null, extra?: string[], word?: string): {
    sheet: Modal;
    to: SideGo[];
    here: string | null;
};
